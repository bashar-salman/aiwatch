import { lazy, Suspense, useEffect, useState } from "react";
import { useI18n } from "../i18n";
import { Link, useRoute, navigate } from "../lib/router";
import { useStoredState } from "../lib/storage";
import { useTheme } from "../lib/theme";
import { useSync } from "../lib/sync";
import { Icon, type IconName } from "./Icon";
import { ConnectionStatus } from "./ConnectionStatus";
import { NewsTicker } from "./NewsTicker";
import { CompareTray } from "./CompareTray";
import { ShortcutsDialog } from "./ShortcutsDialog";

// The command palette pulls searchable directories with it; load it on first open.
const SearchModal = lazy(() =>
  import("./SearchModal").then((module) => ({ default: module.SearchModal })),
);

interface NavItem {
  to: string;
  key: Parameters<ReturnType<typeof useI18n>["t"]>[0];
  icon: IconName;
  exact?: boolean;
}

interface NavGroup {
  key: Parameters<ReturnType<typeof useI18n>["t"]>[0];
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    key: "nav.group.explore",
    items: [
      { to: "/", key: "nav.home", icon: "home", exact: true },
      { to: "/models", key: "nav.models", icon: "models", exact: true },
      { to: "/models/cyber", key: "nav.cyber", icon: "shield" },
      { to: "/agents", key: "nav.agents", icon: "sparkles" },
      { to: "/tools", key: "nav.tools", icon: "sliders" },
      { to: "/projects", key: "nav.projects", icon: "layers" },
      { to: "/news", key: "nav.news", icon: "book" },
    ],
  },
  {
    key: "nav.group.signals",
    items: [
      { to: "/alerts", key: "nav.alerts", icon: "bell" },
      { to: "/watchlist", key: "nav.watchlist", icon: "star" },
      { to: "/compare", key: "nav.compare", icon: "compare" },
      { to: "/sources", key: "nav.sources", icon: "globe" },
    ],
  },
  {
    key: "nav.group.workspace",
    items: [
      { to: "/fit", key: "nav.fit", icon: "zap" },
      { to: "/hardware", key: "nav.hardware", icon: "cpu" },
      { to: "/settings", key: "nav.settings", icon: "settings" },
      { to: "/about", key: "nav.about", icon: "info" },
    ],
  },
];

