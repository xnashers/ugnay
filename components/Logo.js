const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

export default function Logo({ size = 32, word = true, className = "" }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <img src={`${BASE}/logo.png`} alt="UGNAY" width={size} height={size} className="rounded-[22%] shadow-[0_0_18px_-2px_rgb(var(--neon)/0.7)]" style={{ width: size, height: size }} />
      {word && <span className="wordmark text-lg leading-none">UGNAY</span>}
    </span>
  );
}
