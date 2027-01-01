// @vitest-environment happy-dom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import "../../players/shared/test-setup";
import { en } from "../i18n/en";
import type { PlayerAction } from "../replay/recorder";
import type { BoardProps } from "../TimedPlay";
import FreePlay from "./FreePlay";
import { settleAmong } from "./kind";

const ID = "0123456789abcdef0123456789abcdef";
const OTHER = "00000000000000000000000000000001";

/** A puzzle of a genre with nothing but a name and an answer. */
type Puzzle = { clues: string };

/** A player who solves the puzzle with one press, after a look at a hint. */
function Board({
  puzzle,
  onHintRequest,
  onComplete,
}: BoardProps<Puzzle, string, PlayerAction>) {
  return (
    <>
      <p>{puzzle.clues}</p>
      <button
        type="button"
        onClick={() => {
          onHintRequest();
          onComplete();
        }}
      >
        Solve
      </button>
    </>
  );
}

/** Makes a puzzle that is as hard as asked, or else `rated`. */
const make = vi.fn();

/** What the Worker answers, by method and path. */
let answers: Record<string, () => Response>;
const requests = vi.fn<(line: string, body: unknown) => void>();

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });

const play = { id: OTHER, timeMs: 1000, hintsUsed: 1, checksUsed: 0 };

beforeEach(() => {
  make.mockReset().mockImplementation(async ({ difficulty }) => ({
    puzzle: { clues: "a new puzzle" },
    solution: "its answer",
    difficulty,
  }));
  requests.mockReset();
  answers = {
    "GET /api/puzzles/next": () => json({ id: null }),
    "POST /api/puzzles": () =>
      json({ id: ID, play: { ...play, createdAt: 1 } }, 201),
    [`GET /api/puzzles/${ID}/leaderboard`]: () =>
      json({ entries: [{ ...play, rank: null, player: null }], more: false }),
    "GET /api/me": () => json({ uid: OTHER, identities: [], showName: null }),
  };
  vi.stubGlobal("fetch", async (input: string, init?: RequestInit) => {
    const { pathname } = new URL(input, window.location.href);
    const line = `${init?.method ?? "GET"} ${pathname}`;
    requests(line, init?.body ? JSON.parse(String(init.body)) : input);
    return answers[line]();
  });
  // A page in front of the visitor, so that the timer runs.
  vi.spyOn(document, "hasFocus").mockReturnValue(true);
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  window.history.replaceState({}, "", "/skyscrapers/free");
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  sessionStorage.clear();
});

const show = () =>
  render(
    <FreePlay
      genre="skyscrapers"
      Board={Board}
      HowToPlay={() => null}
      settle={settleAmong(
        [4, 5],
        [{ tier: "advanced", size: 4, difficulty: "expert" }],
      )}
      make={make}
    />,
  );

const press = async (name: string) =>
  userEvent.click(await screen.findByRole("button", { name }));

/** Presses "Play", gets a new puzzle and solves it. */
async function solveNew() {
  show();
  await press(en.free.play);
  await press(en.daily.start);
  await press("Solve");
}

/** What the page says above the board, once it has shown the finished one. */
const note = () => screen.findByRole("status", {}, { timeout: 3000 });

it("leads to a stored puzzle that the visitor hasn't solved", async () => {
  const assign = vi
    .spyOn(window.location, "assign")
    .mockImplementation(() => {});
  answers["GET /api/puzzles/next"] = () => json({ id: ID });
  show();
  await press(en.free.play);
  await vi.waitFor(() =>
    expect(assign).toHaveBeenCalledWith(`/skyscrapers/puzzles/${ID}`),
  );
  expect(requests).toHaveBeenCalledWith(
    "GET /api/puzzles/next",
    "/api/puzzles/next?genre=skyscrapers&n=4&difficulty=expert",
  );
  expect(make).not.toHaveBeenCalled();
});

it.each([
  ["there is no stored one", () => json({ id: null })],
  ["the Worker doesn't answer", () => json({}, 500)],
])("makes a new puzzle where %s", async (_, answer) => {
  answers["GET /api/puzzles/next"] = answer;
  show();
  await press(en.free.play);
  expect(await screen.findByText("a new puzzle")).toBeInTheDocument();
  expect(screen.getByText(en.free.fresh)).toBeInTheDocument();
  expect(window.location.search).toMatch(/^\?n=4&difficulty=expert&seed=\d+$/);
});

it("makes a new puzzle for whoever asks for one", async () => {
  show();
  await press(en.free.make);
  expect(await screen.findByText("a new puzzle")).toBeInTheDocument();
  expect(requests).not.toHaveBeenCalledWith(
    "GET /api/puzzles/next",
    expect.anything(),
  );
});

it("makes the puzzle that the address bar names", async () => {
  window.history.replaceState({}, "", "?n=5&difficulty=hard&seed=42");
  show();
  expect(await screen.findByText("a new puzzle")).toBeInTheDocument();
  expect(make).toHaveBeenCalledWith(
    { n: 5, style: null, difficulty: "hard" },
    42n,
    expect.any(AbortSignal),
  );
});

it("says when a new puzzle isn't as hard as asked", async () => {
  make.mockResolvedValue({
    puzzle: { clues: "a new puzzle" },
    solution: "its answer",
    difficulty: "hard",
  });
  show();
  await press(en.free.make);
  expect(
    await screen.findByText(
      `${en.free.otherDifficulty("Expert", "Hard")} ${en.free.fresh}`,
    ),
  ).toBeInTheDocument();
});

it("stores a new puzzle once it is solved, and gives it an address", async () => {
  await solveNew();
  await vi.waitFor(() =>
    expect(window.location.pathname).toBe(`/skyscrapers/puzzles/${ID}`),
  );
  expect(window.location.search).toBe("");
  expect(requests).toHaveBeenCalledWith("POST /api/puzzles", {
    genre: "skyscrapers",
    n: 4,
    style: null,
    difficulty: "expert",
    puzzle: { clues: "a new puzzle" },
    timeMs: expect.any(Number),
    hintsUsed: 1,
    checksUsed: 0,
    finalBoard: "its answer",
  });
  expect(await note()).toHaveTextContent(en.free.savedNew);
});

it("lets the visitor go on once the site stores no more that day", async () => {
  answers["POST /api/puzzles"] = () =>
    json({ error: { code: "limit_reached", message: "Enough" } }, 429);
  await solveNew();
  expect(await note()).toHaveTextContent(en.free.limit);
  expect(window.location.pathname).toBe("/skyscrapers/free");
  // Trying again wouldn't help, and there is a next puzzle all the same.
  expect(screen.queryByText(en.daily.tryAgain)).not.toBeInTheDocument();
  const [next] = await screen.findAllByRole("link", { name: en.free.next });
  expect(next.getAttribute("href")).toMatch(
    /^\/skyscrapers\/free\?n=4&difficulty=expert&seed=\d+$/,
  );
});
