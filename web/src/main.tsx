import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import { followAppearance } from "./appearance.ts";
import { currentLanguage } from "./i18n/language.ts";
import { redirectFor, routeFor } from "./routes.ts";
import "./index.css";

// The browser picks glyphs, and a screen reader its voice, by the page's
// language.
document.documentElement.lang = currentLanguage();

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
