import React from "react";
import ReactDOM from "react-dom/client";
import { App } from "./App";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { I18nProvider } from "./i18n";
import { SyncProvider } from "./lib/sync";
import { applyTheme, type Theme } from "./lib/theme";
import { readJSON } from "./lib/storage";
import "./styles.css";

// Apply the saved theme before the first paint to avoid a light flash.
try {
  applyTheme(readJSON<Theme>("theme", "system"));
} catch {
  applyTheme("system");
}

// Register the offline service worker on the web build only. Inside the
// Android WebView assets are loaded from file://, where SW is unavailable.
if ("serviceWorker" in navigator && window.location.protocol.startsWith("http")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {
      /* offline caching is a progressive enhancement */
    });
  });
}

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <I18nProvider>
      <ErrorBoundary>
        <SyncProvider>
          <App />
        </SyncProvider>
      </ErrorBoundary>
    </I18nProvider>
  </React.StrictMode>,
);
