import { useEffect } from "react";
import { tierName } from "./daily";
import type { Route } from "./routes";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";
import SkyscrapersDaily from "./pages/SkyscrapersDaily";
import SkyscrapersDay from "./pages/SkyscrapersDay";
import SkyscrapersFreePlay from "./pages/SkyscrapersFreePlay";

/** The page's title, ending with the site's name. */
function title(route: Route): string {
  switch (route.page) {
    case "home":
      return "Rizume";
    case "skyscrapers-day":
      return route.date === null
        ? "Today's Skyscrapers – Rizume"
        : `Skyscrapers ${route.date} – Rizume`;
    case "skyscrapers-daily":
      return `Skyscrapers ${route.date} ${tierName(route.tier)} – Rizume`;
    case "skyscrapers-free-play":
      return "Skyscrapers free play – Rizume";
    case "not-found":
      return "Page not found – Rizume";
  }
}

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

function Page({ route }: { route: Route }) {
  switch (route.page) {
    case "home":
      return <Home />;
    case "skyscrapers-day":
      return <SkyscrapersDay date={route.date} />;
    case "skyscrapers-daily":
      return <SkyscrapersDaily date={route.date} tier={route.tier} />;
    case "skyscrapers-free-play":
      return <SkyscrapersFreePlay />;
    case "not-found":
      return <NotFound />;
  }
}

export default function App({ route }: { route: Route }) {
  useEffect(() => {
    document.title = title(route);
  }, [route]);

  if (route.page === "home") return <Home />;
  return (
    <>
      <SiteHeader />
      <Page route={route} />
    </>
  );
}
