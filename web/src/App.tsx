import { useEffect } from "react";
import AccountStatus from "./AccountStatus";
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
 * The site's name, linking to the top page, above every other page, with the
 * visitor's account on the right. The login page leaves the account out.
 */
function SiteHeader({ account }: { account: boolean }) {
  return (
    <header className="border-b border-gray-200 dark:border-slate-700">
      <div className="mx-auto flex h-12 max-w-3xl items-center justify-between gap-4 px-5">
        <a href="/" className="shrink-0 font-bold hover:underline">
          Rizume
        </a>
        {account && <AccountStatus />}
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

  // The top page has no header: it is the site's name. It still shows the
  // account, at the same place as other pages do.
  if (route.page === "home") {
    return (
      <>
        <div className="mx-auto flex h-12 max-w-3xl items-center justify-end px-5">
          <AccountStatus />
        </div>
        <Home />
      </>
    );
  }
  return (
    <>
      <SiteHeader account={route.page !== "login"} />
      <Page route={route} />
    </>
  );
}
