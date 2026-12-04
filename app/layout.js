import "./globals.css";
import { AuthProvider } from "@/lib/AuthContext";
import { PrefsProvider } from "@/lib/prefs";
import FxLayer from "@/components/FxLayer";

export const metadata = { title: "UGNAY", description: "Connect with people that matter." };
export const viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#e4eefc" },
    { media: "(prefers-color-scheme: dark)", color: "#040711" },
  ],
};

// Runs before first paint so there is no light/dark flash: saved choice, else the OS setting.
const THEME_SCRIPT = `try{var t=localStorage.getItem("ugnay-theme");if(t?t==="dark":matchMedia("(prefers-color-scheme: dark)").matches)document.documentElement.classList.add("dark")}catch(e){}`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Orbitron:wght@600;800&family=Space+Grotesk:wght@400;500;600;700&display=swap" />
      </head>
      <body className="antialiased font-sans">
        <PrefsProvider>
          <AuthProvider>{children}</AuthProvider>
          <FxLayer />
        </PrefsProvider>
      </body>
    </html>
  );
}