export function Header() {
  const { t, locale, toggleLocale } = useI18n();
  const { resolved, setTheme } = useTheme();
  const route = useRoute();
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [watchlist] = useStoredState<string[]>("watchlist", []);
  const { unreadCount, syncing, sync, notice, dismissNotice } = useSync();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [route.full]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(dismissNotice, 9000);
    return () => window.clearTimeout(timer);
  }, [notice, dismissNotice]);

  const isActive = (item: NavItem) => {
    const to = item.to;
    if (to === "/") return route.path === "/";
    if (to === "/models")
      return route.path === "/models" || /^\/models\/(?!cyber)[^/]+$/.test(route.path);
    if (item.exact) return route.path === to;
    return route.path === to || route.path.startsWith(to + "/");
  };

  const badgeFor = (to: string) => {
    if (to === "/alerts" && unreadCount > 0) return unreadCount > 99 ? "99+" : unreadCount;
    if (to === "/watchlist" && watchlist.length > 0) return watchlist.length;
    return null;
  };

  return (
    <>
      <a className="skip-link" href="#main">
        {locale === "ar" ? "انتقل إلى المحتوى" : "Skip to content"}
      </a>
      <header className="site-header">
        <div className="header-inner">
          <Link to="/" className="brand">
            <span className="brand-mark">
              <Icon name="logo" size={26} />
            </span>
            <span className="brand-text">
              <span className="brand-name">AIWatch</span>
              <span className="brand-sub">{t("app.tagline")}</span>
            </span>
          </Link>

          <Link to="/about" className="founder-pill" title={t("about.founderRole")}>
            <span className="founder-avatar">BS</span>
            <span className="founder-pill-text">
              <strong>{t("about.founder")}</strong>
              <small>{t("about.founderRole")}</small>
            </span>
          </Link>

          <button
            className="search-trigger header-search"
            onClick={() => setSearchOpen(true)}
            aria-label={`${t("search.placeholder")} ${t("search.shortcut")}`}
            title={t("common.search")}
          >
            <Icon name="search" size={18} />
            <span className="header-search-text">{t("search.placeholder")}</span>
            <kbd className="search-kbd" aria-hidden="true">
              {t("search.shortcut")}
            </kbd>
          </button>

          <div className="header-actions">
            <ConnectionStatus />

            <Link
              to="/alerts"
              className={`icon-btn alert-btn${isActive({ to: "/alerts", key: "nav.alerts", icon: "bell" }) ? " active" : ""}`}
              aria-label={
                unreadCount > 0
                  ? `${t("nav.alerts")}, ${unreadCount > 99 ? "99+" : unreadCount}`
                  : t("nav.alerts")
              }
              title={unreadCount > 0 ? `${t("nav.alerts")}, ${unreadCount}` : t("nav.alerts")}
            >
              <Icon name="bell" size={19} />
              {unreadCount > 0 && (
                <span className="alert-count">{unreadCount > 99 ? "99+" : unreadCount}</span>
              )}
            </Link>

            <Link
              to="/watchlist"
              className={`icon-btn watch-btn${isActive({ to: "/watchlist", key: "nav.watchlist", icon: "star" }) ? " active" : ""}`}
              aria-label={
                watchlist.length > 0
                  ? `${t("nav.watchlist")}, ${watchlist.length}`
                  : t("nav.watchlist")
              }
              title={t("nav.watchlist")}
            >
              <Icon name="star" size={19} />
              {watchlist.length > 0 && <span className="watch-count">{watchlist.length}</span>}
            </Link>

            <button
              className="lang-btn"
              onClick={toggleLocale}
              aria-label={`${t("common.language")}: ${locale === "en" ? "العربية" : "English"}`}
              title={t("common.language")}
            >
              <Icon name="globe" size={16} />
              <span>{locale === "en" ? "العربية" : "English"}</span>
            </button>

            <button
              className="icon-btn theme-btn"
              onClick={() => setTheme(resolved === "dark" ? "light" : "dark")}
              aria-label={t("common.theme")}
              title={t("common.theme")}
            >
              <Icon name={resolved === "dark" ? "sun" : "moon"} size={19} />
            </button>

            <button
              className="icon-btn menu-btn"
              onClick={() => setMenuOpen(true)}
              aria-label={t("nav.menu")}
              aria-expanded={menuOpen}
            >
              <Icon name="menu" size={22} />
            </button>
          </div>
        </div>
      </header>

      {notice && (
        <div
          className={`app-toast${notice.kind === "error" ? " app-toast-error" : ""}`}
          role="status"
          aria-live="polite"
        >
          <Icon
            name={
              notice.kind === "new" ? "bell" : notice.kind === "error" ? "alert" : "checkCircle"
            }
            size={16}
          />
          <span>
            {notice.kind === "new"
              ? t("notify.toast", { n: notice.count })
              : notice.kind === "error"
                ? t("notify.syncFailed")
                : t("notify.upToDate")}
          </span>
          {notice.kind === "new" && (
            <Link to="/alerts" className="text-link" onClick={dismissNotice}>
              {t("notify.view")}
            </Link>
          )}
          <button className="icon-btn small" onClick={dismissNotice} aria-label={t("common.close")}>
            <Icon name="close" size={14} />
          </button>
        </div>
      )}

      {menuOpen && (
        <div className="drawer-overlay" role="dialog" aria-modal="true" aria-label={t("nav.menu")}>
          <button
            className="drawer-backdrop"
            aria-label={t("common.close")}
            onClick={() => setMenuOpen(false)}
          />
          <aside className="drawer">
            <div className="drawer-head">
              <span className="brand-name">AIWatch</span>
              <button
                className="icon-btn"
                onClick={() => setMenuOpen(false)}
                aria-label={t("nav.close")}
              >
                <Icon name="close" size={20} />
              </button>
            </div>
            <div className="drawer-user">
              <span className="founder-avatar">BS</span>
              <span>
                <strong>{t("about.founder")}</strong>
                <small>{t("about.founderRole")}</small>
              </span>
            </div>
            <nav className="drawer-nav" aria-label={t("nav.menu")}>
              {NAV_GROUPS.map((group) => (
                <div key={group.key} className="drawer-group">
                  <p className="side-group-label">{t(group.key)}</p>
                  {group.items.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      className={`drawer-link${isActive(item) ? " active" : ""}`}
                      onClick={() => setMenuOpen(false)}
                    >
                      <Icon name={item.icon} size={18} />
                      {t(item.key)}
                      {badgeFor(item.to) !== null && (
                        <span className="drawer-count">{badgeFor(item.to)}</span>
                      )}
                    </Link>
                  ))}
                </div>
              ))}
            </nav>
            <div className="drawer-foot">
              <button
                className="btn btn-primary btn-block"
                onClick={() => void sync()}
                disabled={syncing}
              >
                <Icon name="refresh" size={16} className={syncing ? "spin" : undefined} />
                {syncing ? t("sync.syncing") : t("sync.now")}
              </button>
              <button className="btn btn-ghost btn-block" onClick={toggleLocale}>
                <Icon name="globe" size={16} />
                {locale === "en" ? "العربية" : "English"}
              </button>
              <button
                className="btn btn-ghost btn-block"
                onClick={() => setTheme(resolved === "dark" ? "light" : "dark")}
              >
                <Icon name={resolved === "dark" ? "sun" : "moon"} size={16} />
                {resolved === "dark" ? t("common.light") : t("common.dark")}
              </button>
            </div>
          </aside>
        </div>
      )}

      {searchOpen && (
        <Suspense fallback={null}>
          <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
        </Suspense>
      )}
    </>
  );
}

