# V13 release audit (test only)
## Verified source findings and changes
- V12 loaded Razorpay script in the wellness origin: now checkout is isolated in an opaque-origin sandbox iframe, with nonce and source validation. Actual provider compatibility unverified; do not enable until tested.
- V12 lacked refund reconciliation: raw HMAC test webhook, provider read-back and transactional refund tombstone/rebuild added. Partial processed refunds conservatively revoke the associated grant. Refund issuance remains operator-only in Razorpay test dashboard.
- AI quota was per-request only: persistent global 100 requests/day, fail closed. Access code still required. Add edge abuse controls and provider budget before public AI.
- Account removal now requires password reauthentication and explicit confirmation; test account rows cascade. Provider transaction records and local wellness data are separate.
- Database tests run on PostgreSQL 16 with minimal Supabase roles/auth fixture; not a live Supabase integration. Test order ownership, duplicate grants, refund replay, refund-before-grant, analytics withdrawal, quota and deletion.
- Accessibility scans six wellness panels at mobile width and reduced motion; reports findings without claiming conformance. Manual screen reader, keyboard, zoom, contrast, language and legacy workspace audits outstanding.
- Static payload budget and cache manifest validation; no checkout caching; focus and reduced-motion adjustments. No measured real-device performance.
- Draft privacy notice and terms are not legal approval; operator/contact/jurisdiction, retention, consumer terms and translated legal notices pending.
## Activation checklist
1. Dedicated test Supabase project, apply both migrations, verify role restrictions, auth email confirmation and account deletion.
2. Test keys only, enable explicit test checkout and webhook flags; set independent webhook secret. Verify actual test purchase, webhook replay, refund, out-of-order events, recovery, isolated checkout compatibility and cancellation. Never set live keys. 
3. Run full accessibility and security review, threat model the legacy private device/remote workspace, add strict CSP after moving inline scripts, review dependency audit, provider logs, data retention and rate limits.
4. Confirm actual production Netlify URL, commit marker, smoke and physical Android. Public deployment has not been independently verified. No real charges.

## Verification evidence — run 52521505520
- Database, typecheck, build, unit tests, Chromium regression and release validation passed. Static payload 358288 bytes. Six mobile wellness panels: zero automated axe violations (not full conformance).
- npm audit did not run: ENOLOCK. CI now creates an ephemeral npm lockfile during dependency installation and retains the high-severity audit gate. Accessibility violations now fail CI, with detailed findings in logs and artifact.
- PR #12 remains draft until corrected CI succeeds. No live payment activation.

## Final V13 evidence
- Run 52522387992 passed all jobs, npm audit reported zero vulnerabilities, axe reported zero violations with color contrast incomplete on six panels. PR #12 merged at 4c242d51ac857fbb26b9c4f967747a75f533443c. Post-merge run 52522688371 passed. Production verification and external/manual launch gates remain outstanding.
