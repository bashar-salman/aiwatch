import { useEffect, useMemo, useState } from "react";
import { models, modelBySlug } from "../data/models";
import { useI18n } from "../i18n";
import { Link, absoluteUrl, setQueryParams, useRoute } from "../lib/router";
import { fmtNum } from "../lib/format";
import { useStoredState } from "../lib/storage";
import { Icon } from "../components/Icon";
import { Badge, EmptyState, PageHeader } from "../components/ui";

type Row = {
  key: string;
  label: string;
  value: (m: (typeof models)[number]) => number | null;
  format: (v: number, m: (typeof models)[number]) => string;
  best?: "max" | "min" | null;
};

export function Compare() {
  const { t, locale } = useI18n();
  const route = useRoute();
  const [compareList, setCompareList] = useStoredState<string[]>("compareSlugs", []);
  const queryIds = (route.query.get("ids") || "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => !!modelBySlug(s))
    .slice(0, 4);
  const initial = queryIds.length
    ? queryIds
    : compareList.filter((slug) => !!modelBySlug(slug)).slice(0, 4);
  const [selected, setSelected] = useState<string[]>(initial);
  const [picker, setPicker] = useState("");
  const [shareMsg, setShareMsg] = useState("");
  const [diffOnly, setDiffOnly] = useState(false);

  useEffect(() => {
    const ids = selected.slice(0, 4);
    setCompareList(ids);
    setQueryParams({ ids: ids.length ? ids.join(",") : null });
  }, [selected, setCompareList]);

  useEffect(() => {
    const ids = (route.query.get("ids") || "")
      .split(",")
      .map((s) => s.trim())
      .filter((s) => !!modelBySlug(s))
      .slice(0, 4);
    if (ids.join(",") !== selected.join(",") && ids.length > 0) setSelected(ids);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.query.toString()]);

  const chosen = useMemo(
    () => selected.map((slug) => modelBySlug(slug)).filter(Boolean) as typeof models,
    [selected],
  );

  const average = (m: (typeof models)[number]) => {
    const values = Object.values(m.benchmarks).filter((v): v is number => typeof v === "number");
    if (values.length === 0) return null;
    return values.reduce((a, b) => a + b, 0) / values.length;
  };

  const rows: Row[] = [
    {
      key: "params",
      label: t("compare.params"),
      value: (m) => (m.paramsTotalB > 0 ? m.paramsTotalB : null),
      format: (v, m) => (m.architecture === "moe" ? `${v}B (${m.paramsActiveB}B)` : `${v}B`),
    },
    {
      key: "context",
      label: t("compare.context"),
      value: (m) => m.contextWindow,
      format: (v) => `${fmtNum(v / 1024, locale)}K`,
      best: "max",
    },
    {
      key: "license",
      label: t("compare.license"),
      value: () => null,
      format: (_v, m) => m.license,
    },
    {
      key: "quality",
      label: t("compare.quality"),
      value: average,
      format: (v) => fmtNum(v, locale, 1),
      best: "max",
    },
    {
      key: "coding",
      label: t("compare.coding"),
      value: (m) => m.benchmarks.coding ?? null,
      format: (v) => fmtNum(v, locale),
      best: "max",
    },
    {
      key: "reasoning",
      label: t("compare.reasoning"),
      value: (m) => m.benchmarks.reasoning ?? null,
      format: (v) => fmtNum(v, locale),
      best: "max",
    },
    {
      key: "knowledge",
      label: t("compare.knowledge"),
      value: (m) => m.benchmarks.knowledge ?? null,
      format: (v) => fmtNum(v, locale),
      best: "max",
    },
    {
      key: "multilingual",
      label: t("compare.multilingual"),
      value: (m) => m.benchmarks.multilingual ?? null,
      format: (v) => fmtNum(v, locale),
      best: "max",
    },
    {
      key: "agents",
      label: t("compare.agents"),
      value: (m) => m.benchmarks.agents ?? null,
      format: (v) => fmtNum(v, locale),
      best: "max",
    },
    {
      key: "vision",
      label: t("compare.vision"),
      value: (m) => m.benchmarks.vision ?? null,
      format: (v) => fmtNum(v, locale),
      best: "max",
    },
    {
      key: "price",
      label: t("compare.price"),
      value: (m) => (m.price ? m.price.output : null),
      format: (v, m) => (m.price ? `$${m.price.input}/$${v}` : "—"),
      best: "min",
    },
    {
      key: "fit",
      label: t("compare.fit"),
      value: () => null,
      format: (_v, m) => (m.openness === "open_weights" ? t("models.local") : t("models.apiOnly")),
    },
  ];

  const formatted = (row: Row, model: (typeof models)[number]) => {
    const value = row.value(model);
    return value === null ? "—" : row.format(value, model);
  };

  const leaderCounts = new Map<string, number>(chosen.map((model) => [model.id, 0]));
  for (const row of rows) {
    const values = chosen.map((model) => row.value(model));
    const numeric = values.filter((value): value is number => typeof value === "number");
    if (numeric.length <= 1 || !row.best) continue;
    const bestValue = row.best === "max" ? Math.max(...numeric) : Math.min(...numeric);
    chosen.forEach((model, index) => {
      if (values[index] === bestValue) {
        leaderCounts.set(model.id, (leaderCounts.get(model.id) ?? 0) + 1);
      }
    });
  }

  const visibleRows = diffOnly
    ? rows.filter((row) => new Set(chosen.map((model) => formatted(row, model))).size > 1)
    : rows;

  const add = (slug: string) => {
    if (!slug || selected.includes(slug) || selected.length >= 4) return;
    setSelected([...selected, slug]);
    setPicker("");
  };

  const share = async () => {
    const url = absoluteUrl(`/compare?ids=${selected.join(",")}`);
    try {
      await navigator.clipboard.writeText(url);
      setShareMsg(t("common.copied"));
    } catch {
      setShareMsg(t("fit.shareFailed"));
    }
    window.setTimeout(() => setShareMsg(""), 2000);
  };

  const exportCsv = () => {
    const header = ["metric", ...chosen.map((m) => m.name)];
    const lines = [
      header,
      ...rows.map((row) => [row.label, ...chosen.map((m) => row.format(row.value(m) ?? 0, m))]),
    ];
    const csv = lines
      .map((line) => line.map((cell) => `"${String(cell).split('"').join('""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "aiwatch-compare.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="page">
      <PageHeader
        eyebrow={t("nav.compare")}
        title={t("compare.title")}
        subtitle={t("compare.subtitle")}
        actions={
          <div className="header-btn-row">
            <button
              className="btn btn-small btn-ghost"
              onClick={exportCsv}
              disabled={chosen.length === 0}
            >
              <Icon name="download" size={14} /> {t("compare.exportCsv")}
            </button>
            <button
              className="btn btn-small btn-ghost"
              onClick={share}
              disabled={chosen.length === 0}
            >
              <Icon name="share" size={14} /> {t("compare.share")}
            </button>
          </div>
        }
      />

      <h2 className="sr-only">{t("nav.compare")}</h2>

      {shareMsg && <div className="toast-inline">{shareMsg}</div>}

      <div className="compare-picker card">
        <label className="field grow">
          <span>{t("compare.pick")}</span>
          <select
            value={picker}
            onChange={(e) => {
              setPicker(e.target.value);
              add(e.target.value);
            }}
            disabled={selected.length >= 4}
          >
            <option value="">{t("compare.chooseModel")}</option>
            {models
              .filter((m) => !selected.includes(m.slug))
              .map((m) => (
                <option key={m.id} value={m.slug}>
                  {m.name} · {m.vendor}
                </option>
              ))}
          </select>
        </label>
        <div className="picked-chips">
          {chosen.map((m) => (
            <span key={m.id} className="picked-chip">
              {m.name}
              <button
                className="chip-remove"
                onClick={() => setSelected(selected.filter((s) => s !== m.slug))}
                aria-label={t("common.remove")}
              >
                <Icon name="close" size={12} />
              </button>
            </span>
          ))}
          {selected.length === 0 && <span className="muted">{t("compare.empty")}</span>}
        </div>
        {selected.length >= 4 && <span className="muted small">{t("compare.maxModels")}</span>}
        <button
          className="btn btn-small btn-ghost compare-diff-toggle"
          aria-pressed={diffOnly}
          onClick={() => setDiffOnly((value) => !value)}
          disabled={chosen.length < 2}
        >
          <Icon name="sliders" size={14} />
          {t("compare.onlyDifferences")}
        </button>
      </div>

      {chosen.length >= 2 ? (
        <div
          className="table-wrap card compare-table-wrap"
          tabIndex={0}
          role="region"
          aria-label={t("compare.title")}
        >
          <table className="data-table compare-table">
            <thead>
              <tr>
                <th scope="col">{t("compare.dimension")}</th>
                {chosen.map((m) => (
                  <th scope="col" key={m.id}>
                    <div className="compare-head">
                      <strong>{m.name}</strong>
                      <span>{m.vendor}</span>
                      <Badge tone={m.openness === "open_weights" ? "green" : "default"}>
                        {m.openness === "open_weights" ? t("models.local") : t("models.apiOnly")}
                      </Badge>
                      {chosen.length >= 2 && (leaderCounts.get(m.id) ?? 0) > 0 && (
                        <Badge tone="violet">
                          {t("compare.leader", { n: leaderCounts.get(m.id) ?? 0 })}
                        </Badge>
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visibleRows.length === 0 && (
                <tr>
                  <td colSpan={chosen.length + 1} className="compare-no-diff">
                    {t("compare.noDifferences")}
                  </td>
                </tr>
              )}
              {visibleRows.map((row) => {
                const values = chosen.map((m) => row.value(m));
                const numeric = values.filter((v): v is number => typeof v === "number");
                const bestValue =
                  row.best === "max"
                    ? Math.max(...numeric)
                    : row.best === "min"
                      ? Math.min(...numeric)
                      : null;
                return (
                  <tr key={row.key}>
                    <th scope="row">{row.label}</th>
                    {chosen.map((m, i) => {
                      const value = values[i];
                      const isBest =
                        bestValue !== null && value === bestValue && numeric.length > 1;
                      return (
                        <td key={m.id} className={isBest ? "best-cell" : ""}>
                          {value === null ? (
                            <span className="muted">{t("compare.noData")}</span>
                          ) : (
                            <span>{row.format(value, m)}</span>
                          )}
                          {isBest && <Badge tone="green">{t("compare.best")}</Badge>}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="compare-legend">
            <Icon name="info" size={13} />
            {t("compare.bestLegend")}
          </p>
        </div>
      ) : (
        <EmptyState
          icon="compare"
          title={t("compare.empty")}
          action={
            <Link to="/models" className="btn btn-primary btn-small">
              <Icon name="models" size={14} />
              {t("nav.models")}
            </Link>
          }
        >
          {t("compare.pickHint")}
        </EmptyState>
      )}

      <p className="disclaimer-line">
        <Icon name="info" size={14} />
        {t("compare.note")}
      </p>
    </div>
  );
}
