import { useEffect, useState, type AnchorHTMLAttributes, type ReactNode } from "react";

export interface Route {
  path: string;
  query: URLSearchParams;
  full: string;
}

/*
 * The web build uses real paths (/agents) so search engines can index each
 * section. Packages and the Android shell are served from a root origin too,
 * so the only special case is Vite's relative base "./": it maps to "/".
 */
const rawBase = import.meta.env.BASE_URL || "/";
export const BASE_PATH =
  rawBase === "./" || rawBase === "" ? "/" : rawBase.endsWith("/") ? rawBase : `${rawBase}/`;

const ROUTE_EVENT = "aiwatch:route";

function normalizePath(path: string): string {
  let next = path.startsWith("/") ? path : `/${path}`;
  if (next === "/index.html") next = "/";
  if (next.length > 1) next = next.replace(/\/+$/, "");
  return next || "/";
}

function stripBase(pathname: string): string {
  if (BASE_PATH === "/") return pathname;
  const base = BASE_PATH.replace(/\/$/, "");
  if (pathname === base) return "/";
  return pathname.startsWith(BASE_PATH) ? pathname.slice(base.length) : pathname;
}

function parseLocation(): Route {
  const search = window.location.search;
  const [pathPart, queryPart] = `${stripBase(window.location.pathname)}${search}`.split("?");
  const path = normalizePath(pathPart);
  return {
    path,
    query: new URLSearchParams(queryPart || ""),
    full: `${path}${search}`,
  };
}

/** Path for a route, including the deployment base (for example /aiwatch/). */
export function toUrl(to: string): string {
  const next = to.startsWith("/") ? to : `/${to}`;
  return `${BASE_PATH}${next.slice(1)}`;
}

/** Absolute URL for sharing; works on the web and in packaged builds. */
export function absoluteUrl(to: string): string {
  return new URL(toUrl(to), window.location.origin).href;
}

export function navigate(to: string): void {
  const next = to.startsWith("/") ? to : `/${to}`;
  if (`${window.location.pathname}${window.location.search}` === toUrl(next)) return;
  window.history.pushState({}, "", toUrl(next));
  window.dispatchEvent(new Event(ROUTE_EVENT));
  window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
}

/** Update query parameters in place (for shareable filter state) without scrolling. */
export function setQueryParams(patch: Record<string, string | null>): void {
  const params = new URLSearchParams(window.location.search);
  for (const [key, value] of Object.entries(patch)) {
    if (value === null || value === "") params.delete(key);
    else params.set(key, value);
  }
  const qs = params.toString();
  const next = `${window.location.pathname}${qs ? `?${qs}` : ""}`;
  if (`${window.location.pathname}${window.location.search}` === next) return;
  window.history.replaceState({}, "", next);
  window.dispatchEvent(new Event(ROUTE_EVENT));
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => {
    // Links from the hash-routing releases keep working: rewrite once.
    if (window.location.hash.startsWith("#/")) {
      const next = window.location.hash.slice(1);
      window.history.replaceState({}, "", toUrl(next));
    }
    return parseLocation();
  });

  useEffect(() => {
    const update = () => setRoute(parseLocation());
    const onPop = () => {
      update();
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    };
    window.addEventListener("popstate", onPop);
    window.addEventListener(ROUTE_EVENT, update);
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener(ROUTE_EVENT, update);
    };
  }, []);

  return route;
}

interface LinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
  to: string;
  children: ReactNode;
}

export function Link({ to, children, onClick, ...rest }: LinkProps) {
  return (
    <a
      href={toUrl(to)}
      {...rest}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        if (event.button !== 0) return;
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        if (rest.target && rest.target !== "_self") return;
        if (rest.download !== undefined) return;
        event.preventDefault();
        navigate(to);
      }}
    >
      {children}
    </a>
  );
}
