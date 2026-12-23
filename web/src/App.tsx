import { useEffect } from "react";
import AccountStatus from "./AccountStatus";
import { SealMark, SiteLogo } from "./Logo";
import { tierName } from "./daily";
import type { Dictionary } from "./i18n/en";
import { useText } from "./i18n/language";
import type { Route } from "./routes";
import GuchopaFreePlay from "./pages/GuchopaFreePlay";
import Home from "./pages/Home";
import Login from "./pages/Login";
import MyRecords from "./pages/MyRecords";
import NotFound from "./pages/NotFound";
import PlayerRecords from "./pages/PlayerRecords";
import Settings from "./pages/Settings";
import SkyscrapersArchive from "./pages/SkyscrapersArchive";
import SkyscrapersDaily from "./pages/SkyscrapersDaily";
import SkyscrapersDay from "./pages/SkyscrapersDay";
import SkyscrapersFreePlay from "./pages/SkyscrapersFreePlay";
import { pageTitle } from "./title";

/** A player's page puts the player's name in its title itself. */
type TitledRoute = Exclude<Route, { page: "player" }>;

/** What the title calls the page. The top page is the site itself. */
function pageName(route: TitledRoute, t: Dictionary): string | null {
  const genre = t.genres.skyscrapers;
  switch (route.page) {
    case "home":
      return null;
    case "skyscrapers-day":
      return route.date === null
        ? t.titles.today(genre)
        : t.titles.day(genre, route.date);
    case "skyscrapers-daily":
      return t.titles.daily(genre, route.date, tierName(route.tier, t));
    case "skyscrapers-archive":
      return t.titles.archive(genre);
    case "skyscrapers-free-play":
      return t.titles.freePlay(genre);
    case "guchopa-free-play":
      return t.titles.freePlay(t.genres.guchopa);
    case "login":
      return t.common.logIn;
    case "me":
      return t.records.heading;
    case "settings":
      return t.common.settings;
    case "not-found":
      return t.notFound.heading;
  }
}

/**
 * The site's mark and name, linking to the top page, above every page, with
 * the visitor's account on the right. The login page leaves the account out.
 */
function SiteHeader({ account }: { account: boolean }) {
  return (
    <header className="border-b border-gray-200 dark:border-slate-800">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-5 sm:gap-4">
        <SiteLogo />
        {account && <AccountStatus />}
      </div>
    </header>
  );
}

/** Links that every page ends with. */
function SiteFooter() {
  const t = useText();
  const link = "hover:text-gray-900 hover:underline dark:hover:text-white";
  return (
    <footer className="border-t border-gray-200 dark:border-slate-800">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-8 gap-y-3 px-5 py-6 text-sm text-gray-600 dark:text-slate-400">
        <p className="flex items-center gap-2">
          <SealMark className="size-5" />
          <span>
            <span className="font-semibold text-gray-900 dark:text-white">
              Rizume
            </span>{" "}
            · {t.common.tagline}
          </span>
        </p>
        <nav className="flex flex-wrap gap-x-5 gap-y-1">
          <a href="/skyscrapers" className={link}>
            {t.genres.skyscrapers}
          </a>
          <a href="/skyscrapers/free" className={link}>
            {t.titles.freePlay(t.genres.skyscrapers)}
          </a>
          <a href="/guchopa/free" className={link}>
            {t.titles.freePlay(t.genres.guchopa)}
          </a>
          <a href="/me" className={link}>
            {t.common.records}
          </a>
          <a href="https://github.com/sugyan/rizume" className={link}>
            GitHub
          </a>
        </nav>
      </div>
    </footer>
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
    case "skyscrapers-archive":
      return <SkyscrapersArchive />;
    case "skyscrapers-free-play":
      return <SkyscrapersFreePlay />;
    case "guchopa-free-play":
      return <GuchopaFreePlay />;
    case "login":
      return <Login />;
    case "me":
      return <MyRecords />;
    case "player":
      return <PlayerRecords id={route.id} />;
    case "settings":
      return <Settings />;
    case "not-found":
      return <NotFound />;
  }
}

export default function App({ route }: { route: Route }) {
  const t = useText();
  useEffect(() => {
    if (route.page !== "player") document.title = pageTitle(pageName(route, t));
  }, [route, t]);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader account={route.page !== "login"} />
      <div className="flex-1">
        <Page route={route} />
      </div>
      <SiteFooter />
    </div>
  );
}
