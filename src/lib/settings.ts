import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { siteSettings } from "@/db/schema";

export interface SiteSettingsBundle {
  announcement: {
    enabled: boolean;
    text: string;
    linkLabel: string;
    linkHref: string;
  };
  hero: {
    eyebrow: string;
    headline: string;
    headlineItalic: string;
    subheadline: string;
  };
  founder: {
    name: string;
    role: string;
    bio: string;
    githubUrl: string;
  };
}

export const DEFAULT_SITE_SETTINGS: SiteSettingsBundle = {
  announcement: {
    enabled: true,
    text: "TERMINUS v0.6.0 is live — Persistent Engagement Graph, Proof-Tiered Critic & Closed-Loop Blue Team.",
    linkLabel: "Download v0.6.0",
    linkHref: "/products/terminus",
  },
  hero: {
    eyebrow: "FandC · Founders & Coders",
    headline: "Systems for controlled",
    headlineItalic: "agentic engineering.",
    subheadline:
      "FandC is an independent software studio founded by Sairaj M. Nadaf. We build local-first developer tools with deterministic policy boundaries, adversarial verification, and SHA-256 evidence.",
  },
  founder: {
    name: "Sairaj M. Nadaf",
    role: "Solo Founder · FandC (Founders & Coders)",
    bio: "Building developer infrastructure in the open—where autonomous coding agents cannot certify their own work, every action passes a deterministic policy gate, and every claim links to a SHA-256 evidence ledger.",
    githubUrl: "https://github.com/SairajMN/TERMINUS",
  },
};

function readSettingJson<T>(key: string, fallback: T): T {
  try {
    const db = getDb();
    const row = db
      .select()
      .from(siteSettings)
      .where(eq(siteSettings.key, key))
      .get();
    if (!row) return fallback;
    return { ...fallback, ...(JSON.parse(row.valueJson) as Partial<T>) };
  } catch {
    return fallback;
  }
}

export function getSiteSettings(): SiteSettingsBundle {
  return {
    announcement: readSettingJson(
      "announcement_bar",
      DEFAULT_SITE_SETTINGS.announcement
    ),
    hero: readSettingJson("hero_headline", DEFAULT_SITE_SETTINGS.hero),
    founder: readSettingJson("founder_bio", DEFAULT_SITE_SETTINGS.founder),
  };
}

export function saveSiteSettings(bundle: SiteSettingsBundle): void {
  const db = getDb();
  const now = Date.now();
  const pairs: Array<[string, unknown]> = [
    ["announcement_bar", bundle.announcement],
    ["hero_headline", bundle.hero],
    ["founder_bio", bundle.founder],
  ];

  for (const [key, val] of pairs) {
    const json = JSON.stringify(val);
    db.insert(siteSettings)
      .values({ key, valueJson: json, updatedAt: now })
      .onConflictDoUpdate({
        target: siteSettings.key,
        set: { valueJson: json, updatedAt: now },
      })
      .run();
  }
}
