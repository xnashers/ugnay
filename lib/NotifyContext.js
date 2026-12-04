"use client";
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { collection, doc, getDoc, onSnapshot, query, where } from "firebase/firestore";
import { db } from "./firebase";
import { useAuth } from "./AuthContext";
import { useUser } from "./useUser";
import { isUnread, toMs, tsMs } from "./utils";
import { play } from "./sfx";
import Avatar from "@/components/Avatar";

const Ctx = createContext({ chats: [], unreadChats: [], unreadCount: 0 });
export const useNotify = () => useContext(Ctx);

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

// Is the user looking at this conversation right now?
function viewing(otherId) {
  if (typeof window === "undefined" || document.visibilityState !== "visible") return false;
  const onMessages = /\/messages\/?$/.test(window.location.pathname);
  return onMessages && new URLSearchParams(window.location.search).get("chat") === otherId;
}

function Toast({ t, onOpen, onClose }) {
  const u = useUser(t.from);
  return (
    <div role="status" className="panel animate-toast-in pointer-events-auto w-80 max-w-[calc(100vw-2rem)] rounded-2xl p-3 flex items-center gap-3 cursor-pointer" onClick={() => onOpen(t)} data-sfx="none">
      <span className="relative"><Avatar u={u} size={42} /><span className="unread-dot absolute -top-0.5 -right-0.5" /></span>
      <div className="min-w-0 flex-1">
        <div className="eyebrow !text-[#ff3b5c]">New message</div>
        <div className="text-sm font-semibold truncate">{u?.name || "Someone"}</div>
        <div className="text-xs text-gray-500 truncate">{t.text}</div>
      </div>
      <button aria-label="Dismiss" onClick={(e) => { e.stopPropagation(); onClose(t.id); }} className="text-gray-400 hover:text-gray-700 text-sm px-1">✕</button>
    </div>
  );
}

export function NotifyProvider({ children }) {
  const { user } = useAuth();
  const router = useRouter();
  const me = user?.uid;
  const [chats, setChats] = useState([]);
  const [toasts, setToasts] = useState([]);
  const seen = useRef(null); // chatId -> last updatedAt we have already handled

  useEffect(() => {
    if (!me) return;
    seen.current = null;
    return onSnapshot(query(collection(db, "chats"), where("members", "array-contains", me)), (s) => {
      const list = s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => toMs(b.updatedAt) - toMs(a.updatedAt));
      setChats(list);

      const first = seen.current === null;
      if (first) seen.current = new Map();
      for (const c of list) {
        const ms = tsMs(c.updatedAt);
        const prev = seen.current.get(c.id) || 0;
        if (ms > prev) seen.current.set(c.id, ms);
        if (first || ms <= prev || !isUnread(c, me)) continue; // only genuinely new incoming messages
        const from = c.members.find((x) => x !== me);
        const here = viewing(from);
        play("receive");
        if (here) continue;
        const id = `${c.id}-${ms}`;
        setToasts((t) => [...t.filter((x) => x.id !== id), { id, from, text: c.lastMessage }].slice(-3));
        setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 6000);
        if (typeof Notification !== "undefined" && Notification.permission === "granted" && document.visibilityState !== "visible") {
          getDoc(doc(db, "users", from)).then((u) => {
            const n = new Notification(u.data()?.name || "New message", { body: c.lastMessage, icon: `${BASE}/icon-192.png`, tag: c.id });
            n.onclick = () => { window.focus(); router.push(`/messages?chat=${from}`); n.close(); };
          }).catch(() => {});
        }
      }
    }, () => {});
  }, [me, router]);

  const unreadChats = useMemo(() => chats.filter((c) => isUnread(c, me)), [chats, me]);
  const unreadCount = unreadChats.length;

  // "(2) UGNAY" in the tab title
  useEffect(() => { document.title = unreadCount ? `(${unreadCount}) UGNAY` : "UGNAY"; }, [unreadCount]);

  const open = (t) => { setToasts((x) => x.filter((y) => y.id !== t.id)); router.push(`/messages?chat=${t.from}`); };
  const close = (id) => setToasts((x) => x.filter((y) => y.id !== id));

  return (
    <Ctx.Provider value={{ chats, unreadChats, unreadCount }}>
      {children}
      <div className="fixed z-50 top-16 right-4 flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => <Toast key={t.id} t={t} onOpen={open} onClose={close} />)}
      </div>
    </Ctx.Provider>
  );
}
