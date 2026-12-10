import React from "react";
import Link from "next/link";
import { FandCMonogram } from "./Doodles";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container footer-bar">
        <Link href="/" className="brand-lockup" aria-label="FandC Home">
          <FandCMonogram inverted />
        </Link>

        <div className="footer-links">
          <Link href="/products">Products</Link>
          <Link href="/products/terminus">TERMINUS v0.6.0</Link>
          <Link href="/docs">Docs</Link>
          <Link href="/blog">Build Logs</Link>
          <Link href="/changelog">Changelog</Link>
          <Link href="/about">About</Link>
        </div>

        <div>Built by Sairaj M. Nadaf · Solo Founder, FandC</div>
        <div className="mono" style={{ fontSize: "12px" }}>
          © 2026 FandC · MIT License
        </div>
      </div>
    </footer>
  );
}
