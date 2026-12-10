import { useEffect, useRef } from "react";
import { NavLink, Outlet, useLocation } from "react-router";
import { useActiveSkin } from "../hooks/useActiveSkin";
import { SkinNotice } from "./SkinNotice";
import { ThemeSwitch } from "./ThemeSwitch";

export function Layout() {
  const { cssVars } = useActiveSkin();
  const { pathname } = useLocation();
  const previousPathname = useRef(pathname);

  useEffect(() => {
    if (previousPathname.current === pathname) return;
    previousPathname.current = pathname;
    document.querySelector("h1")?.focus();
  }, [pathname]);

  return (
    <main className="app" style={cssVars}>
      <nav className="main-nav" aria-label="Разделы">
        <NavLink to="/" end>
          Игра
        </NavLink>
        <NavLink to="/palettes">Палитры</NavLink>
        <ThemeSwitch />
      </nav>
      <SkinNotice />
      <Outlet />
    </main>
  );
}
