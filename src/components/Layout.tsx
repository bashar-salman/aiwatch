import { useEffect, useState } from "react";
import { useI18n } from "../i18n";
import { Link, useRoute, navigate } from "../lib/router";
import { useStoredState } from "../lib/storage";
import { useTheme } from "../lib/theme";
import { useSync } from "../lib/sync";
import { Icon, type IconName } from "./Icon";
import { SearchModal } from "./SearchModal";
import { ConnectionStatus } from "./ConnectionStatus";

interface NavItem {
  to: string;
  key: Parameters<ReturnType<typeof useI18n>["t"]>[0];
  icon: IconName;
}

const NAV: NavItem[] = [
  { to: "/", key: "nav.home", icon: "home" },
  { to: "/models", key: "nav.models", icon: "models" },
  { to: "/fit", key: "nav.fit", icon: "zap" },
  { to: "/hardware", key: "nav.hardware", icon: "cpu" },
  { to: "/compare", key: "nav.compare", icon: "compare" },
  { to: "/sources", key: "nav.sources", icon: "globe" },
  { to: "/alerts", key: "nav.alerts", icon: "bell" },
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

  const isActive = (to: string) =>
    to === "/" ? route.path === "/" : route.path === to || route.path.startsWith(to + "/");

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

          <nav className="desktop-nav" aria-label={t("nav.menu")}>
            {NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`nav-link${isActive(item.to) ? " active" : ""}`}
                aria-current={isActive(item.to) ? "page" : undefined}
              >
                {t(item.key)}
              </Link>
            ))}
          </nav>

          <div className="header-actions">
            <ConnectionStatus />

            <button
              className="icon-btn search-trigger"
              onClick={() => setSearchOpen(true)}
              aria-label={`${t("common.search")} (${t("search.shortcut")})`}
              title={t("common.search")}
            >
              <Icon name="search" size={19} />
              <kbd className="search-kbd" aria-hidden="true">
                {t("search.shortcut")}
              </kbd>
            </button>

            <button
              className="icon-btn sync-btn"
              onClick={() => void sync()}
              disabled={syncing}
              aria-label={t("sync.now")}
              title={syncing ? t("sync.syncing") : t("sync.now")}
            >
              <Icon name="refresh" size={18} className={syncing ? "spin" : undefined} />
            </button>

            <Link
              to="/alerts"
              className={`icon-btn alert-btn${isActive("/alerts") ? " active" : ""}`}
              aria-label={unreadCount > 0 ? `${t("nav.alerts")}, ${unreadCount}` : t("nav.alerts")}
              title={t("nav.alerts")}
            >
              <Icon name="bell" size={19} />
              {unreadCount > 0 && (
                <span className="alert-count">{unreadCount > 99 ? "99+" : unreadCount}</span>
              )}
            </Link>

            <Link
              to="/watchlist"
              className={`icon-btn watch-btn${isActive("/watchlist") ? " active" : ""}`}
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
              className="icon-btn"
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
        <div className="app-toast" role="status" aria-live="polite">
          <Icon name="bell" size={16} />
          <span>{t("notify.toast", { n: notice.count })}</span>
          <Link to="/alerts" className="text-link" onClick={dismissNotice}>
            {t("notify.view")}
          </Link>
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
            <nav className="drawer-nav" aria-label={t("nav.menu")}>
              {NAV.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`drawer-link${isActive(item.to) ? " active" : ""}`}
                  onClick={() => setMenuOpen(false)}
                >
                  <Icon name={item.icon} size={18} />
                  {t(item.key)}
                  {item.to === "/alerts" && unreadCount > 0 && (
                    <span className="drawer-count">{unreadCount > 99 ? "99+" : unreadCount}</span>
                  )}
                </Link>
              ))}
              <Link to="/watchlist" className="drawer-link" onClick={() => setMenuOpen(false)}>
                <Icon name="star" size={18} />
                {t("nav.watchlist")}
              </Link>
              <Link to="/about" className="drawer-link" onClick={() => setMenuOpen(false)}>
                <Icon name="info" size={18} />
                {t("nav.about")}
              </Link>
              <Link to="/settings" className="drawer-link" onClick={() => setMenuOpen(false)}>
                <Icon name="settings" size={18} />
                {t("nav.settings")}
              </Link>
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

      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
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
          <h3>{t("footer.product")}</h3>
          <Link to="/models">{t("nav.models")}</Link>
          <Link to="/models/local">{t("modelsTab.local")}</Link>
          <Link to="/models/quantized">{t("modelsTab.quantized")}</Link>
          <Link to="/models/cyber">{t("modelsTab.cyber")}</Link>
          <Link to="/fit">{t("nav.fit")}</Link>
          <Link to="/hardware">{t("nav.hardware")}</Link>
          <Link to="/compare">{t("nav.compare")}</Link>
          <Link to="/watchlist">{t("nav.watchlist")}</Link>
          <Link to="/alerts">{t("nav.alerts")}</Link>
        </div>

        <div className="footer-col">
          <h3>{t("footer.resources")}</h3>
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
          <h3>{t("footer.legal")}</h3>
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
          {locale === "ar" ? "العربية" : "English"} · v1.1.0
        </button>
      </div>
    </footer>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="app-shell">
      <Header />
      <main id="main" className="site-main">
        {children}
      </main>
      <Footer />
    </div>
  );
}
