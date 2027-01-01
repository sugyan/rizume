/**
 * Calls one of the host's callbacks. An error it throws is reported, as an
 * uncaught one would be, instead of being thrown into the package, where it
 * would leave what called it half done.
 */
export declare function callHost<A extends unknown[]>(callback: ((...args: A) => void) | undefined, ...args: A): void;
