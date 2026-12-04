"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useAuth } from "@/lib/AuthContext";
import { NotifyProvider, useNotify } from "@/lib/NotifyContext";
import { usePrefs } from "@/lib/prefs";
import { useUser } from "@/lib/useUser";
import { timeAgo } from "@/lib/utils";
import Avatar from "./Avatar";
import Icon from "./Icon";
import Logo from "./Logo";

const NAV = [["/", "home", "Home"], ["/messages", "chat", "Messages"], ["/friends", "users", "Friends"], ["/profile", "user", "Profile"]];
const cap = (n) => (n > 9 ? "9+" : n);

// Icon with a red unread badge (used for the Messages nav item)
function NavIcon({ icon, badge, className }) {
  return (
    <span className="relative inline-flex">
      <Icon n={icon} className={className} />
      {badge > 0 && <span className="badge badge-pulse absolute -top-2 -right-2.5">{cap(badge)}</span>}
    </span>
  );
}

function BellRow({ chat, me, onGo }) {
  const oid = chat.members.find((x) => x !== me);
  const u = useUser(oid);
  return (
    <Link href={`/messages?chat=${oid}`} onClick={onGo} className="flex items-center gap-3 px-3 py-2.5 hover:bg-gray-100/70">
      <Avatar u={u} size={36} />
      <div className="min-w-0 flex-1">
        <div className="text-sm font-semibold truncate">{u?.name || "…"}</div>
        <div className="text-xs text-gray-500 truncate">{chat.lastMessage}</div>
      </div>
      <div className="flex flex-col items-end gap-1"><span className="text-[10px] text-gray-400">{timeAgo(chat.updatedAt)}</span><span className="unread-dot" /></div>
    </Link>
  );
}

