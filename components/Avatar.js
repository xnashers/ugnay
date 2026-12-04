import { isOnline } from "@/lib/utils";
export default function Avatar({ u, size = 40, dot = false }) {
  return (
    <span className="relative inline-block shrink-0" style={{ width: size, height: size }}>
      {u?.photoURL ? (
        <img src={u.photoURL} alt="" className="rounded-full object-cover w-full h-full" />
      ) : (
        <span className="rounded-full bg-blue-100 text-blue-700 font-semibold flex items-center justify-center w-full h-full" style={{ fontSize: size / 2.5 }}>
          {(u?.name || "?")[0].toUpperCase()}
        </span>
      )}
      {dot && isOnline(u) && <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-green-500 ring-2 ring-white" />}
    </span>
  );
}
