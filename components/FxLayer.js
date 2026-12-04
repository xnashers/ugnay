"use client";
import { useEffect } from "react";
import { play } from "@/lib/sfx";

const INTERACTIVE = 'button, a[href], [role="button"], summary, label[for], input[type="file"]';

// Global click feedback: a neon ripple at the pointer + a soft "tick" sound.
// Opt out per element with data-sfx="none", or pick another sound with data-sfx="send" etc.
export default function FxLayer() {
  useEffect(() => {
    const onDown = (e) => {
      const el = e.target instanceof Element ? e.target.closest(INTERACTIVE) : null;
      if (!el || el.disabled || el.getAttribute("aria-disabled") === "true") return;
      const kind = el.dataset.sfx || "click";
      if (kind !== "none") play(kind);
      const r = document.createElement("span");
      r.className = "fx-ripple";
      r.style.left = e.clientX + "px";
      r.style.top = e.clientY + "px";
      r.addEventListener("animationend", () => r.remove());
      document.body.appendChild(r);
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, []);
  return null;
}