function Sidebar() {
  const { t } = useI18n();
  const route = useRoute();
  const { unreadCount, syncing, sync } = useSync();
  const [watchlist] = useStoredState<string[]>("watchlist", []);

  const isActive = (item: NavItem) => {
    const to = item.to;
    if (to === "/") return route.path === "/";
    if (to === "/models")
      return route.path === "/models" || /^\/models\/(?!cyber)[^/]+$/.test(route.path);
    if (item.exact) return route.path === to;
    return route.path === to || route.path.startsWith(to + "/");
  };

  const badgeFor = (to: string) => {
    if (to === "/alerts" && unreadCount > 0) return unreadCount > 99 ? "99+" : unreadCount;
    if (to === "/watchlist" && watchlist.length > 0) return watchlist.length;
    return null;
  };

  return (
    <aside className="side-nav" aria-label={t("nav.sidebar")}>
      <nav className="side-scroll" aria-label={t("nav.menu")} tabIndex={0}>
        {NAV_GROUPS.map((group) => (
          <div key={group.key} className="side-group">
            <p className="side-group-label">{t(group.key)}</p>
            {group.items.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`side-link${isActive(item) ? " active" : ""}`}
                aria-current={isActive(item) ? "page" : undefined}
              >
                <Icon name={item.icon} size={17} />
                <span>{t(item.key)}</span>
                {badgeFor(item.to) !== null && (
                  <span className="side-count">{badgeFor(item.to)}</span>
                )}
              </Link>
            ))}
          </div>
        ))}
      </nav>

      <div className="side-foot">
        <div className="side-status">
          <ConnectionStatus />
          <button
            className="side-refresh"
            onClick={() => void sync()}
            disabled={syncing}
            title={syncing ? t("sync.syncing") : t("sync.now")}
          >
            <Icon name="refresh" size={14} className={syncing ? "spin" : undefined} />
            {syncing ? t("sync.syncing") : t("sync.now")}
          </button>
        </div>
        <Link to="/about" className="side-founder">
          <span className="founder-avatar">BS</span>
          <span>
            <strong>{t("about.founder")}</strong>
            <small>{t("about.founderRole")}</small>
          </span>
        </Link>
      </div>
    </aside>
  );
}

