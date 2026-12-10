# TERMINUS Security Engagement Report (Sample Output)

- **Version:** TERMINUS v0.6.0
- **Attack Surfaces Mapped:** 5 (`GET /`, `GET /search`, `GET /render`, `GET /api/users`, `GET /api/files`)
- **Probes Executed:** 56 (47 Blocked, 9 Exploited)
- **Attack Chains Identified:** 9
- **Blue Team Post-Patch Re-Verified:** `src/auth.ts` (`FIND-6`, `FIND-7` transitioned `CONFIRMED -> FIXED_VERIFIED`)
- **EvidenceLedger:** 72 SHA-256 chained records (`verifyIntegrity().valid === true`)

## Multi-Hop Risk Chains

- **[CRITICAL] CHAIN-8** (cost 45, choke point: `FIND-7-A07_AUTHENTICATION_FAILURES (src/auth.ts:8)`): `file:src/auth.ts → vuln:FIND-7 → auth:/api/users → route:GET:/api/users`
- **[CRITICAL] CHAIN-1** (cost 50, choke point: `FIND-1-A05_INJECTION (http://127.0.0.1:3111/search)`): `file:src/server.ts → route:GET:/search → vuln:FIND-1-A05_INJECTION`
