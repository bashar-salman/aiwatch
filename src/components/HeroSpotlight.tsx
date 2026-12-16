import { useEffect, useMemo, useState } from "react";
import { hardwarePresets } from "../data/hardware";
import { useI18n } from "../i18n";
import { fmtNum } from "../lib/format";
import { runtimeFactorMap } from "../lib/calibration";
import { defaultPreferences, hardwareFromPreset, runFit } from "../lib/fit";
import { Link } from "../lib/router";
import { useSync } from "../lib/sync";
import { Icon } from "./Icon";
import { MemoryBar, VerdictBadge } from "./ui";

/*
 * The hero card used to show one hard-coded machine. This version runs the
 * real fit engine against four representative presets and rotates through the
 * top recommendation for each, using the same measurements and calibration as
 * the fit page. It pauses on hover, focus, a hidden tab or reduced motion, and
 * has an explicit pause control.
 */

const PRESETS = ["p_rtx4090", "p_rtx3060", "p_m3max", "p_cpu16"];
const ROTATE_MS = 9000;

export function HeroSpotlight() {
  const { t, locale } = useI18n();
  const { published } = useSync();
  const [index, setIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [hoverPaused, setHoverPaused] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  const slides = useMemo(() => {
    const measurements = published?.measurements ?? [];
    const factors = runtimeFactorMap(published?.calibration ?? null);
    const preferences = defaultPreferences();
    return PRESETS.flatMap((id) => {
      const hardware = hardwareFromPreset(id);
      const preset = hardwarePresets.find((item) => item.id === id);
      if (!hardware || !preset) return [];
      const result = runFit(hardware, preferences, measurements, { runtimeFactors: factors });
      const fit = result.recommendations[0];
      return fit ? [{ fit, preset, preferences }] : [];
    });
  }, [published]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduceMotion(media.matches);
    update();
    const legacy = media as MediaQueryList & {
      addListener?: (listener: () => void) => void;
      removeListener?: (listener: () => void) => void;
    };
    if (media.addEventListener) media.addEventListener("change", update);
    else legacy.addListener?.(update);
    return () => {
      if (media.removeEventListener) media.removeEventListener("change", update);
      else legacy.removeListener?.(update);
    };
  }, []);

  const paused = userPaused || hoverPaused || hidden || reduceMotion;

  useEffect(() => {
    if (paused || slides.length < 2) return;
    const timer = window.setInterval(
      () => setIndex((current) => (current + 1) % slides.length),
      ROTATE_MS,
    );
    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

  useEffect(() => {
    const onVisibility = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const slide = slides[index % Math.max(slides.length, 1)];
  if (!slide) return null;

  const { fit, preset, preferences } = slide;
  const memory = fit.memory;
  const direction = locale === "ar" ? -1 : 1;
  const step = (delta: number) =>
    setIndex((current) => (current + delta * direction + slides.length) % slides.length);

  return (
    <aside
      className="hero-card hero-spotlight"
      aria-label={t("home.spotlightLabel")}
      onMouseEnter={() => setHoverPaused(true)}
      onMouseLeave={() => setHoverPaused(false)}
      onFocusCapture={() => setHoverPaused(true)}
      onBlurCapture={() => setHoverPaused(false)}
    >
      <div className="hero-card-head">
        <span className="hero-card-kicker">
          <Icon name="sparkles" size={15} /> {t("home.spotlightKicker")}
        </span>
        <VerdictBadge verdict={fit.verdict} />
      </div>

      <div className="hero-card-model">
        <span className="mini-avatar">{Math.round(fit.model.paramsTotalB)}B</span>
        <div>
          <Link to={`/models/${fit.model.slug}`} className="hero-model-link">
            {fit.model.name}
          </Link>
          <span>
            {fit.artifact.quant} · {fit.runtime.name} ·{" "}
            {fmtNum(preferences.contextTokens / 1024, locale)}k
          </span>
        </div>
        <div className="hero-card-speed">
          <strong>{fmtNum(fit.speed.mid, locale, 1)}</strong>
          <span>{t("unit.tokPerSec")}</span>
        </div>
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

      <div className="hero-card-legend">
        <span>
          <i className="dot seg-weights" />
          {t("fit.weights")} {fmtNum(memory.weightsGb, locale, 1)}
        </span>
        <span>
          <i className="dot seg-kv" />
          {t("fit.kvCache")} {fmtNum(memory.kvGb, locale, 1)}
        </span>
        <span>
          <i className="dot seg-workspace" />
          {t("fit.workspace")} {fmtNum(memory.workspaceGb, locale, 1)}
        </span>
        <span>
          <i className="dot seg-overhead" />
          {t("fit.overhead")} {fmtNum(memory.overheadGb, locale, 1)}
        </span>
      </div>

      <div className="hero-card-foot">
        <span className="hero-card-preset">{preset.label[locale]}</span>
        <span className="hero-card-mode">
          {fit.speed.mode === "measured"
            ? t("fit.measuredLabel")
            : fit.speed.rangeWidened
              ? t("fit.estimatedLabel")
              : t("fit.calibratedLabel")}
        </span>
      </div>

      <div className="hero-card-nav">
        <div className="hero-card-steps">
          <button
            className="icon-btn small"
            onClick={() => step(-1)}
            aria-label={t("home.spotlightPrev")}
          >
            <Icon name={direction === 1 ? "arrowLeft" : "arrowRight"} size={15} />
          </button>
          <span className="hero-card-count" aria-hidden="true">
            {index + 1} / {slides.length}
          </span>
          <button
            className="icon-btn small"
            onClick={() => step(1)}
            aria-label={t("home.spotlightNext")}
          >
            <Icon name={direction === 1 ? "arrowRight" : "arrowLeft"} size={15} />
          </button>
          <button
            className="icon-btn small"
            onClick={() => setUserPaused((value) => !value)}
            aria-label={userPaused ? t("home.spotlightPlay") : t("home.spotlightPause")}
            aria-pressed={userPaused}
          >
            <Icon name={userPaused ? "play" : "pause"} size={14} />
          </button>
        </div>
        <Link to={`/fit?preset=${preset.id}`} className="text-link hero-card-cta">
          {t("home.spotlightCta")}{" "}
          <Icon name={locale === "ar" ? "arrowLeft" : "arrowRight"} size={13} />
        </Link>
      </div>
    </aside>
  );
}
