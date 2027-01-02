import type { SymbolSet } from "./types";
/**
 * The default symbols: the raised fist, the open hand and the victory hand of
 * Noto Emoji as it was drawn in 2017, each in the one colour of its hand. The
 * lines inside a hand are left open, so the cell shows through them, in the
 * light theme and in the dark one. The three differ in shape, so they can be
 * told apart without colour and at small sizes.
 *
 * Hand drawings adapted from Noto Emoji (2017 artwork: emoji_u270a.svg,
 * emoji_u1f590.svg and emoji_u270c.svg), not under this project's MIT licence.
 * Source: https://github.com/googlefonts/noto-emoji
 * Copyright 2013 Google, Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0; full text in
 * LICENSES/Apache-2.0.txt and at http://www.apache.org/licenses/LICENSE-2.0
 * CHANGED from the originals: scaled; drawn in one colour; the lines inside
 * each hand widened and cut out of it; the doubled shapes of the victory hand
 * reduced to one pair; a shape that cannot be seen removed.
 */
export declare const handSymbols: SymbolSet;
