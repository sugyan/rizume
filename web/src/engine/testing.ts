import { vi } from "vitest";
import { serve } from "./worker";

type Served = [
  load: Parameters<typeof serve>[0],
  functions: Parameters<typeof serve>[1],
];

/**
 * A stand-in for a web worker, which Node doesn't have. It serves `functions` in
 * the test itself, at the other end of a channel, so that everything is cloned on
 * its way, as between a page and a worker.
 */
export function workerWith(...served: Served) {
  const { port1, port2 } = new MessageChannel();
  serve(...served, port1);
  const terminate = vi.fn(() => port2.close());
  return Object.assign(port2, {
    terminate,
    onerror: null,
  }) as unknown as Worker;
}

/** Has every new `Worker` be such a stand-in. */
export function stubWorkers(...served: Served) {
  vi.stubGlobal("Worker", function () {
    return workerWith(...served);
  });
}
