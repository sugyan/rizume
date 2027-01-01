// players/shared/keys.ts
/**
* The digit on a key. With Shift, and on a French keyboard without it, the keys of the
* digits write something else, so these go by their place. `undefined` for any other key.
*/
function digitOf({ key, code }) {
	return /^\d$/.test(key) ? key : /^Digit(\d)$/.exec(code)?.[1];
}
export { digitOf as t };