function Bell({ me }) {
  const { unreadChats, unreadCount } = useNotify();
  const [open, setOpen] = useState(false);
  const [perm, setPerm] = useState("unsupported");
  const box = useRef();
  useEffect(() => { if (typeof Notification !== "undefined") setPerm(Notification.permission); }, [open]);
  useEffect(() => {
    if (!open) return;
    const off = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    document.addEventListener("pointerdown", off);
    return () => document.removeEventListener("pointerdown", off);
  }, [open]);

  return (
    <div className="relative" ref={box}>
      <button onClick={() => setOpen(!open)} aria-label="Notifications" className="icon-btn"><Icon n="bell" className="w-[18px] h-[18px]" />
        {unreadCount > 0 && <span className="badge badge-pulse absolute -top-1.5 -right-1.5">{cap(unreadCount)}</span>}
      </button>
      {open && (
        <div className="panel animate-pop-in absolute right-0 mt-2 w-80 max-w-[calc(100vw-1.5rem)] rounded-2xl overflow-hidden !bg-white/95 origin-top-right">
          <div className="flex items-center justify-between px-3 py-2.5 border-b"><span className="eyebrow">Notifications</span>{unreadCount > 0 && <span className="text-xs text-gray-500">{unreadCount} unread</span>}</div>
          <div className="max-h-80 overflow-y-auto">
            {unreadChats.map((c) => <BellRow key={c.id} chat={c} me={me} onGo={() => setOpen(false)} />)}
            {!unreadChats.length && <p className="px-4 py-6 text-center text-sm text-gray-500">You're all caught up ✨</p>}
          </div>
          {perm === "default" && (
            <button onClick={() => Notification.requestPermission().then(setPerm)} className="w-full text-left px-3 py-2.5 text-xs font-medium text-blue-600 border-t hover:bg-gray-100/70">Turn on desktop alerts for new messages</button>
          )}
          {perm === "denied" && <p className="px-3 py-2.5 text-[11px] text-gray-500 border-t">Desktop alerts are blocked in your browser settings.</p>}
        </div>
      )}
    </div>
  );
}

function Shell({ children }) {
  const { user, profile } = useAuth();
  const { unreadCount } = useNotify();
  const { dark, toggleTheme, sound, toggleSound } = usePrefs();
  const router = useRouter();
  const path = (usePathname() || "/").replace(/\/$/, "") || "/";
  const [q, setQ] = useState("");
  const active = (h) => (h === "/" ? path === "/" : path.startsWith(h));

  return (
    <div className="min-h-screen">
      <header className="glass-bar neon-line-b fixed top-0 inset-x-0 h-14 border-b z-30 flex items-center gap-3 px-3 sm:px-4">
        <Link href="/" aria-label="UGNAY home"><Logo size={32} className="[&_.wordmark]:hidden sm:[&_.wordmark]:inline" /></Link>
        <form onSubmit={(e) => { e.preventDefault(); router.push(`/friends?tab=find&q=${encodeURIComponent(q)}`); }} className="flex-1 max-w-md mx-auto relative min-w-0">
          <Icon n="search" className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search people" className="w-full bg-gray-100/80 border border-transparent focus:border-[rgb(var(--neon)/0.5)] rounded-full pl-9 pr-4 py-2 text-sm outline-none focus:ring-2 ring-blue-200" />
        </form>
        <button onClick={toggleSound} aria-label={sound ? "Mute sounds" : "Unmute sounds"} title={sound ? "Sounds on" : "Sounds off"} data-sfx="none" className="icon-btn hidden sm:grid"><Icon n={sound ? "volume" : "mute"} className="w-[18px] h-[18px]" /></button>
        <button onClick={toggleTheme} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} title={dark ? "Light mode" : "Dark mode"} data-sfx="none" className="icon-btn">
          <span key={dark ? "sun" : "moon"} className="theme-spin grid"><Icon n={dark ? "sun" : "moon"} className="w-[18px] h-[18px]" /></span>
        </button>
        <Bell me={user.uid} />
        <Link href="/profile" className="rounded-full ring-2 ring-[rgb(var(--neon)/0.45)] shadow-[0_0_14px_-2px_rgb(var(--neon)/0.6)]"><Avatar u={profile} size={32} /></Link>
      </header>

      <aside className="glass-bar neon-line-r hidden md:flex fixed top-14 bottom-0 left-0 md:w-16 lg:w-60 border-r flex-col p-2 gap-1 z-20">
        {NAV.map(([h, i, l]) => (
          <Link key={h} href={h} className={`group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium ${active(h) ? "bg-blue-50 text-blue-600 shadow-[inset_0_0_0_1px_rgb(var(--neon)/0.3),0_0_18px_-6px_rgb(var(--neon)/0.7)]" : "text-gray-600 hover:bg-gray-100/80 hover:translate-x-0.5"}`}>
            {active(h) && <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-[rgb(var(--neon))] shadow-[0_0_10px_rgb(var(--neon))]" />}
            <NavIcon icon={i} badge={h === "/messages" ? unreadCount : 0} />
            <span className="hidden lg:inline">{l}</span>
            {h === "/messages" && unreadCount > 0 && <span className="hidden lg:inline ml-auto text-[11px] font-semibold text-[#ff3b5c]">{unreadCount} new</span>}
          </Link>
        ))}
        <button onClick={() => signOut(auth)} className="mt-auto flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-100/80">
          <Icon n="logout" /><span className="hidden lg:inline">Log out</span>
        </button>
      </aside>

      <nav className="glass-bar neon-line-t md:hidden fixed bottom-0 inset-x-0 h-14 border-t z-30 flex">
        {NAV.map(([h, i, l]) => (
          <Link key={h} href={h} aria-label={l} className={`flex-1 flex items-center justify-center ${active(h) ? "text-blue-600 drop-shadow-[0_0_8px_rgb(var(--neon)/0.9)]" : "text-gray-500"}`}>
            <NavIcon icon={i} badge={h === "/messages" ? unreadCount : 0} className="w-6 h-6" />
          </Link>
        ))}
      </nav>

      <main className="pt-14 pb-14 md:pb-0 md:pl-16 lg:pl-60">
        <Suspense fallback={null}><div key={path} className="animate-fade-up">{children}</div></Suspense>
      </main>
    </div>
  );
}

export default function AppShell({ children }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  useEffect(() => { if (!loading && !user) router.replace("/login"); }, [loading, user, router]);
  if (loading || !user) {
    return (
      <div className="min-h-screen grid place-items-center">
        <div className="flex flex-col items-center gap-4 animate-pop-in"><Logo size={64} word={false} className="animate-pulse" /><span className="wordmark text-xl">UGNAY</span></div>
      </div>
    );
  }
  return <NotifyProvider><Shell>{children}</Shell></NotifyProvider>;
}
