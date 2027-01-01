import { Fragment, useEffect } from "react";
import AccountStatus from "./AccountStatus";
import { SOURCE_URL } from "./contact";
import { SealMark, SiteLogo } from "./Logo";
import { tierName } from "./daily";
import type { Dictionary } from "./i18n/en";
import { useText } from "./i18n/language";
import LanguageSwitch from "./LanguageSwitch";
import { GENRES, type Route } from "./routes";
import Admin from "./pages/Admin";
import Archive from "./pages/Archive";
import Day from "./pages/Day";
import GuchopaDaily from "./pages/GuchopaDaily";
import GuchopaFreePlay from "./pages/GuchopaFreePlay";
import GuchopaReplay from "./pages/GuchopaReplay";
import Home from "./pages/Home";
import Login from "./pages/Login";
import MyRecords from "./pages/MyRecords";
import NotFound from "./pages/NotFound";
import PlayerRecords from "./pages/PlayerRecords";
import Policy from "./pages/Policy";
import Settings from "./pages/Settings";
import SkyscrapersDaily from "./pages/SkyscrapersDaily";
import SkyscrapersFreePlay from "./pages/SkyscrapersFreePlay";
import SkyscrapersReplay from "./pages/SkyscrapersReplay";
import ZebraLoopDaily from "./pages/ZebraLoopDaily";
import ZebraLoopFreePlay from "./pages/ZebraLoopFreePlay";
import ZebraLoopReplay from "./pages/ZebraLoopReplay";
import { pageTitle, TAGLINE } from "./title";

/** A player's page and the owner's set their titles themselves. */
type TitledRoute = Exclude<Route, { page: "player" | "admin" }>;

/** What the title calls the page. The top page is the site itself. */
function pageName(route: TitledRoute, t: Dictionary): string | null {
  switch (route.page) {
    case "home":
      return null;
    case "day": {
      const genre = t.genres[route.genre];
      return route.date === null
        ? t.titles.today(genre)
        : t.titles.day(genre, route.date);
    }
    case "daily":
    case "replay": {
      const puzzle = t.titles.daily(
        t.genres[route.genre],
        route.date,
        tierName(route.tier, t),
      );
      return route.page === "daily" ? puzzle : t.titles.replay(puzzle);
    }
    case "archive":
      return t.titles.archive(t.genres[route.genre]);
    case "free-play":
      return t.titles.freePlay(t.genres[route.genre]);
    case "free-puzzle":
      return t.titles.freePuzzle(t.genres[route.genre]);
    case "login":
      return t.common.logIn;
    case "me":
      return t.records.heading;
    case "settings":
      return t.common.settings;
    case "privacy":
    case "terms":
      return t.policies[route.page].heading;
    case "not-found":
      return t.notFound.heading;
  }
}

/**
 * The site's mark and name, linking to the top page, above every page, with
 * the visitor's account and the page's language on the right. The login page
 * leaves the account out.
 */
function SiteHeader({ account }: { account: boolean }) {
  return (
    <header className="border-b border-gray-200 dark:border-slate-800">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-5 sm:gap-4">
        <SiteLogo />
        {/* The account comes in a moment later, so it is on the inside: the
            language stays where it is. */}
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          {account && <AccountStatus />}
          <LanguageSwitch />
        </div>
      </div>
    </header>
  );
}

/**
 * Links that every page ends with. A phone shows only those that neither the
 * header nor the top page has.
 */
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
            · <span lang="en">{TAGLINE}</span>
          </span>
        </p>
        <nav className="flex flex-wrap gap-x-4 gap-y-1 sm:gap-x-5">
          <div className="contents max-sm:hidden">
            {GENRES.map((genre) => (
              <Fragment key={genre}>
                <a href={`/${genre}`} className={link}>
                  {t.genres[genre]}
                </a>
                <a href={`/${genre}/free`} className={link}>
                  {t.titles.freePlay(t.genres[genre])}
                </a>
              </Fragment>
            ))}
            <a href="/me" className={link}>
              {t.common.records}
            </a>
          </div>
          <a href="/privacy" className={link}>
            {t.policies.privacy.heading}
          </a>
          <a href="/terms" className={link}>
            {t.policies.terms.heading}
          </a>
          <a href={SOURCE_URL} className={link}>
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
    case "day":
      return <Day genre={route.genre} date={route.date} />;
    case "daily": {
      const { genre, date, tier } = route;
      if (genre === "zebra-loop") {
        return <ZebraLoopDaily date={date} tier={tier} />;
      }
      return genre === "skyscrapers" ? (
        <SkyscrapersDaily date={date} tier={tier} />
      ) : (
        <GuchopaDaily genre={genre} date={date} tier={tier} />
      );
    }
    case "replay": {
      const { genre, date, tier, id } = route;
      if (genre === "zebra-loop") {
        return <ZebraLoopReplay date={date} tier={tier} id={id} />;
      }
      return genre === "skyscrapers" ? (
        <SkyscrapersReplay date={date} tier={tier} id={id} />
      ) : (
        <GuchopaReplay genre={genre} date={date} tier={tier} id={id} />
      );
    }
    case "archive":
      return <Archive genre={route.genre} />;
    case "free-play":
    case "free-puzzle": {
      const { genre } = route;
      const puzzle = route.page === "free-puzzle" ? route.id : null;
      if (genre === "zebra-loop") return <ZebraLoopFreePlay puzzle={puzzle} />;
      return genre === "skyscrapers" ? (
        <SkyscrapersFreePlay puzzle={puzzle} />
      ) : (
        <GuchopaFreePlay genre={genre} puzzle={puzzle} />
      );
    }
    case "login":
      return <Login />;
    case "me":
      return <MyRecords />;
    case "player":
      return <PlayerRecords id={route.id} />;
    case "settings":
      return <Settings />;
    case "privacy":
    case "terms":
      return <Policy name={route.page} />;
    case "admin":
      return <Admin />;
    case "not-found":
      return <NotFound />;
  }
}

export default function App({ route }: { route: Route }) {
  const t = useText();
  useEffect(() => {
    if (route.page !== "player" && route.page !== "admin") {
      document.title = pageTitle(pageName(route, t));
    }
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
