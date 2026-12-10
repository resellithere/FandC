import { z } from "zod";

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(180),
  password: z.string().min(8, "Password must be at least 8 characters").max(256),
});

export const productInputSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(slugRegex, "Slug must be lowercase letters, numbers, and hyphens"),
  name: z.string().trim().min(2).max(120),
  tagline: z.string().trim().min(4).max(220),
  summary: z.string().trim().min(10).max(1200),
  heroMarkdown: z.string().min(10).max(60000),
  status: z.enum(["live", "beta", "in_progress"]),
  latestVersion: z.string().trim().min(1).max(40),
  repoUrl: z.string().trim().url().or(z.literal("")).default(""),
  npmPackage: z.string().trim().max(120).default(""),
  featured: z.boolean().default(false),
  sortOrder: z.number().int().min(0).max(9999).default(0),
});

export const postInputSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(140)
    .regex(slugRegex, "Slug must be lowercase letters, numbers, and hyphens"),
  title: z.string().trim().min(3).max(200),
  excerpt: z.string().trim().min(10).max(600),
  contentMarkdown: z.string().min(10).max(150000),
  coverImage: z.string().trim().max(400).default(""),
  category: z.enum(["build-log", "security", "release", "manifesto"]),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
  status: z.enum(["draft", "published"]),
  pinned: z.boolean().default(false),
});

export const docPageInputSchema = z.object({
  productId: z.string().trim().min(3).max(80),
  version: z.string().trim().min(1).max(40),
  section: z.string().trim().min(2).max(80),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(
      /^[a-z0-9]+(?:[-/][a-z0-9]+)*$/,
      "Slug must contain lowercase letters, numbers, hyphens, or path segments"
    ),
  title: z.string().trim().min(2).max(180),
  contentMarkdown: z.string().min(10).max(150000),
  sortOrder: z.number().int().min(0).max(9999).default(0),
  status: z.enum(["draft", "published"]),
});

export const docReorderSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string().min(3),
        sortOrder: z.number().int().min(0).max(9999),
        section: z.string().trim().min(2).max(80).optional(),
      })
    )
    .min(1)
    .max(200),
});

export const siteSettingsUpdateSchema = z.object({
  announcement: z.object({
    enabled: z.boolean(),
    text: z.string().trim().max(240),
    linkLabel: z.string().trim().max(60).optional().default(""),
    linkHref: z.string().trim().max(240).optional().default(""),
  }),
  hero: z.object({
    eyebrow: z.string().trim().min(2).max(100),
    headline: z.string().trim().min(4).max(180),
    headlineItalic: z.string().trim().max(120),
    subheadline: z.string().trim().min(10).max(500),
  }),
  founder: z.object({
    name: z.string().trim().min(2).max(100),
    role: z.string().trim().min(2).max(120),
    bio: z.string().trim().min(10).max(1500),
    githubUrl: z.string().trim().url(),
  }),
});

export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(8).max(256),
  newPassword: z
    .string()
    .min(12, "New password must be at least 12 characters")
    .max(256),
});

export const markdownPreviewSchema = z.object({
  markdown: z.string().max(160000),
});
