"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { collection, doc, limit, onSnapshot, query, updateDoc, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/lib/AuthContext";
import { useUser } from "@/lib/useUser";
import { compressImage, toMs } from "@/lib/utils";
import Avatar from "@/components/Avatar";
import PostCard from "@/components/PostCard";
import FriendButton from "@/components/FriendButton";
import PostComposer from "@/components/PostComposer";

function FriendTile({ uid }) {
  const u = useUser(uid);
  return <Link href={`/profile?uid=${uid}`} className="panel panel-hover rounded-xl p-3 flex items-center gap-3"><Avatar u={u} dot /><span className="text-sm font-medium truncate">{u?.name}</span></Link>;
}

function EditProfile({ p, onClose }) {
  const [f, setF] = useState({ name: p.name || "", bio: p.bio || "", location: p.location || "", work: p.work || "", photoURL: p.photoURL || "", coverURL: p.coverURL || "" });
  const [busy, setBusy] = useState(false);
  const file = (k, max) => async (e) => { const x = e.target.files[0]; if (x) setF({ ...f, [k]: await compressImage(x, max, 0.75) }); };
  const save = async () => { setBusy(true); await updateDoc(doc(db, "users", p.id), { ...f, nameLower: f.name.toLowerCase() }); onClose(); };
  const inp = "w-full bg-gray-100 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 ring-blue-200";
  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 grid place-items-center p-4" onClick={onClose}>
      <div className="panel animate-pop-in !bg-white/95 rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto p-5 space-y-3" onClick={(e) => e.stopPropagation()}>
        <h2 className="font-bold text-lg">Edit profile</h2>
        <label className="block text-xs text-gray-500">Profile photo<input type="file" accept="image/*" onChange={file("photoURL", 300)} className="block text-sm mt-1" /></label>
        <label className="block text-xs text-gray-500">Cover photo<input type="file" accept="image/*" onChange={file("coverURL", 1000)} className="block text-sm mt-1" /></label>
        <input className={inp} placeholder="Name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <textarea className={inp} rows={3} placeholder="Bio" value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} />
        <input className={inp} placeholder="Location" value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} />
        <input className={inp} placeholder="Work / School" value={f.work} onChange={(e) => setF({ ...f, work: e.target.value })} />
        <div className="flex justify-end gap-2 pt-2">
          <button onClick={onClose} className="px-4 py-2 text-sm rounded-lg bg-gray-100">Cancel</button>
          <button onClick={save} disabled={busy || !f.name.trim()} className="px-4 py-2 text-sm rounded-lg bg-blue-600 text-white disabled:opacity-50">{busy ? "Saving…" : "Save"}</button>
        </div>
      </div>
    </div>
  );
}

export default function Profile() {
  const { user } = useAuth();
  const sp = useSearchParams();
  const uid = sp.get("uid") || user.uid;
  const isMe = uid === user.uid;
  const p = useUser(uid);
  const [posts, setPosts] = useState([]), [friends, setFriends] = useState([]);
  const [tab, setTab] = useState("timeline"), [edit, setEdit] = useState(false);
  useEffect(() => onSnapshot(query(collection(db, "posts"), where("authorId", "==", uid), limit(50)), (s) =>
    setPosts(s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt)))), [uid]);
  useEffect(() => onSnapshot(collection(db, "users", uid, "friends"), (s) => setFriends(s.docs.map((d) => d.id))), [uid]);
  if (!p) return <p className="text-center text-sm text-gray-500 py-10">Loading profile…</p>;

  return (
    <div className="max-w-3xl mx-auto md:p-4">
      <div className="panel md:rounded-xl overflow-hidden">
        <div className="h-40 sm:h-56 bg-gradient-to-r from-blue-200 to-gray-200">{p.coverURL && <img src={p.coverURL} alt="" className="w-full h-full object-cover" />}</div>
        <div className="px-4 sm:px-6 pb-4">
          <div className="flex items-end justify-between flex-wrap gap-3 -mt-12">
            <span className="rounded-full ring-4 ring-white bg-white"><Avatar u={p} size={96} dot /></span>
            <div className="flex gap-2">
              {isMe ? <button onClick={() => setEdit(true)} className="px-4 py-1.5 rounded-lg text-sm font-medium bg-gray-200 hover:bg-gray-300">Edit profile</button> : (
                <>
                  <Link href={`/messages?chat=${uid}`} className="px-4 py-1.5 rounded-lg text-sm font-medium border hover:bg-gray-50">Message</Link>
                  <FriendButton uid={uid} />
                </>
              )}
            </div>
          </div>
          <h1 className="text-xl font-bold mt-3">{p.name}</h1>
          {p.bio && <p className="text-sm text-gray-700 mt-1 whitespace-pre-wrap">{p.bio}</p>}
          <p className="text-xs text-gray-500 mt-2 flex gap-4 flex-wrap">{p.location && <span>📍 {p.location}</span>}{p.work && <span>💼 {p.work}</span>}<span>👥 {friends.length} friends</span></p>
        </div>
        <div className="flex border-t">
          {[["timeline", "Timeline"], ["friends", "Friends"]].map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`flex-1 py-3 text-sm font-medium border-b-2 ${tab === k ? "border-blue-600 text-blue-600" : "border-transparent text-gray-500"}`}>{l}</button>)}
        </div>
      </div>
      <div className="p-4 md:px-0 space-y-4">
        {tab === "timeline" ? (
          <>
            {isMe && <PostComposer />}
            {posts.map((x) => <PostCard key={x.id} post={x} />)}
            {!posts.length && <p className="text-center text-sm text-gray-500 py-8">No posts yet.</p>}
          </>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3">{friends.map((id) => <FriendTile key={id} uid={id} />)}{!friends.length && <p className="text-sm text-gray-500">No friends yet.</p>}</div>
        )}
      </div>
      {edit && <EditProfile p={p} onClose={() => setEdit(false)} />}
    </div>
  );
}
