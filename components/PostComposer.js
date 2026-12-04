"use client";
import { useRef, useState } from "react";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/lib/AuthContext";
import { compressImage } from "@/lib/utils";
import Avatar from "./Avatar";
import Icon from "./Icon";

export default function PostComposer() {
  const { user, profile } = useAuth();
  const [text, setText] = useState(""), [img, setImg] = useState(""), [busy, setBusy] = useState(false);
  const fileRef = useRef();
  const pick = async (e) => { const f = e.target.files[0]; if (f) setImg(await compressImage(f)); e.target.value = ""; };
  const post = async () => {
    if (!text.trim() && !img) return;
    setBusy(true);
    try {
      await addDoc(collection(db, "posts"), { authorId: user.uid, text: text.trim(), image: img, repostOf: null, reactions: {}, commentCount: 0, shareCount: 0, createdAt: serverTimestamp() });
      setText(""); setImg("");
    } finally { setBusy(false); }
  };
  return (
    <div className="panel rounded-xl p-4">
      <div className="flex gap-3">
        <Avatar u={profile} />
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} placeholder={`What's on your mind, ${profile?.name?.split(" ")[0] || ""}?`} className="flex-1 bg-gray-100 rounded-2xl px-4 py-2 text-sm outline-none resize-none focus:ring-2 ring-blue-200" />
      </div>
      {img && <div className="relative mt-3"><img src={img} alt="" className="rounded-lg max-h-72 w-full object-cover" /><button onClick={() => setImg("")} className="absolute top-2 right-2 bg-white/90 rounded-full w-7 h-7 text-sm">✕</button></div>}
      <div className="flex items-center justify-between mt-3">
        <button onClick={() => fileRef.current.click()} className="flex items-center gap-2 text-sm text-gray-600 hover:text-blue-600"><Icon n="image" /> Photo</button>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={pick} />
        <button onClick={post} disabled={busy || (!text.trim() && !img)} className="bg-blue-600 text-white text-sm font-medium px-5 py-1.5 rounded-lg disabled:opacity-40">{busy ? "Posting…" : "Post"}</button>
      </div>
    </div>
  );
}
