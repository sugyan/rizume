/** Shown for any path the site has no page for. */
export default function NotFound() {
  return (
    <main className="mx-auto max-w-md px-5 pt-16 text-center">
      <h1 className="text-2xl font-bold">Page not found</h1>
      <p className="mt-3">
        <a
          href="/"
          className="text-blue-600 underline hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
        >
          Go to the top page
        </a>
      </p>
    </main>
  );
}
