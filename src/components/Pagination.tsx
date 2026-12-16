import { useI18n } from "../i18n";

interface Props {
  page: number;
  pageSize: number;
  total: number;
  onChange: (page: number) => void;
}

function pageList(current: number, count: number): (number | "gap")[] {
  if (count <= 7) return Array.from({ length: count }, (_, index) => index + 1);
  const wanted = new Set(
    [1, count, current - 1, current, current + 1].filter((p) => p >= 1 && p <= count),
  );
  const sorted = [...wanted].sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  let previous = 0;
  for (const value of sorted) {
    if (previous && value - previous > 1) out.push("gap");
    out.push(value);
    previous = value;
  }
  return out;
}

export function Pagination({ page, pageSize, total, onChange }: Props) {
  const { t } = useI18n();
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  if (total === 0) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);

  return (
    <div className="pagination">
      <span className="pagination-range muted">{t("common.pageRange", { from, to, total })}</span>
      {pageCount > 1 && (
        <nav className="pagination-nav" aria-label={t("common.pagination")}>
          <button
            className="btn btn-small btn-ghost"
            onClick={() => onChange(page - 1)}
            disabled={page <= 1}
            aria-label={t("common.previous")}
          >
            {t("common.previous")}
          </button>
          <div className="pagination-pages">
            {pageList(page, pageCount).map((value, index) =>
              value === "gap" ? (
                <span key={`gap-${index}`} className="pagination-gap" aria-hidden="true">
                  …
                </span>
              ) : (
                <button
                  key={value}
                  className={`page-btn${value === page ? " active" : ""}`}
                  onClick={() => onChange(value)}
                  aria-current={value === page ? "page" : undefined}
                  aria-label={t("common.page", { n: value })}
                >
                  {value}
                </button>
              ),
            )}
          </div>
          <button
            className="btn btn-small btn-ghost"
            onClick={() => onChange(page + 1)}
            disabled={page >= pageCount}
            aria-label={t("common.next")}
          >
            {t("common.next")}
          </button>
        </nav>
      )}
    </div>
  );
}
