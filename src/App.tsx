import { lazy, Suspense } from "react";
import { Layout } from "./components/Layout";
import { useI18n } from "./i18n";
import { useRoute } from "./lib/router";
// The landing page is eager: it is the first paint, so deferring it only adds
// a layout shift when the route chunk arrives.
import { Home } from "./pages/Home";

const Models = lazy(() => import("./pages/Models").then((module) => ({ default: module.Models })));
const LocalModels = lazy(() =>
  import("./pages/LocalModels").then((module) => ({ default: module.LocalModels })),
);
const QuantizedModels = lazy(() =>
  import("./pages/QuantizedModels").then((module) => ({ default: module.QuantizedModels })),
);
const Cyber = lazy(() => import("./pages/Cyber").then((module) => ({ default: module.Cyber })));
const Agents = lazy(() => import("./pages/Agents").then((module) => ({ default: module.Agents })));
const Tools = lazy(() => import("./pages/Tools").then((module) => ({ default: module.Tools })));
const Projects = lazy(() =>
  import("./pages/Projects").then((module) => ({ default: module.Projects })),
);
const News = lazy(() => import("./pages/News").then((module) => ({ default: module.News })));
const ModelDetail = lazy(() =>
  import("./pages/ModelDetail").then((module) => ({ default: module.ModelDetail })),
);
const Fit = lazy(() => import("./pages/Fit").then((module) => ({ default: module.Fit })));
const Hardware = lazy(() =>
  import("./pages/Hardware").then((module) => ({ default: module.Hardware })),
);
const Compare = lazy(() =>
  import("./pages/Compare").then((module) => ({ default: module.Compare })),
);
const Watchlist = lazy(() =>
  import("./pages/Watchlist").then((module) => ({ default: module.Watchlist })),
);
const Sources = lazy(() =>
  import("./pages/Sources").then((module) => ({ default: module.Sources })),
);
const Alerts = lazy(() => import("./pages/Alerts").then((module) => ({ default: module.Alerts })));
const About = lazy(() => import("./pages/About").then((module) => ({ default: module.About })));
const Settings = lazy(() =>
  import("./pages/Settings").then((module) => ({ default: module.Settings })),
);
const NotFound = lazy(() =>
  import("./pages/NotFound").then((module) => ({ default: module.NotFound })),
);

function renderRoute(path: string) {
  if (path === "/" || path === "") return <Home />;
  if (path === "/models") return <Models />;
  if (path === "/models/local") return <LocalModels />;
  if (path === "/models/quantized") return <QuantizedModels />;
  if (path === "/models/cyber") return <Cyber />;
  if (path === "/agents") return <Agents />;
  if (path === "/tools") return <Tools />;
  if (path === "/projects") return <Projects />;
  if (path === "/news") return <News />;
  if (path.startsWith("/models/")) {
    return <ModelDetail slug={decodeURIComponent(path.slice("/models/".length))} />;
  }
  if (path === "/fit") return <Fit />;
  if (path === "/hardware") return <Hardware />;
  if (path === "/compare") return <Compare />;
  if (path === "/watchlist") return <Watchlist />;
  if (path === "/sources") return <Sources />;
  if (path === "/alerts") return <Alerts />;
  if (path === "/about") return <About />;
  if (path === "/settings") return <Settings />;
  return <NotFound />;
}

function RouteFallback() {
  const { t } = useI18n();
  return (
    <div className="page route-skeleton" role="status" aria-live="polite">
      <span className="sr-only">{t("common.loading")}</span>
      <div className="skeleton skeleton-eyebrow" />
      <div className="skeleton skeleton-title" />
      <div className="skeleton skeleton-line" />
      <div className="skeleton-list">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="skeleton skeleton-block" />
        ))}
      </div>
    </div>
  );
}

export function App() {
  const route = useRoute();
  return (
    <Layout>
      <Suspense fallback={<RouteFallback />}>{renderRoute(route.path)}</Suspense>
    </Layout>
  );
}
