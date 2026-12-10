import fs from "node:fs";
import path from "node:path";
import { eq, sql } from "drizzle-orm";
import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import * as schema from "@/db/schema";
import {
  auditLogs,
  docPages,
  mediaAssets,
  posts,
  productReleases,
  products,
  siteSettings,
  users,
} from "@/db/schema";
import { hashPasswordScrypt, newId, sha256Hex } from "./crypto";
import { estimateReadingTime } from "./markdown";
import { DEFAULT_SITE_SETTINGS } from "./settings";

// Verified baseline digests in case serverless static assets are served solely by CDN
const FALLBACK_ARTIFACTS: Record<
  string,
  { sizeBytes: number; sha256: string }
> = {
  "terminus-vscode-0.6.0.vsix": {
    sizeBytes: 432650,
    sha256: "284c9f4b2bb679a7fa66fde94a70f8f70a4a6a49412bb9d48577df34aaf4466f",
  },
  "terminus-agent-0.6.0.tgz": {
    sizeBytes: 533772,
    sha256: "69a5cf717989840459f2ffd696f0ca3650218dc6948bd79c63a4cd89e906dbab",
  },
  "install.sh": {
    sizeBytes: 769,
    sha256: "8b3668e914f84eb35d1e5d678c493654ab3a3a83efdb570b5c08660bd3c94877",
  },
  "terminus-sample-report.sarif": {
    sizeBytes: 1702,
    sha256: "a8e7a561e6e1cc4b2be0d20b67d70ca139543cb1f78898e40b1817b4bc798f8c",
  },
  "terminus-sample-report.md": {
    sizeBytes: 871,
    sha256: "20b8f07d57bd12fb09626a5ccab14bfcf7a5680df10f86b27f41ea6952716058",
  },
};

function inspectArtifact(filename: string): {
  storagePath: string;
  sizeBytes: number;
  sha256: string;
} {
  const abs = path.resolve(process.cwd(), "public", "uploads", filename);
  if (fs.existsSync(abs)) {
    const buf = fs.readFileSync(abs);
    return {
      storagePath: `/uploads/${filename}`,
      sizeBytes: buf.byteLength,
      sha256: sha256Hex(buf),
    };
  }
  const fallback = FALLBACK_ARTIFACTS[filename];
  if (fallback) {
    return {
      storagePath: `/uploads/${filename}`,
      sizeBytes: fallback.sizeBytes,
      sha256: fallback.sha256,
    };
  }
  throw new Error(`Missing expected seed artifact at ${abs}`);
}

