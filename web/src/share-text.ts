/**
 * The texts that players share of their results (docs/design.md, 6.3), in the
 * language that they see the site in. Each ends with a link to its puzzles on
 * the site's `origin`.
 */
import { genreName, tierName } from "./daily";
import type { Dictionary } from "./i18n/en";
import { formatTime, helpNotes, type PublicPlay } from "./plays";
import { dailyPath, dayPath } from "./routes";

/** A play of any kind of puzzle. */
type AnyPlay = Pick<PublicPlay, "timeMs" | "hintsUsed" | "checksUsed">;

/** A play's help level, as a color (docs/design.md, 6.5). */
function helpColor({ hintsUsed, checksUsed }: AnyPlay): string {
  if (hintsUsed > 0) return "🟠";
  return checksUsed > 0 ? "🟡" : "🟢";
}

/** A play's line, such as "🟡 Advanced 3:49 (1 check)" for `puzzle` "Advanced". */
function playLine(puzzle: string, play: AnyPlay, t: Dictionary): string {
  const notes = helpNotes(play, t);
  const help = notes.length > 0 ? t.share.help(notes) : "";
  return `${helpColor(play)} ${puzzle} ${formatTime(play.timeMs)}${help}`;
}

/** A streak is one from its second day on. */
function streakLines(streak: number, t: Dictionary): string[] {
  return streak > 1 ? [`🔥 ${t.share.streak(streak)}`] : [];
}

/**
 * One puzzle's result. `streak` is the one that the play keeps, or 0 for a play
 * of another day's puzzle.
 */
export function playText(
  play: PublicPlay,
  streak: number,
  origin: string,
  t: Dictionary,
): string {
  const puzzle = `${genreName(play.genre, t)} ${tierName(play.tier, t)}`;
  return [
    `💮 Rizume ${play.date}`,
    playLine(puzzle, play, t),
    ...streakLines(streak, t),
    origin + dailyPath(play.genre, play.date, play.tier),
  ].join("\n");
}

/**
 * The results of a day's puzzles of one genre, which are at least one. `streak`
 * is today's, or 0 for another day.
 */
export function dayText(
  plays: readonly PublicPlay[],
  streak: number,
  origin: string,
  t: Dictionary,
): string {
  const { date, genre } = plays[0];
  return [
    `💮 Rizume ${date} ${genreName(genre, t)}`,
    ...plays.map((play) => playLine(tierName(play.tier, t), play, t)),
    ...streakLines(streak, t),
    origin + dayPath(genre, date),
  ].join("\n");
}

/**
 * The result of a stored puzzle of free play, which is at `url`. `puzzle` names
 * its genre and its kind.
 */
export function freePlayText(
  puzzle: string,
  play: AnyPlay,
  url: string,
  t: Dictionary,
): string {
  return [
    `💮 Rizume ${t.common.freePlay}`,
    playLine(puzzle, play, t),
    url,
  ].join("\n");
}
