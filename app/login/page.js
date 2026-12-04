"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signInWithPopup, GoogleAuthProvider, updateProfile } from "firebase/auth";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { useAuth } from "@/lib/AuthContext";
import { usePrefs } from "@/lib/prefs";
import Logo from "@/components/Logo";
import Icon from "@/components/Icon";

export default function Login() {
  const { user } = useAuth();
  const router = useRouter();
  const { dark, toggleTheme } = usePrefs();
  const [mode, setMode] = useState("in");
  const [f, setF] = useState({ name: "", email: "", password: "" });
  const [err, setErr] = useState("");
  useEffect(() => { if (user) router.replace("/"); }, [user, router]);

  const submit = async (e) => {
    e.preventDefault(); setErr("");
    try {
      if (mode === "in") await signInWithEmailAndPassword(auth, f.email, f.password);
      else {
        const c = await createUserWithEmailAndPassword(auth, f.email, f.password);
        await updateProfile(c.user, { displayName: f.name });
        await setDoc(doc(db, "users", c.user.uid), { name: f.name, nameLower: f.name.toLowerCase(), bio: "", location: "", work: "", photoURL: "", coverURL: "", lastSeen: serverTimestamp(), createdAt: serverTimestamp() }, { merge: true });
      }
    } catch (e) { setErr(e.message.replace("Firebase: ", "")); }
  };
  const google = () => signInWithPopup(auth, new GoogleAuthProvider()).catch((e) => setErr(e.message.replace("Firebase: ", "")));
  const inp = "w-full bg-gray-100/80 rounded-lg px-4 py-2.5 text-sm outline-none focus:ring-2 ring-blue-200";

  return (
    <div className="min-h-screen grid place-items-center p-4">
      <button onClick={toggleTheme} data-sfx="none" aria-label="Toggle dark mode" className="icon-btn fixed top-4 right-4"><Icon n={dark ? "sun" : "moon"} className="w-[18px] h-[18px]" /></button>
      <div className="panel animate-pop-in w-full max-w-sm rounded-2xl p-8">
        <div className="flex flex-col items-center gap-3"><Logo size={72} word={false} /><h1 className="wordmark text-3xl">UGNAY</h1></div>
        <p className="eyebrow text-center mt-3 mb-6">Connect with people that matter</p>
        <form onSubmit={submit} className="space-y-3">
          {mode === "up" && <input required placeholder="Full name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className={inp} />}
          <input required type="email" placeholder="Email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} className={inp} />
          <input required type="password" minLength={6} placeholder="Password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} className={inp} />
          {err && <p className="text-xs text-red-600">{err}</p>}
          <button className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 rounded-lg text-sm">{mode === "in" ? "Log in" : "Create account"}</button>
        </form>
        <button onClick={google} className="w-full mt-3 border py-2.5 rounded-lg text-sm hover:bg-gray-50">Continue with Google</button>
        <p className="text-center text-sm text-gray-500 mt-5">
          {mode === "in" ? "New to UGNAY?" : "Already have an account?"}{" "}
          <button onClick={() => setMode(mode === "in" ? "up" : "in")} className="text-blue-600 font-medium">{mode === "in" ? "Sign up" : "Log in"}</button>
        </p>
      </div>
    </div>
  );
}
