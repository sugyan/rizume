import { useEffect } from "react";
import AccountStatus from "./AccountStatus";
import { SealMark, SiteLogo } from "./Logo";
import { tierName } from "./daily";
import type { Route } from "./routes";
import Home from "./pages/Home";
import Login from "./pages/Login";
import MyRecords from "./pages/MyRecords";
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
    case "login":
      return "Log in – Rizume";
    case "me":
      return "Your records – Rizume";
    case "not-found":
      return "Page not found – Rizume";
  }
}

/**
 * The site's mark and name, linking to the top page, above every page, with
 * the visitor's account on the right. The login page leaves the account out.
 */
function SiteHeader({ account }: { account: boolean }) {
  return (
    <header className="border-b border-gray-200 dark:border-slate-800">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-5">
        <SiteLogo />
        {account && <AccountStatus />}
      </div>
    </header>
  );
}

/** Links that every page ends with. */
function SiteFooter() {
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
            · Daily puzzles, solved by pure logic.
          </span>
        </p>
        <nav className="flex flex-wrap gap-x-5 gap-y-1">
          <a href="/skyscrapers" className={link}>
            Skyscrapers
          </a>
          <a href="/skyscrapers/free" className={link}>
            Free play
          </a>
          <a href="/me" className={link}>
            Records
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
    case "skyscrapers-free-play":
      return <SkyscrapersFreePlay />;
    case "login":
      return <Login />;
    case "me":
      return <MyRecords />;
    case "not-found":
      return <NotFound />;
  }
}

export default function App({ route }: { route: Route }) {
  useEffect(() => {
    document.title = title(route);
  }, [route]);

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
