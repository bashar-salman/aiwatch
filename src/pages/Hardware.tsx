import { useMemo, useState } from "react";
import { devices, hardwarePresets } from "../data/hardware";
import { useI18n } from "../i18n";
import { navigate } from "../lib/router";
import { fmtNum } from "../lib/format";
import { Icon } from "../components/Icon";
import { Badge, PageHeader, SectionHeading } from "../components/ui";

export function Hardware() {
  const { t, locale } = useI18n();
  const [query, setQuery] = useState("");
  const [vendor, setVendor] = useState("all");
  const [kind, setKind] = useState("all");

  const vendors = useMemo(() => Array.from(new Set(devices.map((d) => d.vendor))), []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return devices.filter((d) => {
      if (q && !`${d.vendor} ${d.name}`.toLowerCase().includes(q)) return false;
      if (vendor !== "all" && d.vendor !== vendor) return false;
      if (kind !== "all" && d.kind !== kind) return false;
      return true;
    });
  }, [query, vendor, kind]);

  return (
    <div className="page">
      <PageHeader
        eyebrow={t("nav.hardware")}
        title={t("hardware.title")}
        subtitle={t("hardware.subtitle")}
        actions={<Badge tone="blue">{t("hardware.deviceCount", { n: devices.length })}</Badge>}
      />

      <section className="section">
        <SectionHeading title={t("hardware.presets")} subtitle={t("fit.presetHint")} />
        <div className="preset-grid">
          {hardwarePresets.map((preset) => (
            <button
              key={preset.id}
              className="preset-card card"
              onClick={() => navigate(`/fit?preset=${preset.id}`)}
            >
              <span className="preset-icon">
                <Icon
                  name={
                    preset.deviceType === "laptop"
                      ? "monitor"
                      : preset.deviceType === "server"
                        ? "server"
                        : preset.deviceType === "sbc"
                          ? "cpu"
                          : "monitor"
                  }
                  size={20}
                />
              </span>
              <span>
                <strong>{preset.label[locale]}</strong>
                <small>
                  {preset.cpu} · {preset.os}
                </small>
              </span>
              <Icon name="arrowRight" size={15} />
            </button>
          ))}
        </div>
      </section>

      <div className="filter-panel card">
        <div className="search-field">
          <Icon name="search" size={17} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("hardware.searchPlaceholder")}
            aria-label={t("common.search")}
          />
        </div>
        <div className="filter-grid">
          <label>
            <span>{t("hardware.vendor")}</span>
            <select value={vendor} onChange={(e) => setVendor(e.target.value)}>
              <option value="all">{t("common.all")}</option>
              {vendors.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>{t("fit.deviceType")}</span>
            <select value={kind} onChange={(e) => setKind(e.target.value)}>
              <option value="all">{t("common.all")}</option>
              <option value="gpu">{t("hardware.gpus")}</option>
              <option value="unified">{t("hardware.unified")}</option>
              <option value="cpu">{t("hardware.cpus")}</option>
            </select>
          </label>
        </div>
      </div>

      <div
        className="table-wrap card hardware-table-wrap"
        tabIndex={0}
        role="region"
        aria-label={t("hardware.catalog")}
      >
        <table className="data-table hardware-table">
          <thead>
            <tr>
              <th>{t("hardware.catalog")}</th>
              <th>{t("hardware.vendor")}</th>
              <th>{t("hardware.vram")}</th>
              <th>{t("hardware.bandwidth")}</th>
              <th>{t("hardware.fp16")}</th>
              <th>{t("hardware.year")}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {filtered.map((device) => (
              <tr key={device.id}>
                <td>
                  <div className="device-name">
                    <span>
                      <Icon
                        name={device.unified ? "memory" : device.kind === "cpu" ? "cpu" : "zap"}
                        size={15}
                      />
                    </span>
                    <div>
                      <strong>{device.name}</strong>
                      {device.notes && <small>{device.notes[locale]}</small>}
                    </div>
                  </div>
                </td>
                <td>{device.vendor}</td>
                <td>{device.vramGb > 0 ? `${device.vramGb} GB` : "—"}</td>
                <td>{fmtNum(device.bandwidthGbs, locale)} GB/s</td>
                <td>{device.fp16Tflops ? `${fmtNum(device.fp16Tflops, locale)}` : "—"}</td>
                <td>{device.year ?? "—"}</td>
                <td>
                  <button
                    className="btn btn-tiny btn-ghost"
                    onClick={() => navigate(`/fit?device=${device.id}`)}
                  >
                    {t("hardware.usePreset")}
                    <Icon name="arrowRight" size={13} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {filtered.length === 0 && (
        <div className="empty-state card">
          <Icon name="search" size={30} />
          <h3>{t("common.noResults")}</h3>
        </div>
      )}

      <p className="disclaimer-line">
        <Icon name="info" size={14} />
        {t("hardware.bandwidthNote")} {t("hardware.unifiedNote")}
      </p>
    </div>
  );
}
