"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { addDoc, collection, doc, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/lib/AuthContext";
import { useNotify } from "@/lib/NotifyContext";
import { useUser } from "@/lib/useUser";
import { chatIdFor, compressImage, isOnline, isUnread, timeAgo } from "@/lib/utils";
import { play } from "@/lib/sfx";
import Avatar from "@/components/Avatar";
import Icon from "@/components/Icon";

function ChatRow({ chat, me, active }) {
  const oid = chat.members.find((x) => x !== me);
  const u = useUser(oid);
  const unread = isUnread(chat, me);
  return (
    <Link href={`/messages?chat=${oid}`} className={`relative flex items-center gap-3 px-4 py-3 hover:bg-gray-100/70 ${active ? "bg-blue-50" : ""}`}>
      {active && <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-[rgb(var(--neon))] shadow-[0_0_10px_rgb(var(--neon))]" />}
      <Avatar u={u} size={44} dot />
      <div className="min-w-0 flex-1">
        <div className={`text-sm truncate ${unread ? "font-bold" : "font-semibold"}`}>{u?.name || "…"}</div>
        <div className={`text-xs truncate ${unread ? "text-gray-900 font-semibold" : "text-gray-500"}`}>{chat.lastFrom === me ? "You: " : ""}{chat.lastMessage}</div>
      </div>
      <div className="flex flex-col items-end gap-1.5 shrink-0">
        <span className={`text-[10px] ${unread ? "text-[#ff3b5c] font-bold" : "text-gray-400"}`}>{timeAgo(chat.updatedAt)}</span>
        {unread ? <span className="unread-dot" aria-label="Unread" /> : <span className="h-[10px]" />}
      </div>
    </Link>
  );
}

function Conversation({ otherId }) {
  const { user } = useAuth();
  const other = useUser(otherId);
  const chatId = chatIdFor(user.uid, otherId);
  const [msgs, setMsgs] = useState([]), [text, setText] = useState(""), [ready, setReady] = useState(false);
  const scroller = useRef(), fileRef = useRef();
  const pinned = useRef(true);       // is the user at the bottom? then follow new messages
  const known = useRef(new Set());   // ids already rendered, so only *new* bubbles animate
  const firstSnap = useRef(true);

  useEffect(() => onSnapshot(
    // newest 200, shown oldest → newest so the latest message is always at the bottom
    query(collection(db, "chats", chatId, "messages"), orderBy("createdAt", "desc"), limit(200)),
    (s) => {
      const list = s.docs.map((d) => ({ id: d.id, ...d.data(), fresh: !firstSnap.current && !known.current.has(d.id) })).reverse();
      list.forEach((m) => known.current.add(m.id));
      firstSnap.current = false;
      setMsgs(list); setReady(true);
    },
    () => {}), [chatId]);

  const toBottom = (smooth) => { const el = scroller.current; if (el) el.scrollTo({ top: el.scrollHeight, behavior: smooth ? "smooth" : "auto" }); };
  // Jump to the bottom when the chat opens; afterwards follow new messages only if already at the bottom (or I sent it).
  const opened = useRef(false);
  useEffect(() => {
    if (!ready) return;
    const last = msgs[msgs.length - 1];
    if (!opened.current) { opened.current = true; toBottom(false); return; }
    if (pinned.current || last?.from === user.uid) toBottom(true);
  }, [msgs, ready, user.uid]);

  const send = async (t, image = "") => {
    t = t.trim(); if (!t && !image) return;
    play("send");
    pinned.current = true;
    await setDoc(doc(db, "chats", chatId), { members: [user.uid, otherId], lastMessage: t || "📷 Photo", lastFrom: user.uid, updatedAt: serverTimestamp() }, { merge: true });
    await addDoc(collection(db, "chats", chatId, "messages"), { from: user.uid, text: t, image, createdAt: serverTimestamp() });
  };
  const submit = (e) => { e.preventDefault(); const t = text; setText(""); send(t); };
  const pick = async (e) => { const f = e.target.files[0]; if (f) await send("", await compressImage(f, 900)); e.target.value = ""; };

  return (
    <>
      <div className="glass-bar flex items-center gap-3 px-4 py-3 border-b">
        <Link href="/messages" aria-label="Back" className="md:hidden text-gray-600"><Icon n="back" /></Link>
        <Avatar u={other} dot />
        <div><div className="text-sm font-semibold">{other?.name || "…"}</div><div className="text-xs text-gray-500">{isOnline(other) ? <span className="text-green-500 font-medium">● Online</span> : "Offline"}</div></div>
      </div>

      {/* min-h-full + justify-end = messages start at the bottom and stack upward */}
      <div ref={scroller} onScroll={(e) => { const el = e.currentTarget; pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80; }} className="flex-1 overflow-y-auto">
        <div className="min-h-full flex flex-col justify-end p-4 space-y-2">
          {ready && !msgs.length && <p className="text-center text-sm text-gray-500 py-6">No messages yet — say hi 👋</p>}
          {msgs.map((m) => {
            const mine = m.from === user.uid;
            return (
              <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"} ${m.fresh ? "msg-in" : ""}`}>
                <div className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm ${mine ? "bg-blue-600 text-white rounded-br-md" : "bg-white/85 border rounded-bl-md"}`}>
                  {m.image && <img src={m.image} alt="" onLoad={() => pinned.current && toBottom(false)} className="rounded-lg mb-1 max-h-64" />}
                  {m.text && <span className="whitespace-pre-wrap break-words">{m.text}</span>}
                  {m.createdAt?.toDate && <div className={`text-[10px] mt-0.5 text-right ${mine ? "text-white/70" : "text-gray-400"}`}>{m.createdAt.toDate().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</div>}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <form onSubmit={submit} className="glass-bar flex items-center gap-2 p-3 border-t">
        <button type="button" aria-label="Send photo" onClick={() => fileRef.current.click()} className="text-gray-500 hover:text-blue-600"><Icon n="image" /></button>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={pick} />
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a message…" className="flex-1 bg-gray-100/80 rounded-full px-4 py-2 text-sm outline-none focus:ring-2 ring-blue-200" />
        <button aria-label="Send" data-sfx="none" className="bg-blue-600 text-white rounded-full w-9 h-9 grid place-items-center"><Icon n="send" className="w-4 h-4" /></button>
      </form>
    </>
  );
}

function Section({ label, count, children }) {
  return (
    <>
      <div className="flex items-center justify-between px-4 pt-3 pb-1"><span className="eyebrow">{label}</span><span className="text-[11px] text-gray-400">{count}</span></div>
      {children}
    </>
  );
}

export default function Messages() {
  const { user } = useAuth();
  const { chats } = useNotify();
  const other = useSearchParams().get("chat");
  const [filter, setFilter] = useState("all");
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const f = () => setVisible(document.visibilityState === "visible");
    f();
    document.addEventListener("visibilitychange", f);
    return () => document.removeEventListener("visibilitychange", f);
  }, []);

  // Opening a conversation (or receiving a message in the open one while looking at it) marks it as read.
  const activeId = other ? chatIdFor(user.uid, other) : null;
  const active = activeId && chats.find((c) => c.id === activeId);
  const needsRead = !!active && isUnread(active, user.uid);
  useEffect(() => {
    if (needsRead && visible) updateDoc(doc(db, "chats", activeId), { [`lastRead.${user.uid}`]: serverTimestamp() }).catch(() => {});
  }, [needsRead, visible, activeId, user.uid, active?.updatedAt?.seconds, active?.updatedAt?.nanoseconds]);

  const unread = chats.filter((c) => isUnread(c, user.uid));
  const read = chats.filter((c) => !isUnread(c, user.uid));
  const row = (c) => <ChatRow key={c.id} chat={c} me={user.uid} active={c.id === activeId} />;

  return (
    <div className="panel flex h-[calc(100dvh-7rem)] md:h-[calc(100dvh-3.5rem)] md:border-x !rounded-none">
      <aside className={`${other ? "hidden md:flex" : "flex"} w-full md:w-80 flex-col border-r overflow-y-auto`}>
        <div className="px-4 pt-4 pb-3 border-b space-y-3">
          <h1 className="font-display font-bold text-lg tracking-wide">Messages</h1>
          <div className="flex gap-1 p-1 rounded-xl bg-gray-100/80">
            {[["all", "All", chats.length], ["unread", "Unread", unread.length]].map(([k, l, n]) => (
              <button key={k} onClick={() => setFilter(k)} className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold ${filter === k ? "bg-white text-blue-600 shadow-[0_0_14px_-4px_rgb(var(--neon)/0.8)]" : "text-gray-500"}`}>
                {l}{k === "unread" && n > 0 ? <span className="badge !h-4 !min-w-[16px] !text-[10px]">{n}</span> : <span className="text-[10px] text-gray-400">{n}</span>}
              </button>
            ))}
          </div>
        </div>

        {filter === "unread" ? (
          <>
            {unread.map(row)}
            {!unread.length && <p className="p-6 text-center text-sm text-gray-500">No unread messages ✨</p>}
          </>
        ) : (
          <>
            {unread.length > 0 && <Section label="Unread" count={unread.length}>{unread.map(row)}</Section>}
            {read.length > 0 && <Section label={unread.length ? "Read" : "Conversations"} count={read.length}>{read.map(row)}</Section>}
          </>
        )}
        {!chats.length && <p className="p-4 text-sm text-gray-500">No conversations yet. Open a friend's profile or the <Link href="/friends" className="text-blue-600">Friends</Link> page to start one.</p>}
      </aside>
      <section className={`${other ? "flex" : "hidden md:flex"} flex-1 flex-col min-w-0`}>
        {other ? <Conversation key={other} otherId={other} /> : <div className="m-auto text-sm text-gray-500 text-center"><Icon n="chat" className="w-10 h-10 mx-auto mb-2 text-gray-300" />Select a conversation</div>}
      </section>
    </div>
  );
}
