/**
 * The text of a hint, line by line. That of a what-if has several lines, one for
 * each round among them. These hang on their numbers, so that a round that wraps
 * is still seen as one.
 *
 * Every line is a block, and the line breaks stay between them, where they show
 * nothing: the text of the element is the sentence, letter by letter, and so is
 * what one copies.
 */
export declare function TextLines({ text }: {
    text: string;
}): string | import("react").JSX.Element[];
