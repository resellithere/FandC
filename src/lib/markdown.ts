import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeSlug from "rehype-slug";
import rehypeSanitize, { defaultSchema, type Options as SanitizeSchema } from "rehype-sanitize";
import rehypeStringify from "rehype-stringify";

export interface TocHeading {
  id: string;
  text: string;
  level: 2 | 3;
}

const strictSanitizeSchema: SanitizeSchema = {
  ...defaultSchema,
  tagNames: [
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "p",
    "a",
    "ul",
    "ol",
    "li",
    "blockquote",
    "code",
    "pre",
    "strong",
    "em",
    "del",
    "hr",
    "br",
    "table",
    "thead",
    "tbody",
    "tr",
    "th",
    "td",
    "img",
    "span",
  ],
  attributes: {
    ...defaultSchema.attributes,
    h1: ["id"],
    h2: ["id"],
    h3: ["id"],
    h4: ["id"],
    a: ["href", "title", "rel", "target"],
    img: ["src", "alt", "title", "width", "height"],
    code: [["className", /^language-[a-z0-9-]+$/i]],
    th: ["align"],
    td: ["align"],
  },
  protocols: {
    href: ["http", "https", "mailto"],
    src: ["http", "https"],
  },
};

export async function renderSanitizedMarkdown(markdown: string): Promise<string> {
  const file = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype, { allowDangerousHtml: false })
    .use(rehypeSlug)
    .use(rehypeSanitize, strictSanitizeSchema)
    .use(rehypeStringify)
    .process(markdown || "");

  return String(file);
}

export function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/[`*_~()[\]{}<>!?:;.,/\\|"'&]+/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

export function extractToc(markdown: string): TocHeading[] {
  const lines = (markdown || "").split("\n");
  const toc: TocHeading[] = [];
  let inFence = false;
  const used = new Map<string, number>();

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (trimmed.startsWith("```") || trimmed.startsWith("~~~")) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;

    const match = /^(#{2,3})\s+(.+)$/.exec(trimmed);
    if (!match) continue;
    const hashes = match[1];
    const headingText = match[2];
    if (!hashes || !headingText) continue;

    const level = hashes.length === 2 ? 2 : 3;
    const cleanText = headingText
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/[`*_~]/g, "")
      .trim();
    const base = slugifyHeading(cleanText) || "section";
    const count = used.get(base) ?? 0;
    used.set(base, count + 1);
    const rawId = count === 0 ? base : `${base}-${count}`;
    // Match rehype-sanitize default anti-DOM-clobbering prefix ("user-content-")
    const id = `user-content-${rawId}`;

    toc.push({ id, text: cleanText, level });
  }
  return toc;
}

export function estimateReadingTime(markdown: string): number {
  const words = (markdown || "")
    .replace(/```[\s\S]*?```/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(words / 210));
}
