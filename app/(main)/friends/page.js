"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { collection, endAt, getDocs, limit, onSnapshot, orderBy, query, startAt, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/lib/AuthContext";
import { useUser } from "@/lib/useUser";
import Avatar from "@/components/Avatar";
import FriendButton from "@/components/FriendButton";

function Person({ uid, message }) {
  const u = useUser(uid);
  return (
    <div className="panel panel-hover rounded-xl p-3 flex items-center gap-3">
      <Link href={`/profile?uid=${uid}`}><Avatar u={u} size={48} dot /></Link>
      <div className="flex-1 min-w-0">
        <Link href={`/profile?uid=${uid}`} className="font-semibold text-sm hover:underline">{u?.name || "…"}</Link>
        <div className="text-xs text-gray-500 truncate">{u?.bio}</div>
      </div>
      {message && <Link href={`/messages?chat=${uid}`} className="text-sm text-blue-600 font-medium px-3">Message</Link>}
      <FriendButton uid={uid} />
    </div>
  );
}

export default function Friends() {
  const { user } = useAuth();
  const sp = useSearchParams();
  const q = sp.get("q") || "";
  const [tab, setTab] = useState(sp.get("tab") || "all");
  const [friends, setFriends] = useState([]), [reqs, setReqs] = useState([]), [found, setFound] = useState([]);
  useEffect(() => { if (sp.get("tab")) setTab(sp.get("tab")); }, [sp]);
  useEffect(() => onSnapshot(collection(db, "users", user.uid, "friends"), (s) => setFriends(s.docs.map((d) => d.id))), [user.uid]);
  useEffect(() => onSnapshot(query(collection(db, "friendRequests"), where("to", "==", user.uid)), (s) => setReqs(s.docs.map((d) => d.data().from))), [user.uid]);
  useEffect(() => {
    if (tab !== "find") return;
    const l = q.trim().toLowerCase();
    const qq = l ? query(collection(db, "users"), orderBy("nameLower"), startAt(l), endAt(l + "\uf8ff"), limit(20)) : query(collection(db, "users"), orderBy("createdAt", "desc"), limit(20));
    getDocs(qq).then((s) => setFound(s.docs.map((d) => d.id).filter((id) => id !== user.uid)));
  }, [tab, q, user.uid]);

  const tabs = [["all", `Friends (${friends.length})`], ["requests", `Requests${reqs.length ? ` (${reqs.length})` : ""}`], ["find", "Find people"]];
  const list = tab === "all" ? friends : tab === "requests" ? reqs : found;
  return (
    <div className="max-w-2xl mx-auto p-4 space-y-4">
      <div className="flex gap-2 overflow-x-auto">
        {tabs.map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap ${tab === k ? "bg-blue-600 text-white" : "bg-white border text-gray-600"}`}>{l}</button>)}
      </div>
      {tab === "find" && q && <p className="text-sm text-gray-500">Results for “{q}”</p>}
      {list.map((id) => <Person key={id} uid={id} message={tab === "all"} />)}
      {!list.length && <p className="text-center text-sm text-gray-500 py-10">Nothing here yet.</p>}
    </div>
  );
}
