import { useEffect, useState, type AnchorHTMLAttributes, type ReactNode } from "react";

export interface Route {
  path: string;
  query: URLSearchParams;
  full: string;
}

function parseHash(): Route {
  const raw = window.location.hash.replace(/^#/, "") || "/";
  const [pathPart, queryPart] = raw.split("?");
  let path = pathPart.startsWith("/") ? pathPart : `/${pathPart}`;
  if (path.length > 1) path = path.replace(/\/+$/, "");
  return { path: path || "/", query: new URLSearchParams(queryPart || ""), full: raw };
}

export function navigate(to: string): void {
  const next = to.startsWith("/") ? to : `/${to}`;
  window.location.hash = next;
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(parseHash);

  useEffect(() => {
    const onHash = () => {
      setRoute(parseHash());
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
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
      href={`#${to.startsWith("/") ? to : `/${to}`}`}
      onClick={(event) => {
        onClick?.(event);
      }}
      {...rest}
    >
      {children}
    </a>
  );
}
