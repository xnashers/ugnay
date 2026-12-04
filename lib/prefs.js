"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { play, setSfxEnabled } from "./sfx";

const Ctx = createContext({ dark: false, toggleTheme() {}, sound: true, toggleSound() {} });
export const usePrefs = () => useContext(Ctx);

const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };

export function PrefsProvider({ children }) {
  // The <html> class is set before first paint by the inline script in app/layout.js; mirror it here.
  const [dark, setDark] = useState(false);
  const [sound, setSound] = useState(true);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
    const s = read("ugnay-sound") !== "off";
    setSound(s); setSfxEnabled(s);
  }, []);

  const toggleTheme = useCallback(() => {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    write("ugnay-theme", next ? "dark" : "light");
    setDark(next);
    play("toggle");
  }, []);

  const toggleSound = useCallback(() => {
    setSound((cur) => {
      const next = !cur;
      write("ugnay-sound", next ? "on" : "off");
      setSfxEnabled(next);
      if (next) play("toggle");
      return next;
    });
  }, []);

  return <Ctx.Provider value={{ dark, toggleTheme, sound, toggleSound }}>{children}</Ctx.Provider>;
}
