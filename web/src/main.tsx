import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import { followAppearance } from "./appearance.ts";
import { followLanguage } from "./i18n/language.ts";
import { movedTo, redirectFor, routeFor } from "./routes.ts";
import { recordVisit } from "./visits.ts";
import "./index.css";

/** Shows the page that the path names. */
function start(): void {
  followLanguage();
  followAppearance();

  // Put the page's own path in the address bar before anything reads the URL.
  // Free play reads its puzzle from the query string, so that stays.
  const redirect = redirectFor(window.location.pathname);
  if (redirect !== null) {
    const { search, hash } = window.location;
    window.history.replaceState(null, "", redirect + search + hash);
  }

  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App route={routeFor(window.location.pathname)} />
    </StrictMode>,
  );

  recordVisit();
}

const moved = movedTo(window.location);
if (moved === null) start();
else window.location.replace(moved);