export function Footer() {
  const { t, locale } = useI18n();
  const year = new Date().getFullYear();
  const docsBase = `${import.meta.env.BASE_URL}docs/`;

  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <Link to="/" className="brand">
            <span className="brand-mark">
              <Icon name="logo" size={24} />
            </span>
            <span className="brand-name">AIWatch</span>
          </Link>
          <p>{t("footer.tagline")}</p>
          <div className="founder-chip">
            <span className="founder-avatar">BS</span>
            <span>
              <strong>{t("about.founder")}</strong>
              <span>{t("about.founderRole")}</span>
              <a href="mailto:bashar.a.salman@outlook.com">bashar.a.salman@outlook.com</a>
            </span>
          </div>
        </div>

        <div className="footer-col">
          <h2>{t("footer.product")}</h2>
          <Link to="/models">{t("nav.models")}</Link>
          <Link to="/models/local">{t("modelsTab.local")}</Link>
          <Link to="/models/quantized">{t("modelsTab.quantized")}</Link>
          <Link to="/models/cyber">{t("nav.cyber")}</Link>
          <Link to="/agents">{t("nav.agents")}</Link>
          <Link to="/tools">{t("nav.tools")}</Link>
          <Link to="/projects">{t("nav.projects")}</Link>
          <Link to="/news">{t("nav.news")}</Link>
          <Link to="/fit">{t("nav.fit")}</Link>
          <Link to="/hardware">{t("nav.hardware")}</Link>
          <Link to="/compare">{t("nav.compare")}</Link>
          <Link to="/watchlist">{t("nav.watchlist")}</Link>
          <Link to="/alerts">{t("nav.alerts")}</Link>
        </div>

        <div className="footer-col">
          <h2>{t("footer.resources")}</h2>
          <Link to="/sources">{t("footer.sources")}</Link>
          <Link to="/about">{t("footer.methodology")}</Link>
          <a href={`${docsBase}AIWatch-User-Guide-EN.pdf`} target="_blank" rel="noreferrer">
            {t("about.guideEn")}
          </a>
          <a href={`${docsBase}AIWatch-User-Guide-AR.pdf`} target="_blank" rel="noreferrer">
            {t("about.guideAr")}
          </a>
          <Link to="/settings">{t("nav.settings")}</Link>
        </div>

        <div className="footer-col">
          <h2>{t("footer.legal")}</h2>
          <a href="https://opensource.org/license/mit" target="_blank" rel="noreferrer">
            MIT License
          </a>
          <Link to="/about">{t("footer.privacy")}</Link>
          <a href="mailto:bashar.a.salman@outlook.com">{t("footer.contact")}</a>
          <a href="https://github.com/bashar-salman" target="_blank" rel="noreferrer">
            GitHub
          </a>
        </div>
      </div>

      <div className="footer-bottom">
        <span>
          © {year} AIWatch · {t("footer.madeBy")}
        </span>
        <span>{t("footer.rights")}</span>
        <button className="footer-lang" onClick={() => navigate("/settings")}>
          {locale === "ar" ? "العربية" : "English"} · v{__APP_VERSION__}
        </button>
        <button
          className="footer-lang shortcuts-trigger"
          onClick={() => window.dispatchEvent(new CustomEvent("aiwatch:shortcuts"))}
          title={t("shortcuts.trigger")}
        >
          <kbd>?</kbd> {t("shortcuts.title")}
        </button>
      </div>
    </footer>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  const { toggleLocale } = useI18n();
  const { resolved, setTheme } = useTheme();
  const { sync } = useSync();
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === "Escape" && shortcutsOpen) {
        setShortcutsOpen(false);
        return;
      }
      if (e.key === "?") {
        e.preventDefault();
        setShortcutsOpen((value) => !value);
        return;
      }
      if (shortcutsOpen) return;
      if (document.querySelector(".search-overlay, .drawer-overlay")) return;
      const key = e.key.toLowerCase();
      if (key === "t") setTheme(resolved === "dark" ? "light" : "dark");
      else if (key === "l") toggleLocale();
      else if (key === "s") void sync();
    };
    const onOpen = () => setShortcutsOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("aiwatch:shortcuts", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("aiwatch:shortcuts", onOpen);
    };
  }, [shortcutsOpen, resolved, setTheme, toggleLocale, sync]);

  return (
    <div className="app-shell">
      <Header />
      <NewsTicker />
      <div className="shell-body">
        <Sidebar />
        <main id="main" className="site-main">
          {children}
        </main>
      </div>
      <Footer />
      <CompareTray />
      <ShortcutsDialog open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
    </div>
  );
}
