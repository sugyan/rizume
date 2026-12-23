/**
 * Loads a WebAssembly module with `init`, once for the page. After a failure,
 * such as a network error, the next call loads it again, instead of failing
 * until the page is reloaded.
 */
export function loadOnce(init: () => Promise<unknown>): () => Promise<void> {
  let loading: Promise<void> | null = null;
  return () => {
    loading ??= init().then(
      () => {},
      (error: unknown) => {
        loading = null;
        throw error;
      },
    );
    return loading;
  };
}
