"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { addDoc, collection, deleteDoc, deleteField, doc, increment, onSnapshot, orderBy, query, serverTimestamp, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/lib/AuthContext";
import { useUser } from "@/lib/useUser";
import { timeAgo } from "@/lib/utils";
import Avatar from "./Avatar";

const R = { like: "👍", love: "❤️", haha: "😂", wow: "😮", sad: "😢" };

function Head({ uid, ts, extra }) {
  const u = useUser(uid);
  return (
    <div className="flex items-center gap-3">
      <Link href={`/profile?uid=${uid}`}><Avatar u={u} /></Link>
      <div className="flex-1 min-w-0">
        <Link href={`/profile?uid=${uid}`} className="font-semibold text-sm hover:underline">{u?.name || "…"}</Link>
        <div className="text-xs text-gray-500">{extra}{ts ? timeAgo(ts) : ""}</div>
      </div>
    </div>
  );
}
const Body = ({ p }) => (
  <>
    {p.text && <p className="whitespace-pre-wrap text-[15px]">{p.text}</p>}
    {p.image && <img src={p.image} alt="" className="rounded-lg max-h-[28rem] w-full object-cover" />}
  </>
);

function Comment({ c, child, onReply }) {
  const u = useUser(c.authorId);
  return (
    <div className={`flex gap-2 ${child ? "ml-10" : ""}`}>
      <Avatar u={u} size={child ? 24 : 32} />
      <div>
        <div className="bg-gray-100 rounded-2xl px-3 py-2"><div className="text-xs font-semibold">{u?.name}</div><div className="text-sm whitespace-pre-wrap">{c.text}</div></div>
        {!child && <button onClick={onReply} className="text-xs text-gray-500 ml-3 hover:underline">Reply</button>}
      </div>
    </div>
  );
}

function Comments({ post }) {
  const { user } = useAuth();
  const [list, setList] = useState([]), [text, setText] = useState(""), [reply, setReply] = useState(null);
  useEffect(() => onSnapshot(query(collection(db, "posts", post.id, "comments"), orderBy("createdAt", "asc")), (s) => setList(s.docs.map((d) => ({ id: d.id, ...d.data() })))), [post.id]);
  const add = async (e) => {
    e.preventDefault();
    const t = text.trim(); if (!t) return;
    setText("");
    await addDoc(collection(db, "posts", post.id, "comments"), { authorId: user.uid, text: t, parentId: reply, createdAt: serverTimestamp() });
    await updateDoc(doc(db, "posts", post.id), { commentCount: increment(1) });
    setReply(null);
  };
  return (
    <div className="space-y-3 pt-2">
      {list.filter((c) => !c.parentId).map((c) => (
        <div key={c.id} className="space-y-2">
          <Comment c={c} onReply={() => setReply(c.id)} />
          {list.filter((r) => r.parentId === c.id).map((r) => <Comment key={r.id} c={r} child />)}
        </div>
      ))}
      <form onSubmit={add}>
        {reply && <div className="text-xs text-gray-500 mb-1">Replying… <button type="button" onClick={() => setReply(null)} className="text-blue-600">cancel</button></div>}
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a comment…" className="w-full bg-gray-100 rounded-full px-4 py-2 text-sm outline-none focus:ring-2 ring-blue-200" />
      </form>
    </div>
  );
}

export default function PostCard({ post }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const reactions = post.reactions || {};
  const mine = reactions[user.uid];
  const total = Object.keys(reactions).length;
  const top = [...new Set(Object.values(reactions))].slice(0, 3).map((k) => R[k]).join("");
  const ref = doc(db, "posts", post.id);
  const react = (t) => updateDoc(ref, { [`reactions.${user.uid}`]: mine === t ? deleteField() : t });
  const repost = async () => {
    const o = post.repostOf || { id: post.id, authorId: post.authorId, text: post.text, image: post.image };
    await addDoc(collection(db, "posts"), { authorId: user.uid, text: "", image: "", repostOf: o, reactions: {}, commentCount: 0, shareCount: 0, createdAt: serverTimestamp() });
    updateDoc(doc(db, "posts", o.id), { shareCount: increment(1) }).catch(() => {});
  };
  const btn = "flex-1 py-2 rounded-lg hover:bg-gray-100 ";

  return (
    <article className="panel panel-hover rounded-xl p-4 space-y-3">
      <div className="flex items-start">
        <div className="flex-1"><Head uid={post.authorId} ts={post.createdAt} extra={post.repostOf ? "reposted · " : ""} /></div>
        {post.authorId === user.uid && <button onClick={() => confirm("Delete this post?") && deleteDoc(ref)} className="text-xs text-gray-400 hover:text-red-500">Delete</button>}
      </div>
      <Body p={post} />
      {post.repostOf && <div className="border rounded-lg p-3 space-y-2 bg-gray-50"><Head uid={post.repostOf.authorId} /><Body p={post.repostOf} /></div>}
      {(total > 0 || post.commentCount > 0 || post.shareCount > 0) && (
        <div className="flex justify-between text-xs text-gray-500"><span>{top} {total || ""}</span><span>{post.commentCount || 0} comments · {post.shareCount || 0} reposts</span></div>
      )}
      <div className="flex border-t pt-1 text-sm text-gray-600">
        <div className="relative group flex-1">
          <div className="absolute bottom-full left-0 pb-1 hidden group-hover:block z-10">
            <div className="flex gap-1 bg-white shadow-lg rounded-full px-2 py-1 border">
              {Object.entries(R).map(([k, e]) => <button key={k} onClick={() => react(k)} className="text-2xl hover:scale-125 transition">{e}</button>)}
            </div>
          </div>
          <button onClick={() => react(mine || "like")} className={btn + "w-full " + (mine ? "text-blue-600 font-medium" : "")}>{mine ? R[mine] : "👍"} {mine ? mine[0].toUpperCase() + mine.slice(1) : "Like"}</button>
        </div>
        <button onClick={() => setOpen(!open)} className={btn}>💬 Comment</button>
        <button onClick={repost} className={btn}>🔁 Repost</button>
      </div>
      {open && <Comments post={post} />}
    </article>
  );
}
