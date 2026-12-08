import { Layout } from "./components/Layout";
import { useRoute } from "./lib/router";
import { Home } from "./pages/Home";
import { Models } from "./pages/Models";
import { ModelDetail } from "./pages/ModelDetail";
import { Fit } from "./pages/Fit";
import { Hardware } from "./pages/Hardware";
import { Compare } from "./pages/Compare";
import { Watchlist } from "./pages/Watchlist";
import { Sources } from "./pages/Sources";
import { About } from "./pages/About";
import { Settings } from "./pages/Settings";
import { NotFound } from "./pages/NotFound";

function renderRoute(path: string) {
  if (path === "/" || path === "") return <Home />;
  if (path === "/models") return <Models />;
  if (path.startsWith("/models/")) return <ModelDetail slug={decodeURIComponent(path.slice("/models/".length))} />;
  if (path === "/fit") return <Fit />;
  if (path === "/hardware") return <Hardware />;
  if (path === "/compare") return <Compare />;
  if (path === "/watchlist") return <Watchlist />;
  if (path === "/sources") return <Sources />;
  if (path === "/about") return <About />;
  if (path === "/settings") return <Settings />;
  return <NotFound />;
}

export function App() {
  const route = useRoute();
  return <Layout>{renderRoute(route.path)}</Layout>;
}
