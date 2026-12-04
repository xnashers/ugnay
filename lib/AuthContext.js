"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc, setDoc, updateDoc, onSnapshot, serverTimestamp } from "firebase/firestore";
import { auth, db } from "./firebase";

const Ctx = createContext({ user: null, profile: null, loading: true });
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => onAuthStateChanged(auth, async (u) => {
    setUser(u);
    if (!u) { setProfile(null); setLoading(false); return; }
    const ref = doc(db, "users", u.uid);
    try {
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        const name = u.displayName || u.email?.split("@")[0] || "New user";
        await setDoc(ref, { name, nameLower: name.toLowerCase(), bio: "", location: "", work: "", photoURL: "", coverURL: "", lastSeen: serverTimestamp(), createdAt: serverTimestamp() }, { merge: true });
      }
    } catch (e) { console.error(e); }
    setLoading(false);
  }), []);

  // own profile + presence heartbeat
  useEffect(() => {
    if (!user) return;
    const ref = doc(db, "users", user.uid);
    const unsub = onSnapshot(ref, (s) => setProfile(s.exists() ? { id: s.id, ...s.data() } : null));
    const beat = () => { if (document.visibilityState === "visible") updateDoc(ref, { lastSeen: serverTimestamp() }).catch(() => {}); };
    beat();
    const t = setInterval(beat, 45000);
    document.addEventListener("visibilitychange", beat);
    return () => { unsub(); clearInterval(t); document.removeEventListener("visibilitychange", beat); };
  }, [user]);

  return <Ctx.Provider value={{ user, profile, loading }}>{children}</Ctx.Provider>;
}
