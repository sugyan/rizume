import { useEffect } from "react";
import type { Page } from "./routes";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";
import SkyscrapersFreePlay from "./pages/SkyscrapersFreePlay";

const TITLES: Record<Page, string> = {
  home: "Rizume",
  "skyscrapers-free-play": "Skyscrapers free play – Rizume",
  "not-found": "Page not found – Rizume",
};

/** The site's name, linking to the top page, above every other page. */
function SiteHeader() {
  return (
    <header className="border-b border-gray-200 dark:border-slate-700">
      <div className="mx-auto max-w-3xl px-5 py-3">
        <a href="/" className="font-bold hover:underline">
          Rizume
        </a>
      </div>
    </header>
  );
}

export default function App({ page }: { page: Page }) {
  useEffect(() => {
    document.title = TITLES[page];
  }, [page]);

  if (page === "home") return <Home />;
  return (
    <>
      <SiteHeader />
      {page === "skyscrapers-free-play" ? (
        <SkyscrapersFreePlay />
      ) : (
        <NotFound />
      )}
    </>
  );
}
