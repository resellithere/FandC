"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import type { SiteSettingsBundle } from "@/lib/settings";

export function SettingsClient({
  initialSettings,
}: {
  initialSettings: SiteSettingsBundle;
}) {
  const router = useRouter();
  const [settings, setSettings] = useState<SiteSettingsBundle>(initialSettings);
  const [savingSettings, setSavingSettings] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [rotatingPwd, setRotatingPwd] = useState(false);

  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    setError(null);
    setNotice(null);

    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error || "Failed to save site settings");
        setSavingSettings(false);
        return;
      }
      setNotice("Global site settings updated and public layout revalidated.");
      setSavingSettings(false);
      router.refresh();
    } catch {
      setError("Network error updating settings.");
      setSavingSettings(false);
    }
  }

  async function handleRotatePassword(e: React.FormEvent) {
    e.preventDefault();
    setRotatingPwd(true);
    setError(null);
    setNotice(null);

    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error || "Password rotation failed");
        setRotatingPwd(false);
        return;
      }
      setNotice("Founder passphrase rotated with fresh scrypt salt.");
      setCurrentPassword("");
      setNewPassword("");
      setRotatingPwd(false);
      router.refresh();
    } catch {
      setError("Network error rotating password.");
      setRotatingPwd(false);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px", marginBottom: "28px" }}>
      {error ? <div className="error-banner">{error}</div> : null}
      {notice ? <div className="ok-banner">{notice}</div> : null}

      <form onSubmit={handleSaveSettings} className="surface-card">
        <div>
          <span className="card-eyebrow">Global Configuration</span>
          <h2 className="card-title" style={{ marginTop: "4px" }}>
            Announcement Banner, Studio Hero &amp; Founder Profile
          </h2>
        </div>

        <label
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            fontSize: "13.5px",
            cursor: "pointer",
          }}
        >
          <input
            type="checkbox"
            checked={settings.announcement.enabled}
            onChange={(e) =>
              setSettings({
                ...settings,
                announcement: {
                  ...settings.announcement,
                  enabled: e.target.checked,
                },
              })
            }
          />
          <span>Display Top Announcement Bar on Public Site</span>
        </label>

        <div className="dual-grid">
          <div className="form-group">
            <label className="form-label">Announcement Text</label>
            <input
              type="text"
              className="input-field"
              value={settings.announcement.text}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  announcement: {
                    ...settings.announcement,
                    text: e.target.value,
                  },
                })
              }
            />
          </div>

          <div className="form-group">
            <label className="form-label">Announcement Link (Label &amp; Path)</label>
            <div style={{ display: "flex", gap: "8px" }}>
              <input
                type="text"
                className="input-field"
                placeholder="Download v0.6.0"
                value={settings.announcement.linkLabel}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    announcement: {
                      ...settings.announcement,
                      linkLabel: e.target.value,
                    },
                  })
                }
              />
              <input
                type="text"
                className="input-field mono"
                placeholder="/products/terminus"
                value={settings.announcement.linkHref}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    announcement: {
                      ...settings.announcement,
                      linkHref: e.target.value,
                    },
                  })
                }
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Homepage Eyebrow</label>
            <input
              type="text"
              className="input-field mono"
              value={settings.hero.eyebrow}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  hero: { ...settings.hero, eyebrow: e.target.value },
                })
              }
            />
          </div>

          <div className="form-group">
            <label className="form-label">Homepage Headline + Italic Tail</label>
            <div style={{ display: "flex", gap: "8px" }}>
              <input
                type="text"
                className="input-field"
                value={settings.hero.headline}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    hero: { ...settings.hero, headline: e.target.value },
                  })
                }
              />
              <input
                type="text"
                className="input-field"
                value={settings.hero.headlineItalic}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    hero: { ...settings.hero, headlineItalic: e.target.value },
                  })
                }
              />
            </div>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Homepage Subheadline</label>
          <textarea
            rows={2}
            className="input-field"
            value={settings.hero.subheadline}
            onChange={(e) =>
              setSettings({
                ...settings,
                hero: { ...settings.hero, subheadline: e.target.value },
              })
            }
          />
        </div>

        <div className="dual-grid">
          <div className="form-group">
            <label className="form-label">Founder Name &amp; Role</label>
            <div style={{ display: "flex", gap: "8px" }}>
              <input
                type="text"
                className="input-field"
                value={settings.founder.name}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    founder: { ...settings.founder, name: e.target.value },
                  })
                }
              />
              <input
                type="text"
                className="input-field"
                value={settings.founder.role}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    founder: { ...settings.founder, role: e.target.value },
                  })
                }
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">GitHub Profile / Primary Repo URL</label>
            <input
              type="url"
              className="input-field mono"
              value={settings.founder.githubUrl}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  founder: { ...settings.founder, githubUrl: e.target.value },
                })
              }
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Founder Bio</label>
          <textarea
            rows={2}
            className="input-field"
            value={settings.founder.bio}
            onChange={(e) =>
              setSettings({
                ...settings,
                founder: { ...settings.founder, bio: e.target.value },
              })
            }
          />
        </div>

        <div>
          <button
            type="submit"
            disabled={savingSettings}
            className="btn btn-primary"
          >
            {savingSettings ? "Saving..." : "Save Site Settings"}
          </button>
        </div>
      </form>

      <form onSubmit={handleRotatePassword} className="surface-card">
        <div>
          <span className="card-eyebrow">Credential Rotation</span>
          <h2 className="card-title" style={{ marginTop: "4px" }}>
            Rotate Founder Passphrase (scrypt)
          </h2>
        </div>

        <div className="dual-grid">
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Current Passphrase</label>
            <input
              type="password"
              required
              autoComplete="current-password"
              className="input-field"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">New Passphrase (min 12 chars)</label>
            <input
              type="password"
              required
              minLength={12}
              autoComplete="new-password"
              className="input-field"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>
        </div>

        <div>
          <button
            type="submit"
            disabled={rotatingPwd}
            className="btn btn-ghost"
          >
            {rotatingPwd ? "Updating Hash..." : "Rotate Passphrase"}
          </button>
        </div>
      </form>
    </div>
  );
}
