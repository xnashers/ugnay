"use client";
import { useEffect, useState } from "react";
import { collection, limit, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/lib/AuthContext";
import PostComposer from "@/components/PostComposer";
import PostCard from "@/components/PostCard";

export default function Feed() {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]), [ready, setReady] = useState(false);
  const [tab, setTab] = useState("all"), [friends, setFriends] = useState(new Set());
  useEffect(() => onSnapshot(query(collection(db, "posts"), orderBy("createdAt", "desc"), limit(60)), (s) => { setPosts(s.docs.map((d) => ({ id: d.id, ...d.data() }))); setReady(true); }), []);
  useEffect(() => onSnapshot(collection(db, "users", user.uid, "friends"), (s) => setFriends(new Set(s.docs.map((d) => d.id)))), [user.uid]);
  const list = tab === "friends" ? posts.filter((p) => friends.has(p.authorId) || p.authorId === user.uid) : posts;

  return (
    <div className="max-w-2xl mx-auto p-4 space-y-4">
      <PostComposer />
      <div className="flex gap-2">
        {[["all", "Everyone"], ["friends", "Friends"]].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`px-4 py-1.5 rounded-full text-sm font-medium ${tab === k ? "bg-blue-600 text-white" : "bg-white border text-gray-600"}`}>{l}</button>
        ))}
      </div>
      {list.map((p) => <PostCard key={p.id} post={p} />)}
      {ready && !list.length && <p className="text-center text-sm text-gray-500 py-10">No posts yet. Be the first to share something!</p>}
    </div>
  );
}
