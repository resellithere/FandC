import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "FandC (Founders & Coders) — Controlled Developer Systems",
    template: "%s | FandC",
  },
  description:
    "FandC (Founders & Coders) by Sairaj M. Nadaf. Makers of TERMINUS v0.6.0 — controlled agentic execution with SHA-256 Evidence Ledger, Red/Blue DAST v2, CLI & VS Code extension.",
  icons: {
    icon: [
      { url: "/brand/fandc-favicon.png?v=2", type: "image/png", sizes: "128x128" },
      { url: "/favicon.ico?v=2", sizes: "64x64" },
    ],
    shortcut: "/brand/fandc-favicon.png?v=2",
    apple: "/brand/fandc-favicon.png?v=2",
  },
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('fandc-theme')||localStorage.getItem('terminus-theme');if(t==='dark'||t==='light'){document.documentElement.setAttribute('data-theme',t);}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
