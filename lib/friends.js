"use client";
import { useEffect, useState } from "react";
import { doc, onSnapshot, setDoc, deleteDoc, writeBatch, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase";
import { useAuth } from "./AuthContext";

export function useFriendship(otherId) {
  const { user } = useAuth();
  const [isFriend, setF] = useState(false), [sent, setS] = useState(false), [received, setR] = useState(false);
  const me = user?.uid;
  useEffect(() => {
    if (!me || !otherId || me === otherId) return;
    const subs = [
      onSnapshot(doc(db, "users", me, "friends", otherId), (s) => setF(s.exists()), () => {}),
      onSnapshot(doc(db, "friendRequests", `${me}_${otherId}`), (s) => setS(s.exists()), () => {}),
      onSnapshot(doc(db, "friendRequests", `${otherId}_${me}`), (s) => setR(s.exists()), () => {}),
    ];
    return () => subs.forEach((u) => u());
  }, [me, otherId]);

  return {
    isFriend, sent, received,
    send: () => setDoc(doc(db, "friendRequests", `${me}_${otherId}`), { from: me, to: otherId, createdAt: serverTimestamp() }),
    cancel: () => deleteDoc(doc(db, "friendRequests", `${me}_${otherId}`)),
    decline: () => deleteDoc(doc(db, "friendRequests", `${otherId}_${me}`)),
    accept: async () => {
      const b = writeBatch(db);
      b.set(doc(db, "users", me, "friends", otherId), { since: serverTimestamp() });
      b.set(doc(db, "users", otherId, "friends", me), { since: serverTimestamp() });
      b.delete(doc(db, "friendRequests", `${otherId}_${me}`));
      await b.commit();
    },
    unfriend: async () => {
      const b = writeBatch(db);
      b.delete(doc(db, "users", me, "friends", otherId));
      b.delete(doc(db, "users", otherId, "friends", me));
      await b.commit();
    },
  };
}
