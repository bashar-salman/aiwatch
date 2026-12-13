import { useEffect, useMemo, useRef, useState } from "react";
import { cpuSuggestions, devices, deviceById, runtimes } from "../data/hardware";
import { modelBySlug } from "../data/models";
import type { HardwareInput, FitPreferences, Task } from "../data/types";
import { useI18n } from "../i18n";
import { Link, absoluteUrl, useRoute } from "../lib/router";
import { fmtDate, fmtNum, licenseLabel } from "../lib/format";
import {
  decodeFit,
  defaultHardware,
  defaultPreferences,
  encodeFit,
  hardwareFromPreset,
  hardwareSummaryParts,
  runFit,
  type FitResult,
  type Recommendation,
} from "../lib/fit";
import { useStoredState } from "../lib/storage";
import { useSync } from "../lib/sync";
import { runtimeFactorMap } from "../lib/calibration";
import { Icon, type IconName } from "../components/Icon";
import {
  Badge,
  ConfidenceBadge,
  MemoryBar,
  PageHeader,
  ScoreBar,
  SpeedModeBadge,
  VerdictBadge,
} from "../components/ui";

interface SavedProfile {
  id: number;
  name: string;
  input: HardwareInput;
  preferences: FitPreferences;
  at: string;
}

const TASK_OPTIONS: {
  id: Task;
  labelKey: Parameters<ReturnType<typeof useI18n>["t"]>[0];
  icon: IconName;
}[] = [
  { id: "chat", labelKey: "fit.taskChat", icon: "models" },
  { id: "coding", labelKey: "fit.taskCoding", icon: "layers" },
  { id: "rag", labelKey: "fit.taskRag", icon: "database" },
  { id: "agents", labelKey: "fit.taskAgents", icon: "sparkles" },
  { id: "reasoning", labelKey: "fit.taskReasoning", icon: "chart" },
  { id: "multilingual", labelKey: "fit.taskMultilingual", icon: "globe" },
  { id: "vision", labelKey: "fit.taskVision", icon: "eye" },
];

const CONTEXT_PRESETS = [2048, 4096, 8192, 16384, 32768, 65536, 131072];

