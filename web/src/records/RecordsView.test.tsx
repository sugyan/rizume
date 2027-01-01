// @vitest-environment happy-dom
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import "../../players/shared/test-setup";
import type { SolvedPuzzle } from "../free/api";
import { en } from "../i18n/en";
import type { Records } from "../plays";
import RecordsView from "./RecordsView";

const RECORDS: Records = {
  streak: 1,
  longestStreak: 1,
  totals: [{ genre: "skyscrapers", tier: "beginner", solved: 1 }],
  free: [{ genre: "skyscrapers", solved: 3 }],
  plays: [
    {
      id: "a",
      date: "2027-01-02",
      genre: "skyscrapers",
      tier: "beginner",
      n: 4,
      timeMs: 61_000,
      hintsUsed: 0,
      checksUsed: 0,
      official: true,
    },
  ],
};

/** A puzzle that the visitor solved at a time of day in January 2027. */
const solved = (id: string, at: string, hintsUsed = 0): SolvedPuzzle => ({
  id,
  genre: "skyscrapers",
  n: 7,
  style: null,
  difficulty: "expert",
  play: {
    id: `play-${id}`,
    timeMs: 754_000,
    hintsUsed,
    checksUsed: 0,
    createdAt: Date.parse(`2027-01-${at}Z`),
  },
});

const LATEST = [
  solved("c", "02T10:00:00", 2),
  solved("b", "02T00:00:00"),
  solved("a", "01T23:59:59"),
];

const answer = vi.fn<(url: string) => Response>();

beforeEach(() => {
  answer
    .mockReset()
    .mockImplementation(() => Response.json({ puzzles: LATEST, more: false }));
  vi.stubGlobal("fetch", async (url: string) => answer(url));
  window.history.replaceState({}, "", "/me");
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const showFree = () =>
  userEvent.click(screen.getByRole("link", { name: en.common.freePlay }));

/** The cards of the list, each as its date and the text of its puzzles. */
const cards = () =>
  screen.getAllByRole("heading", { level: 3 }).map((date) => [
    date.textContent,
    ...within(date.closest("li")!)
      .getAllByRole("link")
      .map((link) => [link.getAttribute("href"), link.textContent]),
  ]);

it("lists the puzzles of free play by the day on which they were solved", async () => {
  render(<RecordsView records={RECORDS} own replays />);
  expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(
    en.records.byDay,
  );
  expect(answer).not.toHaveBeenCalled();

  await showFree();
  await screen.findByText("2027-01-01");
  expect(cards()).toEqual([
    [
      "2027-01-02",
      ["/skyscrapers/puzzles/c", "Skyscrapers7×7 · Expert12:342 hints"],
      ["/skyscrapers/puzzles/b", "Skyscrapers7×7 · Expert12:34"],
    ],
    ["2027-01-01", ["/skyscrapers/puzzles/a", "Skyscrapers7×7 · Expert12:34"]],
  ]);
  expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(
    en.common.freePlay,
  );
  expect(screen.queryByRole("button")).toBeNull();
});

it("keeps the view in the address, for the way back from a puzzle", async () => {
  window.history.replaceState({}, "", "/me#free");
  render(<RecordsView records={RECORDS} own replays />);
  expect(await screen.findByText(en.records.onlyYou)).toBeInTheDocument();
  await userEvent.click(screen.getByRole("link", { name: en.records.byDay }));
  expect(window.location.hash).toBe("#days");
  expect(screen.queryByText(en.records.onlyYou)).toBeNull();
});

it("gets those further back, a page at a time", async () => {
  answer.mockImplementation((url) =>
    Response.json(
      url.includes("before")
        ? { puzzles: LATEST.slice(2), more: false }
        : { puzzles: LATEST.slice(0, 2), more: true },
    ),
  );
  render(<RecordsView records={RECORDS} own replays />);
  await showFree();
  await userEvent.click(
    await screen.findByRole("button", { name: en.records.more }),
  );
  await screen.findByText("2027-01-01");
  expect(cards().map((card) => card.length - 1)).toEqual([2, 1]);
  expect(answer.mock.calls).toEqual([
    ["/api/me/puzzles"],
    [`/api/me/puzzles?before=${LATEST[1].play.createdAt}`],
  ]);
  expect(screen.queryByRole("button")).toBeNull();
});

it("says why the list didn't come, and tries again", async () => {
  answer.mockImplementationOnce(() => Response.json({}, { status: 500 }));
  render(<RecordsView records={RECORDS} own replays />);
  await showFree();
  expect(await screen.findByRole("alert")).toHaveTextContent("HTTP 500");
  await userEvent.click(screen.getByRole("button", { name: en.records.more }));
  expect(await screen.findByText("2027-01-01")).toBeInTheDocument();
  expect(screen.queryByRole("alert")).toBeNull();
});

it("begins with free play for a visitor who has solved nothing else", async () => {
  render(
    <RecordsView records={{ ...RECORDS, totals: [], plays: [] }} own replays />,
  );
  expect(await screen.findByText("2027-01-01")).toBeInTheDocument();
});

it.each([
  ["the records of another player", { records: RECORDS, own: false }],
  [
    "a visitor who has solved none there",
    { records: { ...RECORDS, free: [] }, own: true },
  ],
])("leaves out free play for %s", async (_, props) => {
  window.history.replaceState({}, "", "/me#free");
  render(<RecordsView {...props} replays />);
  await act(async () => {});
  expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(
    en.records.byDay,
  );
  expect(screen.queryByRole("link", { name: en.common.freePlay })).toBeNull();
  expect(answer).not.toHaveBeenCalled();
});
