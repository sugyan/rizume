/** The top page, at /: what the site is, and a link to each genre. */
export default function Home() {
  return (
    <main className="mx-auto max-w-md px-5 pt-16 pb-10">
      <h1 className="text-3xl font-bold">Rizume</h1>
      <p className="mt-2 text-gray-600 dark:text-slate-400">
        Logic puzzles that can be solved by pure logic, 理詰め (rizume) in
        Japanese. New puzzles every day, the same for everyone.
      </p>

      <ul className="mt-8 space-y-3">
        <li>
          <a
            href="/skyscrapers"
            className="block rounded-lg border border-gray-300 p-4 hover:bg-gray-100 dark:border-slate-600 dark:hover:bg-slate-800"
          >
            <h2 className="text-lg font-semibold">Skyscrapers</h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-slate-400">
              Fill the grid with skyscrapers. Each clue tells how many of them
              can be seen from its side. Three puzzles a day, from 4×4 to 6×6.
            </p>
          </a>
        </li>
      </ul>

      <p className="mt-8 text-sm text-gray-500 dark:text-slate-400">
        Times to compare and replays to watch are on the way. Until then,
        Skyscrapers also has{" "}
        <a
          href="/skyscrapers/free"
          className="text-blue-600 underline hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
        >
          free play
        </a>
        .
      </p>
    </main>
  );
}
