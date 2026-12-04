export const dynamic = "force-static";
const base = process.env.NEXT_PUBLIC_BASE_PATH || "";

export default function manifest() {
  return {
    name: "UGNAY",
    short_name: "UGNAY",
    description: "Connect with people that matter.",
    start_url: `${base}/`,
    scope: `${base}/`,
    display: "standalone",
    background_color: "#040711",
    theme_color: "#1670ff",
    icons: [
      { src: `${base}/icon-192.png`, sizes: "192x192", type: "image/png" },
      { src: `${base}/icon-512.png`, sizes: "512x512", type: "image/png" },
    ],
  };
}
