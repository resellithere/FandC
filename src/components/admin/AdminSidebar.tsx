"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FandCMonogram } from "@/components/layout/Doodles";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

const ADMIN_LINKS = [
  { href: "/admin", label: "Overview", exact: true },
  { href: "/admin/products", label: "Products & Releases" },
  { href: "/admin/blog", label: "Blog / Build Logs" },
  { href: "/admin/docs", label: "Documentation" },
  { href: "/admin/media", label: "Media & Binaries" },
  { href: "/admin/settings", label: "Settings & Audit" },
];

const QUICK_COMMANDS = [
  { label: "New Build Log / Blog Post", href: "/admin/blog/new" },
  { label: "Manage TERMINUS Releases", href: "/admin/products/prod_terminus" },
  { label: "Create New FandC Product", href: "/admin/products/new" },
  { label: "New Documentation Page", href: "/admin/docs/new" },
  { label: "Upload Binary or Asset", href: "/admin/media" },
  { label: "Site Settings & Security Audit", href: "/admin/settings" },
  { label: "Open Public Homepage", href: "/" },
];

export function AdminSidebar({
  user,
}: {
  user: { name: string; email: string; role: string };
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [cmdOpen, setCmdOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setCmdOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  async function handleSignOut() {
    setSigningOut(true);
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
    router.push("/login");
    router.refresh();
  }

  const filteredCommands = QUICK_COMMANDS.filter((c) =>
    c.label.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <>
      <aside className="admin-rail">
        <div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "8px",
            }}
          >
            <Link href="/admin" className="brand-lockup" aria-label="FandC Control Center">
              <FandCMonogram />
            </Link>
            <ThemeToggle />
          </div>

          <button
            type="button"
            onClick={() => setCmdOpen(true)}
            className="mono"
            style={{
              marginTop: "16px",
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "8px 10px",
              borderRadius: "var(--radius-sm)",
              border: "1px solid var(--line-subtle)",
              background: "var(--bg-paper)",
              fontSize: "11.5px",
              color: "var(--ink-muted)",
            }}
          >
            <span>Quick Jump...</span>
            <span>⌘K</span>
          </button>

          <nav className="admin-nav-list" aria-label="Admin sections">
            {ADMIN_LINKS.map((item) => {
              const active = item.exact
                ? pathname === item.href
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`admin-nav-item${active ? " is-active" : ""}`}
                >
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div
          style={{
            paddingTop: "16px",
            borderTop: "1px solid var(--line-subtle)",
            display: "flex",
            flexDirection: "column",
            gap: "10px",
          }}
        >
          <div>
            <div style={{ fontSize: "13px", fontWeight: 500 }}>{user.name}</div>
            <div
              className="mono"
              style={{ fontSize: "11px", color: "var(--ink-muted)" }}
            >
              {user.email}
            </div>
          </div>

          <div style={{ display: "flex", gap: "8px" }}>
            <Link
              href="/"
              target="_blank"
              className="btn btn-sm btn-ghost"
              style={{ flex: 1 }}
            >
              Live Site ↗
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="btn btn-sm btn-ghost"
            >
              {signingOut ? "..." : "Sign Out"}
            </button>
          </div>
        </div>
      </aside>

      {cmdOpen ? (
        <div
          onClick={() => setCmdOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 100,
            background: "rgba(12, 11, 10, 0.55)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "center",
            padding: "90px 16px 20px",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "480px",
              background: "var(--bg-card)",
              border: "1px solid var(--line-strong)",
              borderRadius: "var(--radius-md)",
              overflow: "hidden",
              boxShadow: "0 24px 60px rgba(0,0,0,0.28)",
            }}
          >
            <div
              style={{
                padding: "12px",
                borderBottom: "1px solid var(--line-subtle)",
              }}
            >
              <input
                type="search"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to editor, product, or action..."
                className="docs-search"
              />
            </div>
            <div style={{ padding: "8px", display: "flex", flexDirection: "column", gap: "2px" }}>
              {filteredCommands.map((cmd) => (
                <button
                  key={cmd.href}
                  type="button"
                  onClick={() => {
                    setCmdOpen(false);
                    setQuery("");
                    router.push(cmd.href);
                  }}
                  className="admin-nav-item"
                  style={{ width: "100%", textAlign: "left" }}
                >
                  <span>{cmd.label}</span>
                  <span className="mono" style={{ fontSize: "11px", color: "var(--ink-muted)" }}>
                    →
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
