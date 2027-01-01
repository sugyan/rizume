import type { ReactNode } from "react";
import type { Difficulty } from "../../players/skyscrapers";
import type { LoginError } from "../account";
import type { Appearance } from "../appearance";
import type { Genre } from "../routes";
import { privacy, terms } from "./policies";

/** A number of things, such as "1 day" or "3 days". */
function count(n: number, noun: string): string {
  return n === 1 ? `1 ${noun}` : `${n} ${noun}s`;
}

/**
 * Every text the site's pages show, in English (docs/design.md, 3.5). Its
 * type is the shape of every language's dictionary; a text that another one
 * lacks shows in English. Pages get the visitor's dictionary from `useText()`.
 *
 * A text with values in it is a function that builds the whole sentence,
 * since another language may put them in another order. A sentence with a
 * link in it takes the link. Numbers, dates, times, board sizes such as 4×4,
 * the site's name and its tagline read the same in every language, so they
 * stay in the code.
 */
export const en = {
  /** Texts that more than one page shows. */
  common: {
    /** What stands between two sentences, or a sentence and a link. */
    sentenceGap: " ",
    todaysPuzzles: "Today's puzzles",
    pastPuzzles: "Past puzzles",
    freePlay: "Free play",
    records: "Records",
    settings: "Settings",
    language: "Language",
    logIn: "Log in",
    howToPlay: "How to play",
    notReady: "Today's puzzles aren't ready yet. Check back soon.",
    loadingPuzzles: "Loading the puzzles…",
    puzzlesError: (message: string) =>
      `Couldn't load the puzzles (${message}). Try reloading the page.`,
    resultsError: (message: string) =>
      `Couldn't load your results (${message}).`,
  },

  /** What a page shows for each id (3.2). */
  genres: {
    skyscrapers: "Skyscrapers",
    "zebra-loop": "Zebra Loop",
    "guchopa-2": "Guchopa 2",
    "guchopa-3": "Guchopa 3",
  } satisfies Record<Genre, string>,
  tiers: {
    beginner: "Beginner",
    intermediate: "Intermediate",
    advanced: "Advanced",
  },
  difficulties: {
    easy: "Easy",
    medium: "Medium",
    hard: "Hard",
    expert: "Expert",
    master: "Master",
  } satisfies Record<Difficulty, string>,

  /**
   * Pages' titles, before the site's name. A page whose title is its heading
   * uses the heading.
   */
  titles: {
    today: (genre: string) => `Today's ${genre}`,
    day: (genre: string, date: string) => `${genre} (${date})`,
    daily: (genre: string, date: string, tier: string) =>
      `${genre} (${date}, ${tier})`,
    archive: (genre: string) => `Past ${genre} puzzles`,
    freePlay: (genre: string) => `${genre} free play`,
    /** A stored puzzle of free play. */
    freePuzzle: (genre: string) => `${genre} puzzle`,
    player: (name: string) => `${name}'s records`,
    /** `puzzle` is the title of its page. */
    replay: (puzzle: string) => `Replay of ${puzzle}`,
  },

  /** How long until the next puzzles, as `formatCountdown` builds it. */
  countdown: {
    underAMinute: "less than a minute",
    minutes: (minutes: number) => `${minutes}m`,
    hours: (hours: number, minutes: number) =>
      `${hours}h ${String(minutes).padStart(2, "0")}m`,
  },

  /** The visitor's streak (6.4). */
  streak: {
    start: "Solve one of today's puzzles to start a streak.",
    short: (days: number) => `${days}-day streak.`,
    long: (days: number) => `Streak: ${count(days, "day")}.`,
    keepTomorrow: "Come back tomorrow to keep it going.",
    keepToday: "Solve one of today's puzzles to keep it going.",
  },

  /** The top page. */
  home: {
    intro: (
      <>
        Every day brings new puzzles, the same for everyone. Each one has a
        single answer that you can reach step by step, without guessing:{" "}
        <i>rizume</i> (<span lang="ja">理詰め</span>) in Japanese.
      </>
    ),
    play: "Play today's puzzles",
    solvedBoards:
      "A solved Skyscrapers puzzle, filled with numbers, a solved Guchopa puzzle, filled with rock and paper, and a solved Zebra Loop puzzle, with one closed loop through its cells",
    /** `size` is that of the largest boards, such as 8×8. */
    freePlay: (size: string) => `Free play, up to ${size}`,
    skyscrapers: (
      <>
        Fill the grid with buildings from 1 to <i>N</i> stories high, one of
        each height in every row and every column. A number outside the grid
        says how many buildings you can see from there: a taller building hides
        the shorter ones behind it.
      </>
    ),
    sightLine: (heights: readonly number[], visible: number) =>
      `The row ${heights.join(" ")} seen from the left: ${visible} buildings can be seen`,
    sightLineCaption:
      "From the left you see the 2 and the 4. The 1 and the 3 hide behind taller buildings, so the clue is 2.",
    guchopa2:
      "Fill the grid with rock and paper. Every row and every column holds as many of one as of the other, and never more than two of a kind next to each other. A sign between two cells says whether they hold the same hand (=) or different ones (×).",
    guchopaRow:
      "A 4 by 4 Guchopa puzzle. Its second row has two rocks, and paper in the other two cells.",
    guchopaRowCaption:
      "The second row already has its two rocks, so its other two cells are paper.",
    guchopa3:
      "Fill the grid with rock, paper and scissors. Every row and every column holds as many of each, and never more than two of a kind next to each other. A sign between two cells says that they hold the same hand (=), or which of them wins: it opens toward the winner.",
    guchopaSign:
      "A 6 by 6 Guchopa puzzle with rock, paper and scissors. In its fourth row, a sign opens toward a paper, and the cell on its other side holds a rock.",
    guchopaSignCaption:
      "In the fourth row, the sign opens toward the paper, so paper wins there. The cell beside it is a rock.",
    zebraLoop:
      "Draw one closed loop that passes through every open cell once. It moves up, down, left or right, never enters a black cell and never crosses a wall. A number outside the grid says how many times the loop crosses that whole grid line.",
    zebraLoopExample:
      "A solved 5 by 5 Zebra Loop puzzle, with a black cell, a wall and the number 4 beside the line under the second row.",
    zebraLoopCaption:
      "The loop crosses the line under the second row in four places, so its number is 4.",
    features: "How Rizume works",
    daily: "A new set every day",
    dailyText: (time: string) =>
      `New puzzles come out every day at ${time} your time, from a quick 4×4 to a tough 9×9. Everyone gets the same ones.`,
    logic: "Logic, not luck",
    logicText:
      "Every puzzle has exactly one answer, and reasoning alone gets you there. Stuck? A hint explains the next step.",
    records: "Keep your streak",
    recordsText:
      "Play without an account. Log in with Bluesky to keep your records on every device.",
    compare: "Everyone's times",
    compareText:
      "Once you solve a puzzle, see how long the others took, and watch the replays they share.",
  },

  /** Today's puzzles on the top page. */
  today: {
    newPuzzles: (countdown: string) => `New puzzles in ${countdown}`,
    play: "Play",
    error: (message: string) =>
      `Couldn't load today's puzzles (${message}). Try reloading the page.`,
  },

  /** A day's puzzles, at /{genre}/{date}. */
  day: {
    today: (date: string) => `Today, ${date}`,
    none: "There are no puzzles for this day.",
    newPuzzles: (countdown: string) => `New puzzles in ${countdown}.`,
    past: "These are past puzzles.",
    notOut: "This day's puzzles aren't out yet.",
    notFound: "There are no puzzles at this address.",
    otherDays: "Other days",
    more: (freePlay: ReactNode) => (
      <>Want more? {freePlay} has puzzles of any size, any time.</>
    ),
  },

  /** Past days' puzzles, at /{genre}/archive. */
  archive: {
    none: "There are no puzzles for these days.",
    older: "Older puzzles",
    latest: "Latest puzzles",
  },

  /** A daily puzzle, at /{genre}/{date}/{tier}. */
  daily: {
    loading: "Loading the puzzle…",
    error: (message: string) =>
      `Couldn't load the puzzle (${message}). Try reloading the page.`,
    noTier: (tier: string, date: string) =>
      `There is no ${tier} puzzle on ${date}.`,
    thisDay: "This day's puzzles",
    notOut: "This puzzle isn't out yet.",
    notFound: "There is no puzzle at this address.",
    puzzle: (tier: string, size: string) => `${tier}, ${size}`,
    solvedBefore: (time: string) =>
      `You solved this puzzle in ${time}. That time stands, so playing again won't change it.`,
    timer:
      "The timer starts when you press Start, and stops while you're away.",
    start: "Start",
    playAgain: "Play again",
    paused: "Paused",
    pausedText:
      "The timer stops while you're away from this page. Click the page to go on.",
    time: "Time",
    timePaused: "Time, paused",

    // The result of a play completed on this visit.
    solvedTitle: "Solved!",
    seeBoard: "See the board",
    close: "Close",
    notSaved: (message: string) => `Your time wasn't saved (${message}).`,
    solved: (time: string) => `Solved in ${time}.`,
    saving: "Saving your time…",
    solvedUnsaved: (time: string) => `Solved in ${time},`,
    unsaved: (message: string) => `but your time wasn't saved (${message}).`,
    tryAgain: "Try again",
    solvedStored: (time: string) => `Solved in ${time}!`,
    streak: (days: number) => `Your streak is ${count(days, "day")}.`,
    late: "This puzzle's day is over, so it doesn't count toward your streak.",
    earlier: (time: string) =>
      `You solved this puzzle before, in ${time}, and that time stands.`,
    /** `genre` is null when it is the genre of the puzzle just solved. */
    next: (tier: string, genre: string | null) =>
      genre === null ? `Next: ${tier}` : `Next: ${genre}, ${tier}`,
    allToday: "That's all of today's puzzles.",
    allThisDay: "That's all of this day's puzzles.",
  },

  /**
   * Free play, at /{genre}/free, and its puzzles (3.4). What they have in common
   * with daily puzzles is in `daily`.
   */
  free: {
    form: "Choose a puzzle",
    play: "Play",
    make: "Make a new one",
    /** Under those two buttons. */
    buttons:
      "Play gives you a puzzle that someone else has solved and you haven't. When there is none, it makes a new one.",

    // Before Start, on a new puzzle.
    fresh:
      "This puzzle is freshly made. Once you solve it, it gets a page of its own, where others can play it too.",
    /** Both are difficulties: the one asked for, and that of the puzzle. */
    otherDifficulty: (asked: string, got: string) =>
      `No ${asked.toLowerCase()} puzzle came up. This one is ${got.toLowerCase()}.`,

    // The result.
    saved: "Your time is saved.",
    savedNew: "Your time is saved, and the puzzle has a page of its own now.",
    limit:
      "Free play has saved all it can for today, so this result isn't kept. You can go on playing.",
    next: "Next puzzle",
  },

  /** Sharing results, and what the shared text says about them (6.3). */
  share: {
    /** One puzzle's result. */
    result: "Share your result",
    /** Those of a genre's day so far. */
    results: "Share your results",
    /** The same, once all `puzzles` are solved. */
    all: (puzzles: number) => `Share all ${puzzles}`,

    // Below the text, where the system has no share sheet.
    copy: "Copy",
    copied: "Copied",
    copyFailed: "Couldn't copy the text. Select it above and copy it yourself.",
    /** `site` is X or Bluesky. */
    post: (site: string) => `Post on ${site}`,

    // In the text.
    /** After a time. `notes` are such as "1 check". */
    help: (notes: readonly string[]) => ` (${notes.join(", ")})`,
    streak: (days: number) => `${days}-day streak`,
  },

  /**
   * Everyone who solved a puzzle, on its page (6.3). `more` says that there are
   * more of them than `n`.
   */
  leaderboard: {
    // Before the visitor solves it.
    solved: (n: number, more: boolean) =>
      n === 1
        ? "1 person has solved it."
        : `${n}${more ? "+" : ""} people have solved it.`,
    none: "Nobody has solved it yet. Be the first!",

    // After.
    heading: "Everyone's times",
    first: "You're the first! Others will show up here.",
    youAndOthers: (n: number, more: boolean) =>
      n === 1
        ? "You and 1 other have solved it."
        : `You and ${n}${more ? "+" : ""} others have solved it.`,
    you: "You",
    usual: "Your usual time",
    others: "Also solved it, with help or after its day",
    /** The same in free play, whose puzzles have no day. */
    helped: "Also solved it, with help",
    showMore: "Show more",
    error: (message: string) => `Couldn't load everyone's times (${message}).`,
  },

  /** Who a player is to others, on leaderboards and at /settings (6.7). */
  names: {
    anonymous: "Anonymous",
    ask: "How should others see you?",
    askNote:
      "On every leaderboard. Your name will link to a page of your records. You can change it in Settings.",
    seenAs: (name: ReactNode) => <>Others see you as {name}.</>,
    change: "Change",
    logIn: (logIn: ReactNode) => (
      <>Others see you as Anonymous. {logIn} to show your name and icon.</>
    ),
    saveFailed: "Couldn't save your choice. Please try again.",
  },

  /**
   * The replay of a play, at /{genre}/{date}/{tier}/replays/{id} (6.3), and
   * who can watch the visitor's (6.7).
   */
  replays: {
    heading: "Replay",
    // Names a link that shows only a triangle.
    watch: (name: string) => `Watch the replay of ${name}`,
    watchYours: "Watch your replay",
    loading: "Loading the replay…",
    error: (message: string) =>
      `Couldn't load the replay (${message}). Try reloading the page.`,
    broken: "This replay can't be played.",
    locked:
      "This replay opens once you have solved the puzzle, or once its day is over.",
    toPuzzle: "Go to the puzzle",
    notFound: "There is no replay here.",
    notFoundNote:
      "The player may keep their replays to themselves, or the address may be wrong.",
    unsolved: (solveItFirst: ReactNode) => (
      <>
        You haven't solved this puzzle yet, and the replay shows its answer.{" "}
        {solveItFirst}
      </>
    ),
    solveItFirst: "Solve it first",

    // The controls.
    board: "The board",
    play: "Play",
    pause: "Pause",
    playAgain: "Play again",
    previous: "Previous move",
    next: "Next move",
    position: "Position in the replay",
    time: (at: string, end: string) => `${at} of ${end}`,
    speed: "Speed",
    hint: "Hint",
    check: "Check",
    waits: "Long waits between moves pass faster.",
    truncated:
      "This play was too long to keep whole, so its replay ends early.",

    // Who can watch the visitor's.
    ask: "Who can watch your replays?",
    everyone: "Everyone",
    onlyMe: "Only me",
    about:
      "A replay plays your moves back. Others can watch it once they have solved the puzzle too, or once its day is over.",
    askNote: "This goes for past puzzles too. You can change it in Settings.",
    whoCan: (everyone: boolean): string =>
      everyone
        ? "Everyone can watch your replays."
        : "Only you can watch your replays.",
  },

  /** The visitor's records, at /me, and what a player's page has of them. */
  records: {
    heading: "Your records",
    kept: "Kept for this browser, or for your Bluesky account once you log in.",
    shown: (yourPage: ReactNode) => <>Others can see them on {yourPage}.</>,
    yourPage: "your page",
    loading: "Loading your records…",
    error: (message: string) =>
      `Couldn't load your records (${message}). Try reloading the page.`,
    none: "You haven't solved a puzzle yet.",
    solved: "Solved",
    streak: "Streak",
    /** The longest streak, beside the current one. */
    longest: "Longest",
    // `large` is the number in larger type.
    puzzles: (large: ReactNode): ReactNode => large,
    days: (days: number, large: ReactNode): ReactNode => (
      <>
        {large} {days === 1 ? "day" : "days"}
      </>
    ),
    /** Heads the column of the puzzles solved in free play. */
    free: "Free",
    byDay: "Day by day",
    /** For a player who has only solved puzzles in free play. */
    noneDaily: "No daily puzzles solved yet.",
    /** Before a link for each genre. */
    missed: "Missed a day? Past puzzles are still there to solve:",
    hints: (n: number) => count(n, "hint"),
    checks: (n: number) => count(n, "check"),
    late: "after its day",
    latest: (days: number) => `These are the latest ${days} days.`,
    /** Above the list of the puzzles solved in free play. */
    onlyYou: "Only you can see this list.",
    /** Gets those further back. */
    more: "Show more",
  },

  /** A player's records, as others see them, at /players/{id} (6.7). */
  player: {
    heading: "A player's records",
    loading: "Loading this player's records…",
    error: (message: string) =>
      `Couldn't load this player's records (${message}). Try reloading the page.`,
    profile: "Bluesky profile",
    yours: "This is your page, as others see it.",
    none: "No puzzles solved yet.",
    notFound: "There is no player's page here.",
    notFoundNote:
      "The player may have hidden their name, or the address may be wrong.",
  },

  /** The visitor's settings, at /settings. */
  settings: {
    languageNote:
      "Starts as your browser's language. Your choice is kept in this browser.",
    appearance: "Appearance",
    appearances: {
      system: "System",
      light: "Light",
      dark: "Dark",
    } satisfies Record<Appearance, string>,
    appearanceNote:
      "System follows your device's setting. Your choice is kept in this browser.",
    seenAs: "How others see you",
    seenAsNote:
      "On every leaderboard, past ones too. Your name and icon are the ones you have on Bluesky, and link to a page of your records.",
    replays: "Who can watch your replays",
    replaysNote: "Your choice goes for past puzzles too.",
    loggedInOnly:
      "Your Bluesky settings hide your profile from people who aren't logged in, so your icon doesn't show here.",
    noHandle:
      "Bluesky can't confirm your handle right now, so there is no name to show.",
    account: "Account",
    loggedIn: (name: string) => `Logged in with Bluesky as ${name}.`,
    loggedOut:
      "Log in with Bluesky to keep your records on every device, and to show your name on leaderboards.",
    logOut: "Log out",
    logOutFailed: "Couldn't log out. Please try again.",
  },

  /** The login page, at /login. */
  login: {
    intro:
      "Log in with your Bluesky account. Every puzzle can be played without logging in.",
    errors: {
      handle:
        "No Bluesky account was found for that handle. Check the spelling, or leave the field empty to log in on bsky.social.",
      cancelled: "The login was cancelled.",
      failed: "The login didn't go through. Please try again.",
    } satisfies Record<LoginError, string>,
    handle: "Bluesky handle",
    handleHint: "Leave it empty to log in on bsky.social.",
    submit: "Log in with Bluesky",
    agree: (terms: ReactNode, privacy: ReactNode) => (
      <>
        By logging in, you agree to the {terms}. The {privacy} says what Rizume
        keeps about you.
      </>
    ),
    terms: "terms of use",
    privacy: "privacy policy",
    back: "Go back without logging in",
  },

  /** The privacy policy and the terms of use, at /privacy and /terms (3.6). */
  policies: {
    updated: (date: string) => `Last updated: ${date}`,
    privacy,
    terms,
  },

  /** How the site is used, at /admin, for its owner (6.8). */
  admin: {
    heading: "How the site is used",
    note: (time: string) =>
      `The large numbers are people who solved a daily puzzle. A day starts at ${time} your time.`,
    /** `date` is in the reader's words, such as "December 27". */
    since: (date: string) =>
      `Visitors, and those who started a puzzle, are counted from ${date} on.`,
    loading: "Loading the numbers…",
    error: (message: string) =>
      `Couldn't load the numbers (${message}). Try reloading the page.`,
    today: "Today",
    week: "7 days",
    month: "30 days",
    people: (n: number) => `${n} ${n === 1 ? "person" : "people"}`,
    /** What stands after a number in larger type. */
    peopleUnit: (n: number): string => (n === 1 ? "person" : "people"),
    // These stand beside numbers in narrow columns.
    visitors: "Visitors",
    starters: "Started",
    solved: "Puzzles",
    first: "New",
    yesterday: "Yesterday",
    weekBefore: "Before",
    loggedIn: "Logged in",
    solversByDay: "People who solved a puzzle",
    newPlayers: "First time",
    returning: "Solved before",
    visitorsByDay: "Visitors",
    started: "Started a puzzle",
    notStarted: "Didn't",
    table: "Show as a table",
    day: "Day",
    everyone: "Everyone",
    howOften: "Days they played, out of 30",
    /** `to` is null in the last row, which has no end. */
    days: (from: number, to: number | null) => {
      if (to === null) return `${from} days or more`;
      return from === to ? count(from, "day") : `${from}–${to} days`;
    },
    sites: "Where visitors came from (7 days)",
    /** Those who followed no link, or whose browser didn't say. */
    noSite: "Direct or unknown",
    solvers: "Solved",
    noVisitors: "Nothing recorded yet.",
    sitesLimit: (n: number) => `The ${n} sites with the most visitors.`,
    byPuzzle: "Puzzles solved in the last 7 days",
    solves: "Solved",
    /** The share of the puzzles started that were solved. */
    finished: "Finished",
    median: "Median time",
    helped: "Used help",
  },

  /** Any path the site has no page for. */
  notFound: {
    heading: "Page not found",
    home: "Go to the top page",
  },
};

export type Dictionary = typeof en;
