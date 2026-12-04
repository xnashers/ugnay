export const chatIdFor = (a, b) => [a, b].sort().join("_");
export const toMs = (ts) => (ts?.toMillis ? ts.toMillis() : Date.now());
export const isOnline = (u) => !!u?.lastSeen?.toMillis && Date.now() - u.lastSeen.toMillis() < 100000;
export function timeAgo(ts) {
  const s = Math.floor((Date.now() - toMs(ts)) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  if (s < 604800) return `${Math.floor(s / 86400)}d`;
  return new Date(toMs(ts)).toLocaleDateString();
}
// Resize + JPEG-compress an image file to a data URL (stored directly in Firestore).
export function compressImage(file, max = 1000, quality = 0.72) {
  return new Promise((res, rej) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const r = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      res(c.toDataURL("image/jpeg", quality));
    };
    img.onerror = rej;
    img.src = url;
  });
}

// Timestamp → ms, 0 when missing/pending (unlike toMs, which treats "pending" as now).
export const tsMs = (ts) => (ts?.toMillis ? ts.toMillis() : 0);

// A chat is unread for `me` when the other person sent the latest message and it is newer than my lastRead mark.
export function isUnread(chat, me) {
  if (!chat?.lastFrom || chat.lastFrom === me) return false;
  const lr = chat.lastRead?.[me];
  if (lr === null) return false; // my "mark as read" write is still in flight
  return tsMs(chat.updatedAt) > tsMs(lr);
}