export function Fit() {
  const { t, locale } = useI18n();
  const route = useRoute();
  const { published } = useSync();
  const measurements = useMemo(() => published?.measurements ?? [], [published]);
  const measurementsRef = useRef(measurements);
  measurementsRef.current = measurements;
  const calibration = published?.calibration ?? null;
  const runtimeFactors = useMemo(() => runtimeFactorMap(calibration), [calibration]);
  const [input, setInputState] = useState<HardwareInput>(() => defaultHardware());
  const [prefs, setPrefsState] = useState<FitPreferences>(() => defaultPreferences());
  const [result, setResult] = useState<FitResult | null>(null);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showExcluded, setShowExcluded] = useState(false);
  const [profileName, setProfileName] = useState("");
  const [profiles, setProfiles] = useStoredState<SavedProfile[]>("profiles", []);
  const [shareMsg, setShareMsg] = useState("");
  const [focusSlug, setFocusSlug] = useState<string | null>(null);
  const [advanced, setAdvanced] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);
  const appliedQuery = useRef("");

  const setInput = (updater: HardwareInput | ((prev: HardwareInput) => HardwareInput)) => {
    setInputState(updater);
    setDirty(true);
  };
  const setPrefs = (updater: FitPreferences | ((prev: FitPreferences) => FitPreferences)) => {
    setPrefsState(updater);
    setDirty(true);
  };

  const validate = (i: HardwareInput, p: FitPreferences): boolean => {
    const valid =
      i.ramGb >= 2 &&
      p.contextTokens >= 512 &&
      p.maxDownloadGb >= 1 &&
      i.gpus.every((g) => g.count >= 1 && g.vramGb >= 0) &&
      (i.gpus.length === 0 ||
        i.gpus.every(
          (g) =>
            g.vramGb > 0 || g.id === "cpu_ddr4" || g.id === "cpu_ddr5" || g.id === "cpu_ddr5_quad",
        ));
    if (!valid) {
      setError(t("fit.validation"));
      return false;
    }
    setError(null);
    return true;
  };

  const runWith = (nextInput: HardwareInput, nextPrefs: FitPreferences) => {
    if (!validate(nextInput, nextPrefs)) return;
    const next = runFit(nextInput, nextPrefs, measurements, { runtimeFactors });
    setResult(next);
    setDirty(false);
    requestAnimationFrame(() => {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const applyDevice = (deviceId: string): HardwareInput => {
    const device = deviceById(deviceId);
    const base = defaultHardware();
    if (!device) return base;
    const gpu = {
      id: device.id,
      name: device.name,
      vramGb: device.vramGb,
      count: 1,
      bandwidthGbs: device.bandwidthGbs,
      unified: device.unified,
    };
    return {
      ...base,
      deviceType: device.unified ? "laptop" : "desktop",
      cpu: device.unified ? device.name : base.cpu,
      ramGb: device.ramGb ?? base.ramGb,
      gpus: [gpu],
      unifiedMemory: device.unified,
      os: device.os[0],
    };
  };

  // Deep links: ?hw=, ?preset=, ?device=, ?model=
  useEffect(() => {
    const key = route.query.toString();
    if (key === appliedQuery.current) return;
    appliedQuery.current = key;

    const hw = route.query.get("hw");
    if (hw) {
      const decoded = decodeFit(hw);
      if (decoded) {
        setInputState(decoded.input);
        setPrefsState(decoded.preferences);
        setResult(
          runFit(decoded.input, decoded.preferences, measurementsRef.current, { runtimeFactors }),
        );
        setDirty(false);
      }
      return;
    }
    const preset = route.query.get("preset");
    if (preset) {
      const next = hardwareFromPreset(preset);
      if (next) {
        setInputState(next);
        setResult(runFit(next, prefs, measurementsRef.current, { runtimeFactors }));
        setDirty(false);
      }
      return;
    }
    const device = route.query.get("device");
    if (device) {
      const next = applyDevice(device);
      setInputState(next);
      setResult(runFit(next, prefs, measurementsRef.current, { runtimeFactors }));
      setDirty(false);
      return;
    }
    const model = route.query.get("model");
    if (model && modelBySlug(model)) {
      setFocusSlug(model);
      setResult(runFit(input, prefs, measurementsRef.current, { runtimeFactors }));
      setDirty(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.query.toString()]);

  const taskLabel = (task: Task) =>
    t(TASK_OPTIONS.find((o) => o.id === task)?.labelKey ?? "fit.taskChat");
  const osLabel = (os: HardwareInput["os"]) =>
    os === "linux"
      ? t("fit.linux")
      : os === "windows"
        ? t("fit.windows")
        : os === "macos"
          ? t("fit.macos")
          : t("fit.android");

  const summary = useMemo(() => {
    const parts = hardwareSummaryParts(input);
    return `${parts.gpuLabel ?? t("fit.gpuNone")} · ${input.ramGb} GB · ${osLabel(input.os)}`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [input, locale]);

  const deviceGroups = useMemo(() => {
    const groups = new Map<string, typeof devices>();
    for (const device of devices) {
      if (device.kind !== "gpu" || device.vramGb <= 0) continue;
      const list = groups.get(device.vendor) ?? [];
      list.push(device);
      groups.set(device.vendor, list);
    }
    return Array.from(groups.entries());
  }, []);

  const unifiedDevices = useMemo(
    () => devices.filter((device) => device.kind === "unified" && device.vramGb > 0),
    [],
  );

  const qualityLabel =
    prefs.qualityVsSpeed < 0.35
      ? t("fit.speedFirst")
      : prefs.qualityVsSpeed > 0.65
        ? t("fit.qualityFirst")
        : t("fit.balanced");

  const addGpu = () => {
    setInput((prev) => ({
      ...prev,
      unifiedMemory: false,
      gpus: [
        ...prev.gpus,
        {
          id: "custom",
          name: t("fit.customGpu"),
          vramGb: 16,
          count: 1,
          bandwidthGbs: 600,
          unified: false,
        },
      ],
    }));
  };

  const updateGpu = (index: number, patch: Partial<HardwareInput["gpus"][number]>) => {
    setInput((prev) => {
      const gpus = prev.gpus.map((g, i) => (i === index ? { ...g, ...patch } : g));
      const unified = gpus.length > 0 && gpus.every((g) => g.unified);
      return { ...prev, gpus, unifiedMemory: unified };
    });
  };

  const chooseGpuDevice = (index: number, deviceId: string) => {
    if (deviceId === "custom") {
      updateGpu(index, {
        id: "custom",
        name: t("fit.customGpu"),
        vramGb: 16,
        bandwidthGbs: 600,
        unified: false,
      });
      return;
    }
    if (deviceId === "none") {
      setInput((prev) => ({
        ...prev,
        gpus: prev.gpus.filter((_, i) => i !== index),
        unifiedMemory: false,
      }));
      return;
    }
    const device = deviceById(deviceId);
    if (!device) return;
    setInput((prev) => {
      const gpus = prev.gpus.map((g, i) =>
        i === index
          ? {
              ...g,
              id: device.id,
              name: device.name,
              vramGb: device.vramGb,
              bandwidthGbs: device.bandwidthGbs,
              unified: device.unified,
            }
          : g,
      );
      const unified = gpus.length > 0 && gpus.every((g) => g.unified);
      return {
        ...prev,
        gpus,
        unifiedMemory: unified,
        ramGb: device.ramGb && device.unified ? device.ramGb : prev.ramGb,
        os: device.unified ? "macos" : prev.os,
        deviceType: device.unified ? "laptop" : prev.deviceType,
      };
    });
  };

  const share = async () => {
    const encoded = encodeFit(input, prefs);
    const url = absoluteUrl(`/fit?hw=${encoded}`);
    try {
      await navigator.clipboard.writeText(url);
      setShareMsg(t("fit.shareCopied"));
    } catch {
      setShareMsg(t("fit.shareFailed"));
    }
    window.setTimeout(() => setShareMsg(""), 2600);
  };

  const exportJson = () => {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `aiwatch-fit-${result.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const saveProfile = () => {
    if (!result) return;
    const name = profileName.trim() || `${summary} · ${taskLabel(prefs.task)}`;
    const profile: SavedProfile = {
      id: Date.now(),
      name,
      input,
      preferences: prefs,
      at: new Date().toISOString(),
    };
    setProfiles((prev) => [profile, ...prev].slice(0, 12));
    setProfileName("");
  };

  const loadProfile = (profile: SavedProfile) => {
    setInputState(profile.input);
    setPrefsState(profile.preferences);
    runWith(profile.input, profile.preferences);
  };

  return (
    <div className="page fit-page">
      <PageHeader
        eyebrow={t("nav.fit")}
        title={t("fit.title")}
        subtitle={t("fit.subtitle")}
        actions={
          <Link to="/about" className="btn btn-small btn-ghost">
            <Icon name="book" size={15} />
            {t("fit.methodology")}
          </Link>
        }
      />

      <div className="fit-layout">
        <div className="fit-form">
          {/* 1 · Machine */}
          <section className="form-card card">
            <div className="form-card-head">
              <span className="form-step">1</span>
              <div>
                <h2>{t("fit.step1")}</h2>
                <p>{t("fit.presetHint")}</p>
              </div>
            </div>

            <div className="preset-row">
              <label className="field">
                <span>{t("fit.preset")}</span>
                <select
                  value=""
                  onChange={(e) => {
                    const next = hardwareFromPreset(e.target.value);
                    if (next) {
                      setInputState(next);
                      runWith(next, prefs);
                    }
                  }}
                >
                  <option value="">{t("fit.choosePreset")}</option>
                  {[
                    { id: "p_rtx4090", label: "RTX 4090 · 32 GB" },
                    { id: "p_rtx3060", label: "RTX 3060 12GB · 16 GB" },
                    { id: "p_p5000", label: "Quadro P5000 · 64 GB" },
                    { id: "p_m3max", label: "M3 Max · 64 GB" },
                    { id: "p_m4pro", label: "M4 Pro · 48 GB" },
                    { id: "p_2x3090", label: "2 × RTX 3090 · 64 GB" },
                    { id: "p_cpu16", label: "CPU only · 16 GB" },
                    { id: "p_orin", label: "Jetson AGX Orin · 64 GB" },
                  ].map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="field-grid three">
              <label className="field">
                <span>{t("fit.deviceType")}</span>
                <select
                  value={input.deviceType}
                  onChange={(e) =>
                    setInput({
                      ...input,
                      deviceType: e.target.value as HardwareInput["deviceType"],
                    })
                  }
                >
                  <option value="desktop">{t("fit.desktop")}</option>
                  <option value="laptop">{t("fit.laptop")}</option>
                  <option value="server">{t("fit.server")}</option>
                  <option value="sbc">{t("fit.sbc")}</option>
                  <option value="phone">{t("fit.phone")}</option>
                </select>
              </label>
              <label className="field">
                <span>{t("fit.os")}</span>
                <select
                  value={input.os}
                  onChange={(e) =>
                    setInput({ ...input, os: e.target.value as HardwareInput["os"] })
                  }
                >
                  <option value="linux">{t("fit.linux")}</option>
                  <option value="windows">{t("fit.windows")}</option>
                  <option value="macos">{t("fit.macos")}</option>
                  <option value="android">{t("fit.android")}</option>
                </select>
              </label>
              <label className="field">
                <span>{t("fit.ramGb")}</span>
                <input
                  type="number"
                  min={2}
                  max={1024}
                  value={input.ramGb}
                  onChange={(e) => setInput({ ...input, ramGb: Number(e.target.value) })}
                />
              </label>
            </div>

            <div className="gpu-section">
              <div className="gpu-head">
                <span className="field-title">{t("fit.gpu")}</span>
                <div className="gpu-actions">
                  <button className="btn btn-small btn-ghost" onClick={addGpu}>
                    <Icon name="plus" size={14} /> {t("fit.addGpu")}
                  </button>
                  <button
                    className="btn btn-small btn-ghost"
                    onClick={() => setInput({ ...input, gpus: [], unifiedMemory: false })}
                  >
                    {t("fit.gpuNone")}
                  </button>
                </div>
              </div>

              {input.gpus.length === 0 && (
                <div className="inline-note warn">
                  <Icon name="info" size={14} />
                  {t("fit.cpuNote")}
                </div>
              )}

              {input.gpus.map((gpu, index) => (
                <div key={index} className="gpu-row">
                  <label className="field grow">
                    <span>{t("fit.gpuModel")}</span>
                    <select value={gpu.id} onChange={(e) => chooseGpuDevice(index, e.target.value)}>
                      <option value="custom">{t("fit.customGpu")}</option>
                      <option value="none">{t("fit.gpuNone")}</option>
                      {deviceGroups.map(([vendor, list]) => (
                        <optgroup key={vendor} label={vendor}>
                          {list.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.name} · {d.vramGb} GB
                            </option>
                          ))}
                        </optgroup>
                      ))}
                      {unifiedDevices.length > 0 && (
                        <optgroup label={t("fit.groupUnified")}>
                          {unifiedDevices.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.name}
                            </option>
                          ))}
                        </optgroup>
                      )}
                    </select>
                  </label>
                  <label className="field narrow">
                    <span>{t("fit.vramGb")}</span>
                    <input
                      type="number"
                      min={1}
                      max={512}
                      value={gpu.vramGb}
                      onChange={(e) => updateGpu(index, { vramGb: Number(e.target.value) })}
                    />
                  </label>
                  <label className="field narrow">
                    <span>{t("hardware.bandwidth")}</span>
                    <input
                      type="number"
                      min={10}
                      max={10000}
                      value={gpu.bandwidthGbs}
                      onChange={(e) => updateGpu(index, { bandwidthGbs: Number(e.target.value) })}
                    />
                  </label>
                  <label className="field tiny">
                    <span>{t("fit.count")}</span>
                    <input
                      type="number"
                      min={1}
                      max={8}
                      value={gpu.count}
                      onChange={(e) => updateGpu(index, { count: Number(e.target.value) })}
                    />
                  </label>
                  <button
                    className="icon-btn danger"
                    onClick={() =>
                      setInput((prev) => ({
                        ...prev,
                        gpus: prev.gpus.filter((_, i) => i !== index),
                      }))
                    }
                    aria-label={t("fit.removeGpu")}
                    title={t("fit.removeGpu")}
                  >
                    <Icon name="trash" size={16} />
                  </button>
                </div>
              ))}

              <label className="check-row">
                <input
                  type="checkbox"
                  checked={input.unifiedMemory}
                  onChange={(e) => setInput({ ...input, unifiedMemory: e.target.checked })}
                />
                <span>{t("fit.unifiedMemory")}</span>
              </label>
              <p className="field-help">{t("fit.unifiedHelp")}</p>
            </div>

            <div className="field-grid three">
              <label className="field">
                <span>{t("fit.cpuModel")}</span>
                <input
                  list="aiwatch-cpu-models"
                  value={input.cpu}
                  onChange={(e) => setInput({ ...input, cpu: e.target.value })}
                />
                <datalist id="aiwatch-cpu-models">
                  {cpuSuggestions.map((name) => (
                    <option key={name} value={name} />
                  ))}
                </datalist>
              </label>
              <label className="field">
                <span>{t("fit.cores")}</span>
                <input
                  type="number"
                  min={1}
                  max={256}
                  value={input.cores}
                  onChange={(e) => setInput({ ...input, cores: Number(e.target.value) })}
                />
              </label>
              <label className="field">
                <span>{t("fit.storageFree")}</span>
                <input
                  type="number"
                  min={1}
                  max={10000}
                  value={input.storageFreeGb}
                  onChange={(e) => setInput({ ...input, storageFreeGb: Number(e.target.value) })}
                />
              </label>
            </div>
            <p className="field-help">{t("fit.cpuHelp")}</p>
          </section>

          {/* 2 · Workload */}
          <section className="form-card card">
            <div className="form-card-head">
              <span className="form-step">2</span>
              <div>
                <h2>{t("fit.step2")}</h2>
                <p>{t("fit.taskHelp")}</p>
              </div>
            </div>

            <div className="task-grid">
              {TASK_OPTIONS.map((option) => (
                <button
                  key={option.id}
                  className={`task-btn${prefs.task === option.id ? " active" : ""}`}
                  onClick={() => setPrefs({ ...prefs, task: option.id })}
                  aria-pressed={prefs.task === option.id}
                >
                  <Icon name={option.icon} size={18} />
                  <span>{t(option.labelKey)}</span>
                </button>
              ))}
            </div>

            <div className="field">
              <span>
                {t("fit.contextTokens")} — <strong>{fmtNum(prefs.contextTokens, locale)}</strong>
              </span>
              <input
                type="range"
                min={512}
                max={131072}
                step={512}
                value={prefs.contextTokens}
                aria-label={t("fit.contextTokens")}
                aria-valuetext={fmtNum(prefs.contextTokens, locale)}
                onChange={(e) => setPrefs({ ...prefs, contextTokens: Number(e.target.value) })}
              />
              <div className="context-presets">
                {CONTEXT_PRESETS.map((c) => (
                  <button
                    key={c}
                    className={`chip${prefs.contextTokens === c ? " active" : ""}`}
                    onClick={() => setPrefs({ ...prefs, contextTokens: c })}
                  >
                    {c >= 1024 ? `${c / 1024}K` : c}
                  </button>
                ))}
              </div>
              <p className="field-help">{t("fit.contextHelp")}</p>
            </div>

            <div className="field">
              <span className="field-title">{t("fit.qualitySpeed")}</span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(prefs.qualityVsSpeed * 100)}
                aria-label={t("fit.qualitySpeed")}
                aria-valuetext={qualityLabel}
                onChange={(e) =>
                  setPrefs({ ...prefs, qualityVsSpeed: Number(e.target.value) / 100 })
                }
              />
              <div className="range-labels">
                <span>{t("fit.speedFirst")}</span>
                <strong>{qualityLabel}</strong>
                <span>{t("fit.qualityFirst")}</span>
              </div>
              <p className="field-help">{t("fit.qualityHelp")}</p>
            </div>
          </section>

          {/* 3 · Preferences */}
          <section className="form-card card">
            <div className="form-card-head">
              <span className="form-step">3</span>
              <div>
                <h2>{t("fit.step3")}</h2>
                <p>{t("fit.advanced")}</p>
              </div>
            </div>

            <div className="field-grid two">
              <label className="field">
                <span>{t("fit.runtime")}</span>
                <select
                  value={prefs.runtime}
                  onChange={(e) => setPrefs({ ...prefs, runtime: e.target.value })}
                >
                  <option value="auto">{t("fit.auto")}</option>
                  {runtimes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>{t("fit.maxDownload")}</span>
                <input
                  type="number"
                  min={1}
                  max={2000}
                  value={prefs.maxDownloadGb}
                  onChange={(e) => setPrefs({ ...prefs, maxDownloadGb: Number(e.target.value) })}
                />
              </label>
            </div>

            <label className="check-row">
              <input
                type="checkbox"
                checked={prefs.commercialUse}
                onChange={(e) => setPrefs({ ...prefs, commercialUse: e.target.checked })}
              />
              <span>{t("fit.commercialUse")}</span>
            </label>
            <p className="field-help">{t("fit.commercialHelp")}</p>

            <div className="field">
              <span>{t("fit.languages")}</span>
              <div className="check-inline">
                {[
                  { id: "en", label: t("fit.english") },
                  { id: "ar", label: t("fit.arabic") },
                ].map((lang) => (
                  <label key={lang.id} className="check-row compact">
                    <input
                      type="checkbox"
                      checked={prefs.languages.includes(lang.id)}
                      onChange={(e) =>
                        setPrefs({
                          ...prefs,
                          languages: e.target.checked
                            ? [...new Set([...prefs.languages, lang.id])]
                            : prefs.languages.filter((l) => l !== lang.id),
                        })
                      }
                    />
                    <span>{lang.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <button className="btn btn-ghost btn-small" onClick={() => setAdvanced((v) => !v)}>
              <Icon name="sliders" size={15} />
              {t("fit.advanced")}
            </button>
            {advanced && (
              <div className="field-grid two advanced-block">
                <label className="field">
                  <span>{t("fit.concurrency")}</span>
                  <input
                    type="number"
                    min={1}
                    max={64}
                    value={prefs.concurrency}
                    onChange={(e) => setPrefs({ ...prefs, concurrency: Number(e.target.value) })}
                  />
                </label>
                <label className="field">
                  <span>{t("fit.cores")}</span>
                  <input
                    type="number"
                    min={1}
                    max={256}
                    value={input.cores}
                    onChange={(e) => setInput({ ...input, cores: Number(e.target.value) })}
                  />
                </label>
              </div>
            )}

            {error && (
              <div className="inline-note error" role="alert">
                <Icon name="alert" size={15} />
                {error}
              </div>
            )}

            <button
              className="btn btn-primary btn-lg btn-block fit-submit"
              onClick={() => runWith(input, prefs)}
            >
              <Icon name="zap" size={18} />
              {t("fit.calculate")}
            </button>
            {dirty && result && (
              <p className="inline-note warn">
                <Icon name="refresh" size={14} />
                {t("fit.stale")}
              </p>
            )}
          </section>
        </div>

        <aside className="fit-side">
          <div className="side-card card sticky-card">
            <h3>{t("fit.hardwareSummary")}</h3>
            <p className="summary-text">{summary}</p>
            <div className="summary-grid">
              <div>
                <span>{t("fit.summaryTask")}</span>
                <strong>{taskLabel(prefs.task)}</strong>
              </div>
              <div>
                <span>{t("fit.summaryContext")}</span>
                <strong>{fmtNum(prefs.contextTokens, locale)}</strong>
              </div>
              <div>
                <span>{t("fit.qualitySpeed")}</span>
                <strong>{qualityLabel}</strong>
              </div>
              <div>
                <span>{t("fit.summaryRuntime")}</span>
                <strong>
                  {prefs.runtime === "auto"
                    ? t("fit.auto")
                    : runtimes.find((r) => r.id === prefs.runtime)?.name}
                </strong>
              </div>
            </div>
            <div className="summary-note">
              <Icon name="info" size={14} />
              {t("fit.estimateNote")}
            </div>
          </div>

          <div className="side-card card">
            <div className="side-card-head">
              <h3>{t("fit.savedProfiles")}</h3>
              <span className="muted">{t("fit.savedProfilesHint")}</span>
            </div>
            {profiles.length === 0 && <p className="muted small">{t("fit.noSaved")}</p>}
            <ul className="profile-list">
              {profiles.map((profile) => (
                <li key={profile.id}>
                  <div>
                    <strong>{profile.name}</strong>
                    <span>{fmtDate(profile.at, locale)}</span>
                  </div>
                  <div className="profile-actions">
                    <button className="btn btn-tiny" onClick={() => loadProfile(profile)}>
                      {t("fit.load")}
                    </button>
                    <button
                      className="icon-btn small danger"
                      onClick={() => setProfiles((prev) => prev.filter((p) => p.id !== profile.id))}
                      aria-label={t("common.delete")}
                    >
                      <Icon name="trash" size={14} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>

      <div ref={resultsRef} className="fit-results-anchor" />

      {result && (
        <section className="fit-results">
          <div className="results-header card">
            <div>
              <div className="eyebrow">{t("fit.reportFor")}</div>
              <h2>{summary}</h2>
              <div className="badge-row">
                <Badge tone="blue">{taskLabel(result.preferences.task)}</Badge>
                <Badge tone="violet">{fmtNum(result.preferences.contextTokens, locale)} ctx</Badge>
                <Badge tone="default">{result.methodologyVersion}</Badge>
                <span className="muted">
                  {t("fit.generated", { date: fmtDate(result.generatedAt, locale) })}
                </span>
              </div>
            </div>
            <div className="results-actions">
              <button className="btn btn-small btn-ghost" onClick={() => runWith(input, prefs)}>
                <Icon name="refresh" size={14} /> {t("fit.recalculate")}
              </button>
              <button className="btn btn-small btn-ghost" onClick={share}>
                <Icon name="share" size={14} /> {t("fit.shareReport")}
              </button>
              <button className="btn btn-small btn-ghost" onClick={exportJson}>
                <Icon name="download" size={14} /> {t("fit.exportJson")}
              </button>
              <button className="btn btn-small btn-ghost" onClick={() => window.print()}>
                <Icon name="book" size={14} /> {t("fit.printReport")}
              </button>
            </div>
            {shareMsg && <div className="toast-inline">{shareMsg}</div>}
          </div>

          {calibration && calibration.summary.samples > 0 && (
            <div className="calibration-card card">
              <div className="calibration-head">
                <div>
                  <div className="eyebrow">{t("fit.accuracyEyebrow")}</div>
                  <h3>{t("fit.accuracyTitle")}</h3>
                </div>
                <ConfidenceBadge level={calibration.summary.confidence} />
              </div>
              <div className="calibration-stats">
                <div>
                  <strong>{fmtNum(calibration.summary.meanErrorPct, locale, 1)}%</strong>
                  <span>{t("fit.accuracyMeanError")}</span>
                </div>
                <div>
                  <strong>
                    {calibration.summary.biasPct > 0 ? "+" : ""}
                    {fmtNum(calibration.summary.biasPct, locale, 1)}%
                  </strong>
                  <span>{t("fit.accuracyBias")}</span>
                </div>
                <div>
                  <strong>{fmtNum(calibration.summary.samples, locale)}</strong>
                  <span>{t("fit.accuracySamples")}</span>
                </div>
                <div>
                  <strong>{fmtNum(calibration.summary.slices, locale)}</strong>
                  <span>{t("fit.accuracySlices")}</span>
                </div>
              </div>
              {calibration.runtimes.length > 0 && (
                <div className="calibration-factors">
                  <span>{t("fit.accuracyFactors")}</span>
                  <div className="badge-row">
                    {calibration.runtimes.map((runtime) => (
                      <Badge key={runtime.id} tone={runtime.applied ? "blue" : "default"}>
                        {runtime.name} ×{fmtNum(runtime.factor, locale, 2)}{" "}
                        {runtime.applied ? t("fit.accuracyApplied") : t("fit.accuracyNotApplied")}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
              <p className="inline-note">
                <Icon name="info" size={14} />
                {t("fit.accuracyNote")}
              </p>
            </div>
          )}

          {result.recommendations.length === 0 ? (
            <div className="empty-state card">
              <Icon name="alert" size={32} />
              <h3>{t("fit.noResults")}</h3>
              <p>{t("fit.noResultsHint")}</p>
              <button
                className="btn btn-primary"
                onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              >
                {t("fit.adjustHardware")}
              </button>
            </div>
          ) : (
            <>
              <div className="best-pick-head">
                <div>
                  <div className="eyebrow">{t("fit.bestPick")}</div>
                  <h2>
                    {result.recommendations[0].model.name} ·{" "}
                    {result.recommendations[0].artifact.quant}
                  </h2>
                </div>
                <VerdictBadge verdict={result.recommendations[0].verdict} />
              </div>

              <RecommendationCard
                rec={result.recommendations[0]}
                best
                rank={1}
                requested={focusSlug === result.recommendations[0].model.slug}
                task={result.preferences.task}
                taskLabel={taskLabel}
              />

              <div className="section-heading compact-heading">
                <div>
                  <h2>{t("fit.allFit")}</h2>
                  <p>{t("fit.diversified")}</p>
                </div>
              </div>

              <div className="rec-list">
                {result.recommendations.slice(1).map((rec, index) => (
                  <RecommendationCard
                    key={`${rec.model.id}-${rec.artifact.quant}`}
                    rec={rec}
                    rank={index + 2}
                    requested={focusSlug === rec.model.slug}
                    task={result.preferences.task}
                    taskLabel={taskLabel}
                  />
                ))}
              </div>
            </>
          )}

          <div className="results-footer">
            <div className="save-profile">
              <label className="field">
                <span>{t("fit.profilePrompt")}</span>
                <input
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  placeholder={summary}
                />
              </label>
              <button className="btn btn-primary" onClick={saveProfile}>
                <Icon name="pin" size={15} /> {t("fit.saveProfile")}
              </button>
            </div>

            {result.measurementCoverage.measured > 0 && (
              <p className="inline-note measurement-coverage">
                <Icon name="chart" size={14} />
                {t("fit.measurementCoverage", {
                  measured: result.measurementCoverage.measured,
                  total: result.measurementCoverage.total,
                })}
                <Link to="/about">{t("fit.howMeasurementsWork")}</Link>
              </p>
            )}

            {result.measurementCoverage.total > 0 && result.measurementCoverage.measured === 0 && (
              <p className="inline-note measurement-coverage">
                <Icon name="info" size={14} />
                {t("fit.noMeasurements")}{" "}
                <a
                  href="https://github.com/bashar-salman/aiwatch/issues/new?template=hardware_benchmark.yml"
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  {t("fit.contributeMeasurement")}
                </a>
              </p>
            )}

            {result.notes.length > 0 && (
              <div className="notes-list">
                {result.notes.map((note) => (
                  <p key={note} className="inline-note">
                    <Icon name="info" size={14} />
                    {t(note)}
                  </p>
                ))}
              </div>
            )}

            {result.excluded.length > 0 && (
              <div className="excluded-card card">
                <button className="excluded-head" onClick={() => setShowExcluded((v) => !v)}>
                  <span>
                    <Icon name="minus" size={15} />
                    {t("fit.excludedTitle")}
                    <Badge tone="default">
                      {t("fit.excludedCount", { n: result.excluded.length })}
                    </Badge>
                  </span>
                  <span className="text-link">
                    {showExcluded ? t("fit.hideExcluded") : t("fit.showExcluded")}
                    <Icon name={showExcluded ? "arrowUpRight" : "arrowRight"} size={13} />
                  </span>
                </button>
                {showExcluded && (
                  <ul className="excluded-list">
                    {result.excluded.map((ex) => (
                      <li key={ex.model.id}>
                        <Link to={`/models/${ex.model.slug}`}>{ex.model.name}</Link>
                        <span>{t(ex.reason, ex.vars)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <p className="disclaimer-line">
              <Icon name="alert" size={14} />
              {t("fit.disclaimer")} {t("fit.estimateNote")}
            </p>
          </div>
        </section>
      )}
    </div>
  );
}

function RecommendationCard({
  rec,
  best = false,
  requested = false,
  rank,
  task,
  taskLabel,
}: {
  rec: Recommendation;
  best?: boolean;
  requested?: boolean;
  rank: number;
  task: Task;
  taskLabel: (task: Task) => string;
}) {
  const { t, locale } = useI18n();
  const [copied, setCopied] = useState(false);
  const memory = rec.memory;
  const fitLabel =
    rec.verdict === "comfortable"
      ? t("fit.comfortable")
      : rec.verdict === "tight"
        ? t("fit.tight")
        : rec.verdict === "offload"
          ? t("fit.offload")
          : t("fit.noFit");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(rec.command);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };

  return (
    <article className={`rec-card card${best ? " best" : ""}`}>
      <div className="rec-head">
        <div className="rec-title">
          <span className="rank-badge">{best ? t("fit.bestBadge") : `#${rank}`}</span>
          <div>
            <div className="rec-name-row">
              <Link to={`/models/${rec.model.slug}`} className="rec-name">
                {rec.model.name}
              </Link>
              {requested && <Badge tone="violet">{t("fit.requested")}</Badge>}
              <VerdictBadge verdict={rec.verdict} />
              <SpeedModeBadge mode={rec.speed.mode} verified={rec.speed.measurement?.verified} />
              {rec.speed.rangeWidened && (
                <span className="confidence confidence-C" title={t("fit.rangeWidenedNote")}>
                  {t("fit.rangeWidened")}
                </span>
              )}
            </div>
            <span className="rec-sub">
              {rec.artifact.quant} · {rec.artifact.format} · {rec.runtime.name} ·{" "}
              {licenseLabel(rec.model.license, t)}
            </span>
            {rec.speed.measurement && (
              <span className="rec-sub rec-measured">
                {t("fit.measuredOn", {
                  device: rec.speed.measurement.device,
                  context: rec.speed.measurement.contextTokens,
                })}{" "}
                ·{" "}
                <a href={rec.speed.measurement.sourceUrl} target="_blank" rel="noreferrer noopener">
                  {rec.speed.measurement.sourceName}
                </a>
                {rec.speed.measurement.samples > 1
                  ? ` · ${t("fit.measurementSamples", { n: rec.speed.measurement.samples })}`
                  : ""}
              </span>
            )}
          </div>
        </div>
        <div className="rec-keystats">
          <div>
            <strong>{fmtNum(rec.speed.mid, locale, 1)}</strong>
            <span>{t("unit.tokPerSec")}</span>
          </div>
          <div>
            <strong>{fmtNum(rec.speed.ttftMs, locale)}</strong>
            <span>{t("unit.ms")}</span>
          </div>
          <div>
            <strong>{fmtNum(rec.quality.adjusted, locale, 1)}</strong>
            <span>{t("fit.quality")}</span>
          </div>
        </div>
      </div>

      <div className="rec-body">
        <div className="rec-memory">
          <div className="rec-block-head">
            <span>{t("fit.breakdown")}</span>
            <span className={memory.headroomGb < 0 ? "danger-text" : "muted"}>
              {t("fit.headroom")} {fmtNum(memory.headroomGb, locale, 1)} GB
            </span>
          </div>
          <MemoryBar
            weights={memory.weightsGb}
            kv={memory.kvGb}
            workspace={memory.workspaceGb}
            overhead={memory.overheadGb}
            fragmentation={memory.fragmentationGb}
            usable={memory.usableVramGb || memory.usableRamGb}
            total={memory.totalGb}
          />
          <div className="memory-legend">
            <span>
              <i className="dot seg-weights" />
              {t("fit.weights")} <strong>{memory.weightsGb}</strong>
            </span>
            <span>
              <i className="dot seg-kv" />
              {t("fit.kvCache")} <strong>{memory.kvGb}</strong>
            </span>
            <span>
              <i className="dot seg-workspace" />
              {t("fit.workspace")} <strong>{memory.workspaceGb}</strong>
            </span>
            <span>
              <i className="dot seg-overhead" />
              {t("fit.overhead")} <strong>{memory.overheadGb}</strong>
            </span>
            <span>
              <i className="dot seg-frag" />
              {t("fit.fragmentation")} <strong>{memory.fragmentationGb}</strong>
            </span>
          </div>
          <div className="memory-total">
            <span>
              {t("fit.total")} <strong>{memory.totalGb} GB</strong>
            </span>
            <span>
              {t("fit.usable")}{" "}
              <strong>{(memory.usableVramGb || memory.usableRamGb).toFixed(1)} GB</strong>
            </span>
            <span>
              {t("fit.download")} <strong>{rec.artifact.sizeGb.toFixed(1)} GB</strong>
            </span>
          </div>
        </div>

        <div className="rec-side-facts">
          <div className="fact">
            <span>{t("fit.performance")}</span>
            <strong>
              {rec.speed.low}–{rec.speed.high} {t("unit.tokPerSec")}
            </strong>
            {rec.speed.rangeWidened && (
              <span className="muted rec-range-note">{t("fit.rangeWidenedNote")}</span>
            )}
          </div>
          <div className="fact">
            <span>{t("fit.ttft")}</span>
            <strong>{rec.speed.ttftMs} ms</strong>
          </div>
          <div className="fact">
            <span>{t("fit.confidence")}</span>
            <ConfidenceBadge level={rec.speed.confidence} />
          </div>
          <div className="fact">
            <span>{t("fit.taskScore")}</span>
            <ScoreBar value={rec.quality.taskScore} />
          </div>
          <div className="fact">
            <span>{t("fit.qualityDelta")}</span>
            <strong className="delta">{rec.artifact.qualityDeltaPct.toFixed(1)}%</strong>
          </div>
          <div className="fact">
            <span>{t("fit.license")}</span>
            <strong>{licenseLabel(rec.model.license, t)}</strong>
          </div>
        </div>
      </div>

      <div className="rec-command">
        <code tabIndex={0}>{rec.command}</code>
        <button className="btn btn-small btn-ghost" onClick={copy}>
          <Icon name={copied ? "check" : "copy"} size={14} />
          {copied ? t("common.copied") : t("fit.copyCommand")}
        </button>
      </div>

      <div className="rec-why">
        <p>
          <Icon name="sparkles" size={14} />
          {t("fit.recommendationReason", {
            model: rec.model.name,
            score: Math.round(rec.quality.adjusted),
            task: taskLabel(task),
            fit: fitLabel,
            speed: rec.speed.mid,
          })}
        </p>
      </div>

      <details className="rec-details">
        <summary>
          <Icon name="info" size={14} /> {t("fit.whyThis")}
        </summary>
        <div className="rec-details-body">
          <ul>
            {rec.verdict === "offload" && <li>{t("fit.offloadNote")}</li>}
            {memory.headroomGb < 2 && <li>{t("fit.smallerQuant")}</li>}
            {memory.headroomGb < 4 && <li>{t("fit.shorterContext")}</li>}
            <li>{t("fit.moreVram")}</li>
            {rec.artifact.original && <li>{t("fit.originalNote")}</li>}
            <li>{t("fit.contextWarn", { gb: memory.kvGb.toFixed(1) })}</li>
          </ul>
          <div className="evidence">
            <span>{t("fit.evidence")}</span>
            {rec.model.sources.slice(0, 3).map((s) => (
              <a key={s.url} href={s.url} target="_blank" rel="noreferrer noopener">
                <Icon name="external" size={12} /> {s.name}
              </a>
            ))}
            {rec.model.benchmarkSource && (
              <span className="muted">{rec.model.benchmarkSource}</span>
            )}
          </div>
        </div>
      </details>
    </article>
  );
}
