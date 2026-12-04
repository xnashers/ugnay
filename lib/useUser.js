"use client";
import { useEffect, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "./firebase";

// One shared listener per user id, so a feed of 50 posts doesn't open 50 listeners.
const cache = new Map();
export function useUser(uid) {
  const [u, setU] = useState(() => cache.get(uid)?.data ?? null);
  useEffect(() => {
    if (!uid) return;
    let e = cache.get(uid);
    if (!e) {
      e = { data: null, subs: new Set() };
      e.unsub = onSnapshot(doc(db, "users", uid), (s) => {
        e.data = s.exists() ? { id: s.id, ...s.data() } : null;
        e.subs.forEach((f) => f(e.data));
      }, () => {});
      cache.set(uid, e);
    }
    e.subs.add(setU);
    setU(e.data);
    return () => { e.subs.delete(setU); if (!e.subs.size) { e.unsub(); cache.delete(uid); } };
  }, [uid]);
  return u;
}
