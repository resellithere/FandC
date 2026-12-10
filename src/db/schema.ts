import { sqliteTable, text, integer, uniqueIndex } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  totpSecret: text("totp_secret"),
  role: text("role").notNull().default("founder"),
  createdAt: integer("created_at").notNull(),
});

export const sessions = sqliteTable("sessions", {
  id: text("id").primaryKey(),
  tokenHash: text("token_hash").notNull().unique(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  ipAddress: text("ip_address").notNull(),
  userAgent: text("user_agent").notNull(),
  expiresAt: integer("expires_at").notNull(),
  createdAt: integer("created_at").notNull(),
});

export const loginAttempts = sqliteTable("login_attempts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  ipAddress: text("ip_address").notNull(),
  email: text("email").notNull(),
  attemptedAt: integer("attempted_at").notNull(),
  succeeded: integer("succeeded", { mode: "boolean" }).notNull(),
});

export const products = sqliteTable("products", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  tagline: text("tagline").notNull(),
  summary: text("summary").notNull(),
  heroMarkdown: text("hero_markdown").notNull(),
  status: text("status", { enum: ["live", "beta", "in_progress"] })
    .notNull()
    .default("live"),
  latestVersion: text("latest_version").notNull(),
  repoUrl: text("repo_url").notNull().default(""),
  npmPackage: text("npm_package").notNull().default(""),
  featured: integer("featured", { mode: "boolean" }).notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
  updatedAt: integer("updated_at").notNull(),
});

export const productReleases = sqliteTable("product_releases", {
  id: text("id").primaryKey(),
  productId: text("product_id")
    .notNull()
    .references(() => products.id, { onDelete: "cascade" }),
  version: text("version").notNull(),
  channel: text("channel", { enum: ["stable", "beta"] })
    .notNull()
    .default("stable"),
  changelogMarkdown: text("changelog_markdown").notNull(),
  artifactName: text("artifact_name").notNull(),
  artifactPath: text("artifact_path").notNull(),
  artifactType: text("artifact_type", {
    enum: ["vsix", "tgz", "script", "binary"],
  }).notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  sha256: text("sha256").notNull(),
  downloadCount: integer("download_count").notNull().default(0),
  publishedAt: integer("published_at").notNull(),
});

export const posts = sqliteTable("posts", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  excerpt: text("excerpt").notNull(),
  contentMarkdown: text("content_markdown").notNull(),
  coverImage: text("cover_image").notNull().default(""),
  category: text("category", {
    enum: ["build-log", "security", "release", "manifesto"],
  })
    .notNull()
    .default("build-log"),
  tagsJson: text("tags_json").notNull().default("[]"),
  status: text("status", { enum: ["draft", "published"] })
    .notNull()
    .default("draft"),
  pinned: integer("pinned", { mode: "boolean" }).notNull().default(false),
  readingTimeMin: integer("reading_time_min").notNull().default(3),
  publishedAt: integer("published_at"),
  updatedAt: integer("updated_at").notNull(),
});

export const docPages = sqliteTable(
  "doc_pages",
  {
    id: text("id").primaryKey(),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    version: text("version").notNull(),
    section: text("section").notNull(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    contentMarkdown: text("content_markdown").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    status: text("status", { enum: ["draft", "published"] })
      .notNull()
      .default("published"),
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [
    uniqueIndex("doc_pages_product_version_slug_idx").on(
      table.productId,
      table.version,
      table.slug
    ),
  ]
);

export const mediaAssets = sqliteTable("media_assets", {
  id: text("id").primaryKey(),
  filename: text("filename").notNull(),
  storagePath: text("storage_path").notNull(),
  mimeType: text("mime_type").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  sha256: text("sha256").notNull(),
  uploadedAt: integer("uploaded_at").notNull(),
});

export const siteSettings = sqliteTable("site_settings", {
  key: text("key").primaryKey(),
  valueJson: text("value_json").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

export const auditLogs = sqliteTable("audit_logs", {
  id: text("id").primaryKey(),
  actorId: text("actor_id"),
  action: text("action").notNull(),
  targetType: text("target_type").notNull(),
  targetId: text("target_id").notNull(),
  metadataJson: text("metadata_json").notNull().default("{}"),
  ipAddress: text("ip_address").notNull(),
  createdAt: integer("created_at").notNull(),
});
