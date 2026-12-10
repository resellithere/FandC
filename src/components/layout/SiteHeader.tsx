"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FandCMonogram } from "./Doodles";
import { ThemeToggle } from "./ThemeToggle";

export interface AnnouncementData {
  enabled: boolean;
  text: string;
  linkLabel?: string;
  linkHref?: string;
}

const NAV_ITEMS = [
  { href: "/products", label: "Products" },
  { href: "/docs", label: "Docs" },
  { href: "/blog", label: "Build Logs" },
  { href: "/changelog", label: "Changelog" },
  { href: "/about", label: "About" },
];

export function SiteHeader({ announcement }: { announcement?: AnnouncementData | null }) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <>
      {announcement?.enabled && announcement.text ? (
        <div className="announcement-bar">
          <span>{announcement.text}</span>
          {announcement.linkHref && announcement.linkLabel ? (
            <Link href={announcement.linkHref}>{announcement.linkLabel} →</Link>
          ) : null}
        </div>
      ) : null}

      <header className="site-header">
        <div className="container nav-inner">
          <Link href="/" className="brand-lockup" aria-label="FandC Home">
            <FandCMonogram />
            <span className="brand-by">Founders &amp; Coders</span>
          </Link>

          <nav className="nav-links" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`nav-link${active ? " is-active" : ""}`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="nav-actions">
            <ThemeToggle />
            <a
              href="https://github.com/SairajMN/TERMINUS"
              target="_blank"
              rel="noopener noreferrer"
              className="nav-gh"
            >
              <svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0016 8c0-4.42-3.58-8-8-8z" />
              </svg>
              <span>GitHub</span>
            </a>
            <Link href="/products/terminus" className="btn btn-sm btn-primary">
              Get TERMINUS
            </Link>
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setDrawerOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              aria-expanded={drawerOpen}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                {drawerOpen ? (
                  <path d="M6 6l12 12M6 18L18 6" />
                ) : (
                  <path d="M4 7h16M4 12h16M4 17h16" />
                )}
              </svg>
            </button>
          </div>
        </div>
      </header>

      <div className={`mobile-drawer${drawerOpen ? " is-open" : ""}`}>
        {NAV_ITEMS.map((item) => (
          <Link key={item.href} href={item.href} onClick={() => setDrawerOpen(false)}>
            {item.label}
          </Link>
        ))}
        <Link href="/products/terminus" onClick={() => setDrawerOpen(false)}>
          Download TERMINUS v0.6.0
        </Link>
      </div>
    </>
  );
}
