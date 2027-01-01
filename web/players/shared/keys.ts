/**
 * The digit on a key. With Shift, and on a French keyboard without it, the keys of the
 * digits write something else, so these go by their place. `undefined` for any other key.
 */
export function digitOf({
  key,
  code,
}: {
  key: string;
  code: string;
}): string | undefined {
  return /^\d$/.test(key) ? key : /^Digit(\d)$/.exec(code)?.[1];
}
