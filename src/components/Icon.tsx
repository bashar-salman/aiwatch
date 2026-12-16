import type { SVGProps } from "react";

export type IconName =
  | "logo"
  | "home"
  | "models"
  | "cpu"
  | "layers"
  | "sparkles"
  | "search"
  | "sun"
  | "moon"
  | "menu"
  | "close"
  | "arrowRight"
  | "arrowLeft"
  | "arrowUpRight"
  | "check"
  | "copy"
  | "download"
  | "external"
  | "alert"
  | "bell"
  | "github"
  | "mail"
  | "book"
  | "globe"
  | "sliders"
  | "chart"
  | "shield"
  | "zap"
  | "memory"
  | "filter"
  | "star"
  | "trash"
  | "plus"
  | "minus"
  | "info"
  | "compare"
  | "eye"
  | "clock"
  | "pin"
  | "refresh"
  | "settings"
  | "checkCircle"
  | "database"
  | "share"
  | "monitor"
  | "phone"
  | "server"
  | "wifiOff"
  | "pause"
  | "play";

const paths: Record<IconName, string> = {
  logo: "M12 2.2 3.2 7v10L12 21.8 20.8 17V7L12 2.2Zm0 3.1 6.1 3.4v6.6L12 18.7l-6.1-3.4V8.7L12 5.3Zm-1.1 3.2v3.4H7.5v2.2h3.4v3.4h2.2v-3.4h3.4v-2.2h-3.4V8.5h-2.2Z",
  home: "M3 10.6 12 3l9 7.6V21h-6v-6H9v6H3V10.6Z",
  models:
    "M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15.5A2.5 2.5 0 0 0 17.5 16H4V5.5Zm0 12.5h13.5A2.5 2.5 0 0 1 20 20.5V21H6.5A2.5 2.5 0 0 1 4 18.5V18Z",
  cpu: "M6 6h12v12H6V6Zm-2 2H2v2h2v2H2v2h2v2H2v2h4v2h2v-2h2v2h2v-2h2v2h2v-2h4v-2h-2v-2h2v-2h-2v-2h2V8h-4V6h-2v2h-2V6H8v2H6V6Zm5 3h6v6h-6v-6Z",
  layers:
    "m12 2 9.5 5L12 12 2.5 7 12 2Zm0 12.4L21.5 9.3 23 10l-11 6-11-6 1.5-.7 9.5 5.1ZM12 17l9.5-5.1 1.5.7-11 6-11-6 1.5-.7L12 17Z",
  sparkles:
    "m12 2 1.8 5.2L19 9l-5.2 1.8L12 16l-1.8-5.2L5 9l5.2-1.8L12 2Zm6 11 .9 2.6L21.5 17l-2.6.9L18 20.5l-.9-2.6L14.5 17l2.6-.9L18 13Zm-12 1 .7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2Z",
  search:
    "M10.5 3a7.5 7.5 0 1 0 4.7 13.3l5 5 1.4-1.4-5-5A7.5 7.5 0 0 0 10.5 3Zm0 2a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11Z",
  sun: "M12 17a5 5 0 1 1 0-10 5 5 0 0 1 0 10Zm0-15v3m0 14v3M2 12h3m14 0h3M4.9 4.9l2.1 2.1m10 10 2.1 2.1m0-14.2-2.1 2.1m-10 10-2.1 2.1",
  moon: "M20.7 14.3A8.6 8.6 0 0 1 9.7 3.3 8.6 8.6 0 1 0 20.7 14.3Z",
  menu: "M3 6h18v2H3V6Zm0 5h18v2H3v-2Zm0 5h18v2H3v-2Z",
  close:
    "M5.4 4 4 5.4 10.6 12 4 18.6 5.4 20 12 13.4 18.6 20 20 18.6 13.4 12 20 5.4 18.6 4 12 10.6 5.4 4Z",
  arrowRight: "M13.2 5.3 11.8 6.7l4.3 4.3H3v2h13.1l-4.3 4.3 1.4 1.4L20 12l-6.8-6.7Z",
  arrowLeft: "M10.8 5.3 12.2 6.7 7.9 11H21v2H7.9l4.3 4.3-1.4 1.4L4 12l6.8-6.7Z",
  arrowUpRight: "M8 6h10v10h-2V9.4l-9.3 9.3-1.4-1.4L14.6 8H8V6Z",
  check: "M9.2 16.2 4.8 11.8l-1.4 1.4 5.8 5.8L20.6 7.6l-1.4-1.4-10 10Z",
  copy: "M8 3h11v14h-3v3H5V6h3V3Zm2 2v12h6V5H10ZM7 8H7v10h7v-1H7V8Z",
  download: "M11 3h2v9.2l3.3-3.3 1.4 1.4L12 16l-5.7-5.7 1.4-1.4 3.3 3.3V3ZM4 18h16v2H4v-2Z",
  external: "M14 3h7v7h-2V6.4l-8.3 8.3-1.4-1.4L17.6 5H14V3ZM4 5h6v2H6v11h11v-4h2v6H4V5Z",
  alert: "M12 2 1.5 21h21L12 2Zm-1 6h2v7h-2V8Zm0 9h2v2h-2v-2Z",
  bell: "M12 2a6 6 0 0 0-6 6v5l-2 2v1h5a3 3 0 0 0 6 0h5v-1l-2-2V8a6 6 0 0 0-6-6Zm-1 16h2a1 1 0 0 1-2 0Z",
  github:
    "M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.8c-2.8.6-3.4-1.2-3.4-1.2-.5-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.6.4-1.1.6-1.3-2.2-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.8 1a9.7 9.7 0 0 1 5 0c1.9-1.3 2.8-1 2.8-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.9-2.3 4.7-4.6 5 .4.3.7 1 .7 2v3c0 .3.2.6.7.5A10 10 0 0 0 12 2Z",
  mail: "M3 5h18v14H3V5Zm2 2v.4l7 4.7 7-4.7V7H5Zm14 3-7 4.6L5 10v7h14v-7Z",
  book: "M4 3h7a3 3 0 0 1 3 3v15a3 3 0 0 0-3-3H4V3Zm16 0h-4a3 3 0 0 0-2 .8A3 3 0 0 1 15 6v15a3 3 0 0 1 3-3h2V3Z",
  globe:
    "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm6.9 7h-3a15 15 0 0 0-1.3-4.4A8 8 0 0 1 18.9 9ZM12 4.1c.8 1.1 1.6 2.9 2.1 4.9h-4.2c.5-2 1.3-3.8 2.1-4.9ZM4.3 13a8 8 0 0 1 0-2h3.4a17 17 0 0 0 0 2H4.3Zm.8 2h3a15 15 0 0 0 1.3 4.4A8 8 0 0 1 5.1 15Zm3-6h-3a8 8 0 0 1 4.3-4.4A15 15 0 0 0 8.1 9Zm3.9 11c-.8-1.1-1.6-2.9-2.1-4.9h4.2c-.5 2-1.3 3.8-2.1 4.9Zm2.5-6.9H9.5a15 15 0 0 1 0-2h5a15 15 0 0 1 0 2Zm.1 6.3a15 15 0 0 0 1.3-4.4h3a8 8 0 0 1-4.3 4.4Zm1.7-6.3a17 17 0 0 0 0-2h3.4a8 8 0 0 1 0 2h-3.4Z",
  sliders:
    "M4 6h9v2H4V6Zm12 0h4v2h-4V6ZM4 16h4v2H4v-2Zm7 0h9v2h-9v-2ZM8 3h2v8H8V3Zm7 10h2v8h-2v-8Z",
  chart: "M4 20V4h2v14h14v2H4Zm4-3v-5h3v5H8Zm5 0V7h3v10h-3Zm5 0v-7h3v7h-3Z",
  shield:
    "M12 2 4 5v6c0 5 3.4 9.3 8 11 4.6-1.7 8-6 8-11V5l-8-3Zm0 2.2 6 2.2v4.6c0 4-2.5 7.5-6 9-3.5-1.5-6-5-6-9V6.4l6-2.2Zm-1 4.3v4H8v2h3v3h2v-3h3v-2h-3v-4h-2Z",
  zap: "M13 2 3 14h7l-1 8 11-13h-7l0-7Z",
  memory:
    "M5 6h14v12H5V6Zm2 2v8h10V8H7Zm2 2h2v2H9v-2Zm4 0h2v2h-2v-2ZM3 9h2v2H3V9Zm16 0h2v2h-2V9ZM3 13h2v2H3v-2Zm16 0h2v2h-2v-2Z",
  filter: "M3 5h18v2H3V5Zm3 6h12v2H6v-2Zm3 6h6v2H9v-2Z",
  star: "m12 2 3 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.9 21l1.2-6.8-5-4.9 6.9-1L12 2Z",
  trash: "M9 3h6l1 2h4v2H4V5h4l1-2ZM6 8h12l-1 13H7L6 8Zm3 2v9h2v-9H9Zm4 0v9h2v-9h-2Z",
  plus: "M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6V5Z",
  minus: "M5 11h14v2H5v-2Z",
  info: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-1 5h2v2h-2V7Zm0 4h2v6h-2v-6Z",
  compare: "M12 3 3 7.5V9h7v11h2V9h7V7.5L12 3ZM4 12h2v7H4v-7Zm14 0h2v7h-2v-7Z",
  eye: "M12 5c5 0 9 4.5 10 7-1 2.5-5 7-10 7S3 14.5 2 12c1-2.5 5-7 10-7Zm0 2c-3.4 0-6.4 2.8-7.7 5C5.6 14.2 8.6 17 12 17s6.4-2.8 7.7-5C18.4 9.8 15.4 7 12 7Zm0 1.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7Z",
  clock:
    "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 2a8 8 0 1 1 0 16 8 8 0 0 1 0-16Zm-1 3v6l5 3 .9-1.6-3.9-2.3V7h-2Z",
  pin: "M14 2 22 10l-2 2-1-1-3 3 1 4-2 2-4-4-5 5-1.4-1.4 5-5-4-4 2-2 4 1 3-3-1-1 2-2Z",
  refresh: "M12 4V1L7 6l5 5V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-8Z",
  settings:
    "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0 2a2 2 0 1 1 0 4 2 2 0 0 1 0-4Zm-1.2-8h2.4l.5 2.6c.5.1 1 .3 1.4.5l2.1-1.5 1.7 1.7-1.5 2.1c.2.4.4.9.5 1.4l2.6.5v2.4l-2.6.5c-.1.5-.3 1-.5 1.4l1.5 2.1-1.7 1.7-2.1-1.5c-.4.2-.9.4-1.4.5l-.5 2.6h-2.4l-.5-2.6c-.5-.1-1-.3-1.4-.5l-2.1 1.5-1.7-1.7 1.5-2.1c-.2-.4-.4-.9-.5-1.4L2 13.2v-2.4l2.6-.5c.1-.5.3-1 .5-1.4L3.6 6.8l1.7-1.7 2.1 1.5c.4-.2.9-.4 1.4-.5L10.8 2Z",
  checkCircle:
    "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-1.2 15L5.6 11.8l1.4-1.4 3.8 3.8 6.2-6.2 1.4 1.4-7.6 7.6Z",
  database:
    "M12 2c-4.4 0-8 1.6-8 3.5v13C4 20.4 7.6 22 12 22s8-1.6 8-3.5v-13C20 3.6 16.4 2 12 2Zm0 2c3.9 0 6 1.2 6 1.5S15.9 7 12 7 6 5.8 6 5.5 8.1 4 12 4ZM6 8.5c1.3.9 3.4 1.5 6 1.5s4.7-.6 6-1.5v3c0 .3-2.1 1.5-6 1.5s-6-1.2-6-1.5v-3Zm0 6c1.3.9 3.4 1.5 6 1.5s4.7-.6 6-1.5v3.5c0 .3-2.1 1.5-6 1.5s-6-1.2-6-1.5V14.5Z",
  share: "M14 3h7v7h-2V6.4l-8.3 8.3-1.4-1.4L17.6 5H14V3ZM5 5h6v2H7v10h10v-4h2v6H5V5Z",
  monitor: "M3 4h18v12H3V4Zm2 2v8h14V6H5Zm3 12h8v2H8v-2Z",
  phone: "M7 2h10v20H7V2Zm2 2v15h6V4H9Zm2 16h2v1h-2v-1Z",
  server: "M4 3h16v7H4V3Zm2 2v3h3V5H6Zm5 0v3h7V5h-7ZM4 14h16v7H4v-7Zm2 2v3h3v-3H6Zm5 0v3h7v-3h-7Z",
  pause: "M8 5h3v14H8V5Zm5 0h3v14h-3V5Z",
  play: "M8 5v14l11-7L8 5Z",
  wifiOff:
    "M3.3 2 2 3.3l3.1 3.1c-1.7.9-3.2 2.1-4.4 3.5l1.5 1.5a12.4 12.4 0 0 1 4.4-3.3l2 2A9.4 9.4 0 0 0 6.4 12L7.9 13.5a7.2 7.2 0 0 1 3.2-2.5l1.9 1.9A5 5 0 0 0 10 15l2 2 2-2 5.7 5.7 1.3-1.3L3.3 2Zm6.4 11.6a2.5 2.5 0 0 0-1.7 4.2L12 22l4-4.2a2.5 2.5 0 0 0-1.7-4.2 2.5 2.5 0 0 0-2.3 1.2 2.5 2.5 0 0 0-2.3-1.2Z",
};

interface IconProps extends SVGProps<SVGSVGElement> {
  name: IconName;
  size?: number;
}

export function Icon({ name, size = 20, ...rest }: IconProps) {
  const isStroke = ["sun", "moon"].includes(name);
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={isStroke ? "none" : "currentColor"}
      stroke={isStroke ? "currentColor" : "none"}
      strokeWidth={isStroke ? 1.6 : undefined}
      strokeLinecap={isStroke ? "round" : undefined}
      aria-hidden="true"
      focusable="false"
      data-icon={name}
      {...rest}
    >
      <path d={paths[name]} />
    </svg>
  );
}
