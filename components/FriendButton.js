"use client";
import { useFriendship } from "@/lib/friends";
export default function FriendButton({ uid }) {
  const f = useFriendship(uid);
  const b = "px-4 py-1.5 rounded-lg text-sm font-medium ";
  if (f.isFriend) return <button onClick={f.unfriend} className={b + "bg-gray-200 hover:bg-gray-300"}>Friends ✓</button>;
  if (f.received) return <span className="flex gap-2"><button onClick={f.accept} className={b + "bg-blue-600 text-white"}>Accept</button><button onClick={f.decline} className={b + "bg-gray-200"}>Decline</button></span>;
  if (f.sent) return <button onClick={f.cancel} className={b + "bg-gray-200"}>Requested</button>;
  return <button onClick={f.send} className={b + "bg-blue-600 text-white hover:bg-blue-700"}>Add friend</button>;
}
