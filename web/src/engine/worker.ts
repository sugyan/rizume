/**
 * An engine's WebAssembly in a web worker, for free play: a large puzzle can take
 * the engine half a minute, and the page goes on meanwhile.
 */

type Functions = Record<string, (...args: never[]) => unknown>;

/** What a worker is sent: which function to call, and with what. */
interface Call {
  name: string;
  args: unknown[];
}

/** What it answers: what the function returned, or what was thrown. */
type Answer = { result: unknown } | { error: unknown };

/** All that a worker does: it answers calls of `functions`, which `load` readies. */
export function serve(
  load: () => Promise<unknown>,
  functions: Functions,
  page: {
    onmessage: ((event: MessageEvent<Call>) => void) | null;
    postMessage: (answer: Answer) => void;
  } = self,
): void {
  page.onmessage = async ({ data: { name, args } }) => {
    try {
      await load();
      page.postMessage({ result: functions[name](...(args as never[])) });
    } catch (error) {
      page.postMessage({ error });
    }
  };
}

/**
 * Returns a function that calls what the worker of `start` serves, one call after
 * the other.
 *
 * The worker stays for the next call, with its WebAssembly loaded. It ends when a
 * call is given up, since nothing else stops one that is running, and when one
 * fails, since WebAssembly that broke off in the middle can't be trusted any more.
 * The next call then starts another worker.
 */
export function callWorker<F extends Functions>(start: () => Worker) {
  let worker: Worker | null = null;
  let last: Promise<unknown> = Promise.resolve();

  const run = (call: Call, signal?: AbortSignal) =>
    new Promise<unknown>((resolve, reject) => {
      signal?.throwIfAborted();
      const current = (worker ??= start());
      const giveUp = () => end(signal?.reason);
      const end = (error: unknown) => {
        signal?.removeEventListener("abort", giveUp);
        current.terminate();
        worker = null;
        reject(error);
      };
      signal?.addEventListener("abort", giveUp);
      current.onerror = () => end(new Error("the engine didn't start"));
      current.onmessage = ({ data }: MessageEvent<Answer>) => {
        if ("error" in data) return end(data.error);
        signal?.removeEventListener("abort", giveUp);
        resolve(data.result);
      };
      current.postMessage(call);
    });

  return <K extends keyof F & string>(
    name: K,
    args: Parameters<F[K]>,
    signal?: AbortSignal,
  ) => {
    const turn = last.then(() => run({ name, args }, signal));
    last = turn.catch(() => {});
    return turn as Promise<ReturnType<F[K]>>;
  };
}