export function seedPlatformDatabase(
  db: BetterSQLite3Database<typeof schema>,
  options?: {
    adminEmail?: string;
    adminPassword?: string;
    requireAdminCredentials?: boolean;
  }
): {
  founderEmail: string | null;
  vsixSha256: string;
  tgzSha256: string;
  releasesCount: number;
  docsCount: number;
  postsCount: number;
} {
  const now = Date.now();
  const adminEmail = (
    options?.adminEmail ?? process.env.ADMIN_EMAIL ?? ""
  )
    .trim()
    .toLowerCase();
  const adminPassword = options?.adminPassword ?? process.env.ADMIN_PASSWORD ?? "";

  if (options?.requireAdminCredentials) {
    if (!adminEmail || adminPassword.length < 8) {
      throw new Error(
        "ADMIN_EMAIL and ADMIN_PASSWORD (>= 8 chars) must be set in environment."
      );
    }
  }

  let founderId: string | null = null;
  if (adminEmail && adminPassword.length >= 8) {
    const passwordHash = hashPasswordScrypt(adminPassword);
    const existingUser = db
      .select()
      .from(users)
      .where(eq(users.email, adminEmail))
      .get();

    founderId = existingUser?.id ?? "usr_founder_sairaj";
    if (existingUser) {
      db.update(users)
        .set({
          name: "Sairaj M. Nadaf",
          passwordHash,
          role: "founder",
        })
        .where(eq(users.id, existingUser.id))
        .run();
    } else {
      db.insert(users)
        .values({
          id: founderId,
          email: adminEmail,
          name: "Sairaj M. Nadaf",
          passwordHash,
          totpSecret: null,
          role: "founder",
          createdAt: now,
        })
        .run();
    }
  }

  // Site settings
  const settingPairs: Array<[string, unknown]> = [
    ["announcement_bar", DEFAULT_SITE_SETTINGS.announcement],
    ["hero_headline", DEFAULT_SITE_SETTINGS.hero],
    ["founder_bio", DEFAULT_SITE_SETTINGS.founder],
  ];
  for (const [key, val] of settingPairs) {
    const json = JSON.stringify(val);
    db.insert(siteSettings)
      .values({ key, valueJson: json, updatedAt: now })
      .onConflictDoUpdate({
        target: siteSettings.key,
        set: { valueJson: json, updatedAt: now },
      })
      .run();
  }

  // Flagship Product #1: TERMINUS v0.6.0
  const terminusId = "prod_terminus";
  const terminusHeroMd = `## Not another agent. A better way to run one.

TERMINUS puts the harness, permissions, and cryptographic verification around the model—so every workflow stays inspectable from the first instruction to the final verified diff.

### Core Architectural Invariants

- **Workers cannot self-certify:** Every task runs under \`VerificationStateMachine\` and records tamper-evident proof records inside the SHA-256 \`EvidenceLedger\`.
- **20 Hard-Deny Policy Rules:** \`PermissionEngine\` separates \`READ\`, \`WRITE\`, and \`EXEC\` tiers. Local policy (\`~/.terminus/policy.local.json\`) can tighten rules—never silently loosen them.
- **10 Specialist Harnesses:** Bounded parallel read-only analysts (\`SecurityAuditHarness\`, \`RedTeamPentesterHarness\`, \`CodeReviewerHarness\`, \`RepositoryAnalystHarness\`) paired with sequential write-capable builders (\`PrincipalArchitectHarness\`, \`BackendHarness\`, \`BlueTeamDefenderHarness\`, \`StaffUIUXDesignerHarness\`, \`DevOpsSREHarness\`, \`DebuggingHarness\`).
- **Closed-Loop Red/Blue DAST v2:** Auto-discovers multi-framework HTTP surfaces, filters scanner noise through the Proof-Tiered Critic, patches vulnerabilities fail-closed, generates regression tests, and re-runs failing probes until \`FIXED_VERIFIED\`.

\`\`\`bash
npm install -g terminus-agent && terminus --doctor
terminus --blueteam --dast http://127.0.0.1:3000 --fix --sarif out.sarif
\`\`\`
`;

  db.insert(products)
    .values({
      id: terminusId,
      slug: "terminus",
      name: "TERMINUS",
      tagline: "The agentic workflow. Under your control.",
      summary:
        "Controlled multi-agent execution system across your terminal and VS Code / Antigravity IDE—with 10 specialist harnesses, 20 hard-deny policy boundaries, Red/Blue DAST v2, Proof-Tiered Critic, and a SHA-256 Evidence Ledger.",
      heroMarkdown: terminusHeroMd,
      status: "live",
      latestVersion: "0.6.0",
      repoUrl: "https://github.com/SairajMN/TERMINUS",
      npmPackage: "terminus-agent",
      featured: true,
      sortOrder: 1,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: products.id,
      set: {
        name: "TERMINUS",
        tagline: "The agentic workflow. Under your control.",
        latestVersion: "0.6.0",
        heroMarkdown: terminusHeroMd,
        status: "live",
        featured: true,
        updatedAt: now,
      },
    })
    .run();

  db.insert(products)
    .values({
      id: "prod_ledger_ci",
      slug: "attest",
      name: "ATTEST",
      tagline: "Cryptographic release provenance for solo & small-team repos.",
      summary:
        "Zero-config SARIF + SHA-256 build attestation gate for GitHub Actions and local monorepos. Verifies that every merged PR passed deterministic Red/Blue regression probes.",
      heroMarkdown: `## Cryptographic Release Provenance

ATTEST pairs with TERMINUS SARIF 2.1.0 outputs and SHA-256 Evidence Ledgers to sign and verify local-first release tarballs without external SaaS lock-in.

Currently in internal dogfooding at FandC.`,
      status: "in_progress",
      latestVersion: "0.1.0-alpha",
      repoUrl: "https://github.com/SairajMN/TERMINUS",
      npmPackage: "",
      featured: false,
      sortOrder: 2,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: products.id,
      set: { updatedAt: now },
    })
    .run();

  const vsixInfo = inspectArtifact("terminus-vscode-0.6.0.vsix");
  const tgzInfo = inspectArtifact("terminus-agent-0.6.0.tgz");
  const shInfo = inspectArtifact("install.sh");
  const sarifInfo = inspectArtifact("terminus-sample-report.sarif");
  const reportMdInfo = inspectArtifact("terminus-sample-report.md");

  const releasesSeed = [
    {
      id: "rel_terminus_060_vsix",
      productId: terminusId,
      version: "0.6.0",
      channel: "stable" as const,
      changelogMarkdown: `### TERMINUS IDE Extension v0.6.0 (\`.vsix\`)
- Added **Terminal Frame Activity Bar** & full workspace editor tab (\`Cmd+Shift+T\` / \`Ctrl+Shift+T\`).
- Interactive **Red/Blue Security v2 Console** with Proof-Tiered Critic badges (\`confirmed\`, \`fixed_verified\`, \`false_positive\`).
- Integrated **Skills Quarantine** SHA-256 approval inspector and 12 MCP connector presets.`,
      artifactName: "terminus-vscode-0.6.0.vsix",
      artifactPath: vsixInfo.storagePath,
      artifactType: "vsix" as const,
      sizeBytes: vsixInfo.sizeBytes,
      sha256: vsixInfo.sha256,
      publishedAt: Date.parse("2026-12-09T10:00:00Z"),
    },
    {
      id: "rel_terminus_060_tgz",
      productId: terminusId,
      version: "0.6.0",
      channel: "stable" as const,
      changelogMarkdown: `### TERMINUS CLI & Runtime v0.6.0 (\`.tgz\`)
- **Persistent Engagement Graph:** Multi-framework route auto-discovery and SQLite-persisted \`SecurityWorldState\`.
- **Yen's K-Shortest Attack Chains** (\`/redteam chains\`) + Proof-Tiered Critic false-positive suppression.
- **Closed-Loop Blue Team Re-Verification:** Patches source fail-closed, emits standalone regression tests, and re-runs probes (198/198 tests passing).
- **SARIF 2.1.0 Export:** \`terminus --redteam --sarif terminus.sarif\` for GitHub Code Scanning.`,
      artifactName: "terminus-agent-0.6.0.tgz",
      artifactPath: tgzInfo.storagePath,
      artifactType: "tgz" as const,
      sizeBytes: tgzInfo.sizeBytes,
      sha256: tgzInfo.sha256,
      publishedAt: Date.parse("2026-12-09T09:30:00Z"),
    },
    {
      id: "rel_terminus_060_sh",
      productId: terminusId,
      version: "0.6.0",
      channel: "stable" as const,
      changelogMarkdown: `### POSIX Bootstrap Installer (\`install.sh\`)
- Verifies Node.js >= 22.5 or Bun >= 1.2 runtime prerequisites, installs \`terminus-agent@0.6.0\`, and executes \`terminus --doctor\`.`,
      artifactName: "install.sh",
      artifactPath: shInfo.storagePath,
      artifactType: "script" as const,
      sizeBytes: shInfo.sizeBytes,
      sha256: shInfo.sha256,
      publishedAt: Date.parse("2026-12-09T09:00:00Z"),
    },
  ];

  for (const rel of releasesSeed) {
    const existing = db
      .select()
      .from(productReleases)
      .where(eq(productReleases.id, rel.id))
      .get();
    if (existing) {
      db.update(productReleases)
        .set({
          sha256: rel.sha256,
          sizeBytes: rel.sizeBytes,
          changelogMarkdown: rel.changelogMarkdown,
        })
        .where(eq(productReleases.id, rel.id))
        .run();
    } else {
      db.insert(productReleases)
        .values({ ...rel, downloadCount: 0 })
        .run();
    }
  }

  const mediaSeed = [
    {
      id: "med_vsix_060",
      filename: "terminus-vscode-0.6.0.vsix",
      mimeType: "application/octet-stream",
      ...vsixInfo,
    },
    {
      id: "med_tgz_060",
      filename: "terminus-agent-0.6.0.tgz",
      mimeType: "application/gzip",
      ...tgzInfo,
    },
    {
      id: "med_install_sh",
      filename: "install.sh",
      mimeType: "text/x-shellscript",
      ...shInfo,
    },
    {
      id: "med_sample_sarif",
      filename: "terminus-sample-report.sarif",
      mimeType: "application/json",
      ...sarifInfo,
    },
    {
      id: "med_sample_md",
      filename: "terminus-sample-report.md",
      mimeType: "text/markdown",
      ...reportMdInfo,
    },
  ];

  for (const asset of mediaSeed) {
    db.insert(mediaAssets)
      .values({
        id: asset.id,
        filename: asset.filename,
        storagePath: asset.storagePath,
        mimeType: asset.mimeType,
        sizeBytes: asset.sizeBytes,
        sha256: asset.sha256,
        uploadedAt: now,
      })
      .onConflictDoUpdate({
        target: mediaAssets.id,
        set: {
          sizeBytes: asset.sizeBytes,
          sha256: asset.sha256,
        },
      })
      .run();
  }

  const docsSeed = [
    {
      id: "doc_term_quickstart",
      productId: terminusId,
      version: "0.6.0",
      section: "Getting Started",
      slug: "quickstart",
      title: "Quickstart & BYOK Setup",
      sortOrder: 10,
      contentMarkdown: `## Install & Verify Your Environment

Install the TERMINUS CLI globally via npm or Bun, then verify your Node/Bun runtime, Git binary, and credential permissions (\`0600\`) using \`--doctor\`:

\`\`\`bash
npm install -g terminus-agent && terminus --doctor
\`\`\`

Prefer offline installation? Download \`terminus-agent-0.6.0.tgz\` or \`terminus-vscode-0.6.0.vsix\` directly from the [TERMINUS Product & Downloads page](/products/terminus) and verify the SHA-256 digest before installing:

\`\`\`bash
shasum -a 256 terminus-agent-0.6.0.tgz
npm install -g ./terminus-agent-0.6.0.tgz
\`\`\`

## Configure BYOK Provider Keys

TERMINUS reads keys from \`~/.terminus/.env\` (created automatically with \`0600\` owner-only permissions) or your active shell environment. Configure a key cleanly from the CLI:

\`\`\`bash
terminus --set-key nebius YOUR_NEBIUS_API_KEY
\`\`\`

### Supported 8 BYOK Providers

\`\`\`bash
NEBIUS_API_KEY=...       # Default (Nemotron, Qwen3, DeepSeek, MiniMax)
ANTHROPIC_API_KEY=...    # Claude Sonnet / Opus / Haiku
OPENAI_API_KEY=...       # GPT-5.4 / GPT-4o
GEMINI_API_KEY=...       # Google Gemini
OPENROUTER_API_KEY=...   # OpenRouter gateway
DEEPSEEK_API_KEY=...     # DeepSeek direct API
GROQ_API_KEY=...         # Groq LPU
TAVILY_API_KEY=tvly-...  # Optional cited web research
\`\`\`

Switch providers or models live at any point inside the interactive REPL with \`/model\`.

## Run Your First Verified Task

Pass \`--orchestrate\` to engage the multi-agent \`VerificationStateMachine\` and SHA-256 \`EvidenceLedger\`:

\`\`\`bash
terminus --orchestrate "add Zod validation to /api/signup and run unit tests"
\`\`\`

### Execution Permission Modes

- \`--mode ask\` — Read-only Q&A; zero file writes or mutating shell commands.
- \`--mode plan\` — Maps affected files and proposes an explicit implementation plan for human approval before editing.
- \`--mode act\` — Default interactive mode; auto-allows safe reads/tests and prompts on medium/high-impact mutations.
- \`--mode audit\` — Zero-write SAST/SCA review mode with exact \`file:line\` evidence.`,
    },
    {
      id: "doc_term_user_guide",
      productId: terminusId,
      version: "0.6.0",
      section: "Getting Started",
      slug: "user-guide",
      title: "Full User Guide & Workflows",
      sortOrder: 20,
      contentMarkdown: `## Practical Walkthrough (v0.6.0)

This guide walks through daily engineering workflows with TERMINUS across terminal, local web GUI, and VS Code / Antigravity IDE.

## Running Closed-Loop Red & Blue Team Sweeps

Run static SAST + SCA + attack-surface discovery across any repository, or pass \`--dast http://127.0.0.1:PORT\` against a running local dev server:

\`\`\`bash
terminus --redteam --dast http://127.0.0.1:3000
\`\`\`

To filter findings through the **Proof-Tiered Critic**, apply fail-closed source hardening, generate standalone regression tests, re-verify fixes, and emit a SARIF 2.1.0 report:

\`\`\`bash
terminus --blueteam --dast http://127.0.0.1:3000 --fix --sarif .terminus/security.sarif
\`\`\`

Inside the interactive REPL, inspect persisted SQLite engagement state without re-scanning:

- \`/redteam surface\` — View auto-discovered routes, query/body parameters, and auth boundaries.
- \`/redteam chains\` — Inspect Yen's K-shortest multi-hop exploit chains.
- \`/redteam report md\` — Export human-readable Markdown findings ledger.
- \`/redteam report sarif\` — Export SARIF 2.1.0 JSON for CI gates.

## Skills Quarantine, MCP Connectors & Project Rules

- **Project Rules:** Place \`AGENTS.md\` or \`TERMINUS.md\` in your repository root; TERMINUS ranks them highest in anchored context.
- **Skills Quarantine:** External \`SKILL.md\` playbooks placed in \`~/.terminus/skills-imported\` remain quarantined until you inspect and approve their SHA-256 digest via \`terminus --skills\` or \`terminus --approve-skill <name>\`.
- **MCP Connectors:** Run \`terminus --mcp\` to browse and test the 12 built-in stdio/SSE presets (GitHub, GitLab, Postgres, SQLite, Docker, Sentry, Linear, Filesystem).
- **Rollbacks & Replay:** Use \`/undo\` in the REPL to restore pre-edit snapshots, or \`terminus --replay <session-id>\` to audit any historical run.`,
    },
    {
      id: "doc_term_cli_ref",
      productId: terminusId,
      version: "0.6.0",
      section: "CLI Reference",
      slug: "cli-flags-and-repl",
      title: "CLI Flags & REPL Slash Commands",
      sortOrder: 30,
      contentMarkdown: `## CLI Flags Reference

| Flag | Description |
| :--- | :--- |
| \`--mode <m>\` | Execution mode: \`act\` (default), \`plan\`, \`orchestrate\`, \`audit\`, \`ask\`, \`auto\`. |
| \`--orchestrate\` | Run task via \`MasterOrchestrator\` with \`VerificationStateMachine\` and SHA-256 \`EvidenceLedger\`. |
| \`--agent <name>\` | Execute directly with a named specialist harness (e.g. \`StaffUIUXDesignerHarness\`). |
| \`--agents\` | List all 10 specialist agents and their filesystem/shell contracts. |
| \`--redteam\` | Run Red Team campaign + Surface Mapper + SAST/SCA + Chain Correlator. |
| \`--dast <url>\` | Loopback HTTP target for Red Team DAST v2 (\`127.0.0.1\` / \`localhost\` strictly enforced). |
| \`--blueteam\` | Run Red Team + Proof-Tiered Critic triage and regression test preview. |
| \`--fix\` | With \`--blueteam\`: apply fail-closed patches, write regression tests, and re-verify probes. |
| \`--sarif <path>\` | Export findings as SARIF 2.1.0 JSON for GitHub Code Scanning / CI gates. |
| \`--gui [--port n]\` | Launch local OLED dark Workspace UI HTTP/SSE server (default port \`4190\`). |
| \`--provider <p>\` | Select BYOK provider: \`nebius\`, \`anthropic\`, \`openai\`, \`gemini\`, \`openrouter\`, \`deepseek\`, \`groq\`, \`ollama\`. |
| \`--model <id>\` | Override active model ID for the selected provider. |
| \`--set-key <p> <k>\` | Persist provider API key to \`~/.terminus/credentials\` (\`0600\`). |
| \`--skills\` | Launch interactive Skills Studio & SHA-256 quarantine inspector. |
| \`--mcp / --test-mcp\` | Browse 12 MCP presets interactively or measure tool discovery latency. |
| \`--doctor\` | Run environment, runtime, Git, and credential permission diagnostics. |

## Interactive REPL Slash Commands

Running \`terminus\` with no positional arguments launches the interactive TUI REPL:

\`\`\`text
/agent                       Interactive selector for the 10 specialist agents
/model                       Switch BYOK provider & model live
/key <provider> <key>        Persist API key for provider
/mode <ask|plan|audit|act>   Switch execution permission mode
/redteam [url]               Run Red Team + SAST/SCA (+ optional loopback DAST URL)
/redteam surface             Print auto-discovered routes, params, and auth boundaries
/redteam chains              Print Yen's K-shortest multi-hop risk chains
/redteam report [md|sarif]   Write .terminus/security-report.{md,sarif}
/blueteam [url] [--fix]      Run Red Team + Critic + Blue Team (--fix patches & re-verifies)
/orchestrate <task>          Execute task under verified multi-agent orchestrator
/diff · /undo · /review      Inspect git diff, restore pre-edit snapshots, or run SAST review
\`\`\``,
    },
    {
      id: "doc_term_harnesses",
      productId: terminusId,
      version: "0.6.0",
      section: "CLI Reference",
      slug: "specialist-harnesses",
      title: "10 Specialist Harnesses & Contracts",
      sortOrder: 40,
      contentMarkdown: `## Object-Oriented Harness Inheritance

Defined in \`packages/agent-runtime/src/harness.ts\`. Read-only specialists execute concurrently in bounded waves (\`maxParallelAgents = 4\`), while write-capable specialists execute sequentially under pre-edit snapshot protection.

| Harness | Filesystem | Shell | Primary Craft |
| :--- | :--- | :--- | :--- |
| \`StaffUIUXDesignerHarness\` | Workspace R/W | Full | Editorial responsive UI/UX, \`tabular-nums\`, zero slop |
| \`PrincipalArchitectHarness\` | Workspace R/W | Full | Schema-first Zod/TS contracts & blast-radius planning |
| \`BackendHarness\` | Workspace R/W | Full | Validated API routes, fail-closed auth, parameterized SQL |
| \`DevOpsSREHarness\` | Workspace R/W | Full | Non-root containers, SHA-pinned CI, \`/healthz\` |
| \`RedTeamPentesterHarness\` | Read-only | Restricted | OWASP + \`ASI01-10\` probing & loopback \`dast_probe\` |
| \`BlueTeamDefenderHarness\` | Workspace R/W | Full | Critic triage, fail-closed fixes, standalone regression tests |
| \`SecurityAuditHarness\` | Read-only | None | 26-rule SAST audit with exact \`file:line\` citations |
| \`DebuggingHarness\` | Workspace R/W | Full | Root-cause fault isolation without weakening assertions |
| \`CodeReviewerHarness\` | Read-only | None | Diff-focused correctness & edge-case inspection |
| \`RepositoryAnalystHarness\` | Read-only | None | Fast symbol & module dependency mapping |

## SHA-256 Evidence Ledger

Every tool execution, test run, and DAST probe appends a hash-chained record to \`EvidenceLedger\`. An orchestrator run transitions to \`VERIFIED\` only when an independent verifier or test probe confirms the exit status and hash link.`,
    },
    {
      id: "doc_term_security_v2",
      productId: terminusId,
      version: "0.6.0",
      section: "Security v2",
      slug: "dast-critic-and-policy",
      title: "Red/Blue DAST v2, Critic & Policy Gate",
      sortOrder: 50,
      contentMarkdown: `## 26-Rule SAST, SCA & Structured Parsers

\`packages/agent-runtime/src/sast.ts\` scans TypeScript, JavaScript, Python, and YAML sources using multiline windows and comment filtering—while still catching **Trojan Source** Unicode bidi smuggling inside comments. Inline suppressions require an explicit \`// terminus-ignore: RULE-ID\` reason.

\`sca.ts\` audits \`package.json\` and \`requirements.txt\` for high/critical CVEs, unencrypted \`http://\` tarballs, dangerous lifecycle install hooks, and unignored \`.env\` files.

## Loopback DAST v2 & Proof-Tiered Critic

\`LoopbackDastProber\` enforces \`assertLoopbackTarget()\` before every socket connection—blocking non-loopback hosts, URL userinfo credentials, and cross-origin HTTP redirects. It executes baseline-calibrated \`GET\` and \`POST\` JSON probes for SQLi, XSS, SSRF, auth bypass, and command injection.

\`critic.ts\` evaluates raw findings into four deterministic tiers:

1. \`confirmed\` — Reproducible exploit response or exact AST/sink proof.
2. \`suspected\` — Heuristic match awaiting dynamic confirmation.
3. \`false_positive\` — Suppressed (e.g. missing browser CSP header on a pure JSON API endpoint).
4. \`fixed_verified\` — Blue Team patch applied AND previously failing Red Team probe now passes cleanly.

## Zero-Trust Policy & 20 Hard-Deny Invariants

\`PermissionEngine\` enforces 20 non-overridable hard-deny invariants (SSH/cloud credential reads, \`git push --force\`, \`curl | sh\` pipe-to-shell, raw block device writes) and accepts tighten-only overrides in \`~/.terminus/policy.local.json\`.

## SARIF 2.1.0 & GitHub Actions CI Gate

\`\`\`yaml
- name: Run TERMINUS Security Gate
  run: npx terminus-agent --redteam --sarif terminus.sarif
- name: Upload SARIF
  uses: github/codeql-action/upload-sarif@v3
  with:
    sarif_file: terminus.sarif
\`\`\``,
    },
    {
      id: "doc_term_ide_ext",
      productId: terminusId,
      version: "0.6.0",
      section: "IDE Extension",
      slug: "vscode-and-gui",
      title: "VS Code Extension & Local Web GUI",
      sortOrder: 60,
      contentMarkdown: `## Installing the VS Code / Antigravity Extension (\`.vsix\`)

Download \`terminus-vscode-0.6.0.vsix\` from [TERMINUS Downloads](/products/terminus) and install via CLI or the Extensions panel:

\`\`\`bash
code --install-extension terminus-vscode-0.6.0.vsix
\`\`\`

### Manual IDE Installation

1. Press \`Cmd+Shift+X\` (Extensions) in VS Code or Antigravity IDE.
2. Open the \`...\` menu in the top-right corner of the Extensions sidebar and choose **Install from VSIX...**
3. Select \`terminus-vscode-0.6.0.vsix\` and reload when prompted.
4. Press \`Cmd+Shift+T\` (\`Ctrl+Shift+T\` on Linux/Windows) to open the full TERMINUS Workspace tab.

## Local Browser Workspace GUI

Running \`terminus --gui\` (default port \`4190\`) starts a loopback-bound OLED dark workspace interface featuring live SSE agent activity, interactive policy tier inspection (\`READ\` / \`WRITE\` / \`EXEC\`), diff approval cards, and Red/Blue campaign timelines.`,
    },
    {
      id: "doc_term_050_overview",
      productId: terminusId,
      version: "0.5.0",
      section: "Getting Started",
      slug: "quickstart",
      title: "Quickstart (Legacy v0.5.0)",
      sortOrder: 10,
      contentMarkdown: `## TERMINUS v0.5.0 Legacy Overview

TERMINUS \`v0.5.0\` introduced the initial 10 role-scoped specialist harnesses, 26-rule OWASP + Agentic \`ASI01-10\` SAST scanner, SHA-256 \`EvidenceLedger\`, and 8-provider BYOK routing.

> Upgrade to **v0.6.0** for SQLite-persisted \`SecurityWorldState\`, Yen's K-shortest attack chains, the Proof-Tiered Critic, SARIF 2.1.0 export, and closed-loop Blue Team re-verification.

\`\`\`bash
npm install -g terminus-agent@latest
\`\`\``,
    },
  ];

  for (const doc of docsSeed) {
    db.insert(docPages)
      .values({
        ...doc,
        status: "published",
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: docPages.id,
        set: {
          title: doc.title,
          section: doc.section,
          contentMarkdown: doc.contentMarkdown,
          sortOrder: doc.sortOrder,
          updatedAt: now,
        },
      })
      .run();
  }

  const postsSeed = [
    {
      id: "post_start_no_ending",
      slug: "the-start-with-no-ending",
      title: "The start, with no ending",
      excerpt:
        "Why I started FandC (Founders & Coders) to build developer infrastructure in the open—logs, failing security probes, and SHA-256 fixes included—starting with TERMINUS v0.6.0.",
      category: "manifesto" as const,
      tags: ["fandc", "terminus", "founder-notes", "architecture"],
      pinned: true,
      publishedAt: Date.parse("2026-12-09T08:00:00Z"),
      contentMarkdown: `When you start building developer tools solo, it is dangerously easy to go silent overthinking how every rough commit or early architecture experiment will look from the outside.

**FandC (Founders & Coders)** started with a simple decision: stop hiding behind polish-theater and ship real systems in the open—logs, dashboards, failing probes, and cryptographic fixes included.

## Why Agentic Coding Needs a Harness, Not Hype

Wiring an LLM to \`write_file\` and \`exec\` takes an afternoon. Making an autonomous coding system safe, inspectable, and reliable on real codebases is where almost everything breaks:

- Agents hallucinate passing test suites when an exit code goes unchecked.
- Unscoped shell tools silently leak environment secrets or introduce SSRF and SQLi sinks.
- Single-loop workers grade their own homework and mark broken tasks "complete."

> One rule drives every line of TERMINUS: **workers cannot certify their own work.**

Every claim in TERMINUS must link back to a tamper-evident SHA-256 \`EvidenceLedger\`, every tool call passes through a deterministic 20-invariant \`PermissionEngine\`, and every security patch must survive an independent Red Team re-test before reaching \`FIXED_VERIFIED\`.

## From v0.1.0 to v0.6.0 in 55 Commits

Over the past two months, TERMINUS evolved from a strict TypeScript runtime and SQLite policy store (\`v0.1.0\`) into a full multi-surface system (\`v0.6.0\`):

1. **Deterministic Policy Gate:** Separate \`READ\`, \`WRITE\`, and \`EXEC\` permission tiers with tighten-only local overrides.
2. **10 Role-Scoped Harnesses:** Concurrent read-only analysts and sequential snapshot-backed builders.
3. **Closed-Loop Red/Blue DAST v2:** Auto-discovered routes, Yen's K-shortest attack chains, a Proof-Tiered Critic that eliminates scanner noise, and automatic regression tests.
4. **Terminal + Editor Parity:** Single-command CLI (\`terminus-agent\`), local OLED dark web GUI (\`--gui\`), and native VS Code / Antigravity extension (\`.vsix\`).

## What Comes Next at FandC

This platform you are reading on is itself local-first, SQLite-backed, and built with the exact editorial craft we want in all FandC software: warm alabaster paper, crisp monospace checksums, zero telemetry bloat, and verified release artifacts.

This is the start, with no ending. Grab the [TERMINUS v0.6.0 CLI or VS Code extension](/products/terminus), inspect the SHA-256 digests, and build with boundaries under your control.

— **Sairaj M. Nadaf**, Solo Founder, FandC`,
    },
    {
      id: "post_evidence_ledger",
      slug: "workers-cannot-self-certify-sha256-evidence-ledger",
      title: "Workers cannot self-certify: inside the SHA-256 Evidence Ledger",
      excerpt:
        "How TERMINUS separates task execution from verification using hash-chained tool receipts and a deterministic VerificationStateMachine.",
      category: "build-log" as const,
      tags: ["terminus", "verification", "sha256", "agents"],
      pinned: false,
      publishedAt: Date.parse("2026-12-06T14:00:00Z"),
      contentMarkdown: `Most multi-agent wrappers treat verification as another prompt: *"Are you sure your code works?"* Unsurprisingly, the same model that wrote the bug cheerfully answers *"Yes, everything is tested and ready."*

In TERMINUS, verification is a state machine enforced in TypeScript—never a self-reported LLM string.

## Hash-Chained Execution Receipts

Whenever a specialist harness invokes a tool—whether reading a route file, applying a patch, or running \`npm test\`—the runtime records an immutable receipt in \`EvidenceLedger\`:

\`\`\`text
recordHash = SHA256(prevHash + timestamp + harnessId + toolName + argsDigest + exitCode + outputDigest)
\`\`\`

Because \`VerificationStateMachine\` requires concrete receipts (a zero-exit test execution or a post-patch DAST probe receipt) issued *after* the last file write timestamp, a worker physically cannot transition a task to \`VERIFIED\` by claiming tests passed in prose.

## Pre-Edit Snapshots & Instant Rollback

Before any write-capable harness touches disk, TERMINUS snapshots the target file digest. If a downstream verification gate or Red Team probe fails, \`/undo\` restores the exact pre-edit state deterministically.`,
    },
    {
      id: "post_proof_tiered_critic",
      slug: "closed-loop-red-blue-dast-v2-proof-tiered-critic",
      title: "Closed-loop Red/Blue DAST v2 & why Proof-Tiered Critics beat raw scanners",
      excerpt:
        "Raw DAST scanners drown developers in false-positive header warnings. Here is how TERMINUS v0.6.0 pairs loopback probing with a Proof-Tiered Critic and automated Blue Team re-verification.",
      category: "security" as const,
      tags: ["security", "dast", "sarif", "red-team"],
      pinned: false,
      publishedAt: Date.parse("2026-12-09T09:45:00Z"),
      contentMarkdown: `Security tools fail developers in two opposite ways: noisy static regexes flag every test fixture as a critical vulnerability, while auto-fix bots apply blind patches without checking if the exploit actually closed.

TERMINUS \`v0.6.0\` closes that loop end to end.

## Step 1: Loopback-Only Surface Discovery

\`LoopbackDastProber\` maps routes across Next.js, Express, Fastify, Hono, and Python frameworks, then enforces \`assertLoopbackTarget()\` so active probes can only target \`127.0.0.1\` or \`localhost\`—never external networks, never following off-host redirects.

## Step 2: Proof-Tiered Critic Calibration

Every raw SAST, SCA, or DAST signal passes through \`critic.ts\`, which classifies evidence into four tiers:

- \`confirmed\` — Differential baseline proof (e.g., SQL error delta or reflected unescaped payload in \`text/html\`).
- \`suspected\` — Sink reachable without runtime confirmation yet.
- \`false_positive\` — Automatically suppressed (such as browser framing headers on pure \`application/json\` endpoints).
- \`fixed_verified\` — Blue Team patch applied **and** re-probed clean.

## Step 3: Fail-Closed Patching & SARIF 2.1.0

Run a single command locally or in CI:

\`\`\`bash
terminus --blueteam --dast http://127.0.0.1:3000 --fix --sarif .terminus/security.sarif
\`\`\`

Every confirmed vulnerability gets a minimal source patch, a standalone regression test, an independent re-probe, and a GitHub Code Scanning SARIF artifact.`,
    },
  ];

  for (const post of postsSeed) {
    const readingTimeMin = estimateReadingTime(post.contentMarkdown);
    db.insert(posts)
      .values({
        id: post.id,
        slug: post.slug,
        title: post.title,
        excerpt: post.excerpt,
        contentMarkdown: post.contentMarkdown,
        coverImage: "",
        category: post.category,
        tagsJson: JSON.stringify(post.tags),
        status: "published",
        pinned: post.pinned,
        readingTimeMin,
        publishedAt: post.publishedAt,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: posts.id,
        set: {
          title: post.title,
          excerpt: post.excerpt,
          contentMarkdown: post.contentMarkdown,
          tagsJson: JSON.stringify(post.tags),
          readingTimeMin,
          pinned: post.pinned,
          updatedAt: now,
        },
      })
      .run();
  }

  db.insert(auditLogs)
    .values({
      id: newId("aud"),
      actorId: founderId,
      action: "SEED_BOOTSTRAP",
      targetType: "system",
      targetId: "fandc-v1",
      metadataJson: JSON.stringify({
        adminEmail: adminEmail || "unset",
        releasesCount: releasesSeed.length,
        docsCount: docsSeed.length,
        postsCount: postsSeed.length,
      }),
      ipAddress: "127.0.0.1",
      createdAt: now,
    })
    .run();

  return {
    founderEmail: founderId ? adminEmail : null,
    vsixSha256: vsixInfo.sha256,
    tgzSha256: tgzInfo.sha256,
    releasesCount: releasesSeed.length,
    docsCount: docsSeed.length,
    postsCount: postsSeed.length,
  };
}

export function ensureSeededIfEmpty(
  db: BetterSQLite3Database<typeof schema>
): void {
  const row = db
    .select({ count: sql<number>`count(*)` })
    .from(products)
    .get();
  if ((row?.count ?? 0) === 0) {
    seedPlatformDatabase(db, { requireAdminCredentials: false });
  }
}
