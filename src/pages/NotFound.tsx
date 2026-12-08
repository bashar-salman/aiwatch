import { useI18n } from "../i18n";
import { Link } from "../lib/router";
import { Icon } from "../components/Icon";

export function NotFound() {
  const { t } = useI18n();
  return (
    <div className="page">
      <div className="empty-state card not-found">
        <span className="not-found-code">404</span>
        <h1>{t("notFound.title")}</h1>
        <p>{t("notFound.desc")}</p>
        <div className="hero-ctas">
          <Link to="/" className="btn btn-primary">
            <Icon name="home" size={16} /> {t("notFound.home")}
          </Link>
          <Link to="/models" className="btn btn-ghost">
            {t("home.ctaModels")} <Icon name="arrowRight" size={15} />
          </Link>
        </div>
      </div>
    </div>
  );
}
