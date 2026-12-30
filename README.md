# Pulse Sync — local test setup

Use Node 24 from the project root. In PowerShell:

```powershell
npm install --no-package-lock
npm run typecheck
npm run build
npm test
```

`tsc` emits native browser ES modules from `src/` into `dist/`. Express serves
them alongside the existing HTML/CSS. `dev`, `test`, `trace`, and `smoke`
compile first. Use localhost or HTTPS for browser Web Crypto and microphone access.

## No hardware or Intiface required

Run `npm run dev` and open `http://localhost:3000`. In **Demo Mode (Simulated)**
choose a mock output. Only vibration is enabled initially. Expand **Local limits
& device timing** to allow rotation, oscillation or linear travel. Move the
slider, play a Canvas pattern, or start the microphone under Sound. The slider
shows the request; channel values show the limited commands. Connecting to
Intiface removes the demo options. A device must be selected explicitly.

In **Settings**, choose **Record commands** and later **Save JSON trace**.
Recording is in memory and includes relative milliseconds, output batches
(`[]` means stop), observed bridge acknowledgments, sampled ping variations
of at least 50 ms, and peer disconnects. It excludes audio, invites and SDP.
Use a short run and save before closing the tab.

For a deterministic mock scenario and timed terminal replay in PowerShell:

```powershell
npm run --silent trace -- dual | Set-Content -Encoding utf8 trace.json
npm run trace -- replay trace.json
```

Use `dual`, `rotator`, `oscillator`, or `linear`. The scenario includes a
delayed acknowledgment, stale sample, and silent peer loss. Its final valid
heartbeat is at 250 ms; output expires at 1000 ms. Replay accepts browser
exports too. It prints commands at recorded times without connecting to a device.

## Receiver behavior

- Output starts off. Changes to permissions, curve, device or timing stop output.
  Defaults: 60% cap, 1 normalized unit/s, linear curve. The cap and slew
  limiter apply **after** shaping. Device bounds further reduce output.
  Linear positions are limited to 85% of normalized travel. Reverse applies
  only to bidirectional rotation. Stop uses `StopDeviceCmd`, not a move to zero.
- The worker coalesces requests at up to 20 Hz, respecting larger device
  timing gaps. Diagnostics count command batches in the trailing second,
  including immediate stops. Unchanged values do not require repeated writes.
  These are app commands, not measurements of physical movement.
- Device delay is a per-selection target (0–200 ms) for this page session.
  The receiver subtracts estimated frame age before scheduling. A zero or
  explicit stop cancels delayed output. The worker requires a local heartbeat
  or a peer ping reply every 750 ms; probes run at 250 ms. Explicit peer loss
  and Stop disarm immediately. Suspending the whole browser/OS also suspends
  workers; only an independent bridge/device watchdog can cover that case.
- Share the complete `#roomId.key` link. The server receives the room ID,
  SDP and its HMAC tag. The fragment key stays in the browsers. Each side
  verifies descriptions before applying them. Previous `#room=` links need
  replacing. Four timestamps estimate clock offset; subsequent corrections
  are smoothed and bounded. Data-only WebRTC typically lacks RTP jitter;
  `—` means unavailable. Ping variation is the difference between successive
  application round-trip samples, not a substitute for RTP telemetry.

## Automated browser and device check

Install Chrome and extract [Intiface Engine 1.4.8](https://github.com/intiface/intiface-engine/releases/tag/v1.4.8).
Close Central and free ports 12345 and 54817. Set the path to your executable:

```powershell
$env:INTIFACE_ENGINE = 'C:\tools\intiface-engine.exe'
npm run smoke
```

The test starts a temporary app server, a WebSocket-device-only engine, a
Lovense mock and two isolated Chrome contexts. It checks opt-in, WebRTC stats,
demo caps, microphone input with a synthetic Chrome source, slider changes,
pattern playback, pause, peer loss and a main-window timer stall. It closes them on exit.

## Manual session

1. Start Engine with the repository config:
   ```powershell
   & $env:INTIFACE_ENGINE --websocket-port 12345 --use-device-websocket-server --user-device-config-file .\buttplug-user-device-config.json
   ```
   Alternatively, with Central closed, back up its user config and merge
   `LVSDevice` into `user-configs.specifiers.lovense.websocket.names` using
   the supplied JSON as a reference. Keep existing entries and version.
   The [WSDM guide](https://buttplug.io/docs/dev-guide/inflating-buttplug/devices/websocket-device-manager/)
   lists `%APPDATA%\com.nonpolynomial\intiface_central\config\buttplug-user-device-config.json`
   for Windows. Enable **Device Websocket Server** and start Central.
2. In a second terminal run `npm run dev`. Open `http://localhost:3000`,
   copy the link and open it in a private window. Wait for **Peer connected**.
3. In the receiving window click **Connect Intiface**. In a third terminal
   run `npm run mock` (or `npm run mock -- ws://127.0.0.1:54817` with the
   configured device port). Select **Lovense Hush**, then **Partner Leads**.
4. Move the first window's slider or choose **Canvas → Ocean Tide → Loop & Play Pattern**.
   The terminal shows UTC timestamps, gaps between commands and levels from
   0 to 20. Pause on the receiver to stop and revoke control. Re-enable
   **Partner Leads** to resume. If an interrupted mock leaves a stale device
   in Engine, restart the engine before reconnecting.
5. **Settings → Show live stats** shows selected ICE pair RTT, estimated
   peer-minus-local clock offset from ping replies, and the DTLS cipher when
   available. Compare with `chrome://webrtc-internals`. Nonzero samples over
   250 ms from the estimated peer time are rejected. Stops bypass that age check.

For controller testing, enable supported gamepad discovery in Central,
scan, and select a device exposing a vibration feature. Physical rumble is
not covered by the smoke test. This setup targets local peers without TURN.

## Built-in phone haptics (local only)

Open **Session → Phone haptics** on a supported mobile browser, such as Android Chrome. Tap **Play on phone** to try a short test, double cue, six-beat metronome or bounded custom pulse train. No Intiface connection, device selection, microphone or partner is required. Stop phone or the global Stop output cancels playback; changing controls, leaving the Session tab or hiding the page also stops it. Starting a phone cue revokes existing partner control and stops the selected external output. No phone haptics data is sent to the peer. Unsupported or rejected API requests show a visual preview instead. API acceptance is not proof of motor movement: check the system vibration / Do Not Disturb settings and test on actual hardware. The web API controls timing, not motor amplitude. No background vibration or automatic replay is attempted. See https://developer.mozilla.org/en-US/docs/Web/API/Navigator/vibrate.

## Production local tools and deployment

Normal visits no longer expose simulated actuator profiles. Developers can explicitly use `http://localhost:3000/?demo=1` for the existing smoke fixture. Local phone cues, generated soundscape, Bluetooth heart-rate display, guided breathing, ambient screen color, and opt-in local session history do not require signaling. Bluetooth requires browser and sensor support; no medical or physical temperature claims are made. No biometric streaming or voice recording is enabled. Escape stops output/audio/breathing; hidden pages stop output and disconnect the sensor.

Netlify publishes only the compiled browser shell via `scripts/publish.js`. It cannot host this persistent WebSocket server. Without `PULSE_SIGNAL_URL`, deployed builds explicitly show local mode and disable room controls. To enable remote rooms deploy the Node server to a WebSocket-capable HTTPS host and configure its public WSS endpoint in Netlify build settings. WebRTC still requires network reachability; TURN provisioning and real cross-network validation remain outstanding. Intiface still requires a compatible local bridge and physical testing. Thermal and voice placeholders were replaced with functional screen color and keyboard stop; these are not equivalent hardware capabilities.

## Haptics Studio V3

Session → Phone haptics now includes two additional finite cues, a static timing timeline, tap tempo (rhythm mode), visual-only practice and an optional local library of up to 20 named patterns. Export/import exchanges only pattern names and timing settings in JSON; duplicate names are skipped on import. Loading a preset never starts the motor. Browser network status is a connectivity hint, not a signaling health check. Offline shell fallback handles same-origin GET requests only. Real hardware strength and motor movement remain unverified by the web API.

## Expanded Sound Studio

Sound → Soundscape Mixer now generates 12 original audio layers locally, with six selectable mixes, independent levels, master volume, mute, reset and an optional 1–30 minute auto-stop timer. These are synthesized approximations, not nature recordings or therapeutic audio. Start playback explicitly at low device volume. Existing global stop, tab change and page visibility cancellation remain active, so audio will not continue with the screen locked. No sound files or streaming service are required.

## Spanda V4 Foundation

The default workspace is Spanda, with six local experiences: Sparsha (short optional tactile cues, visual-only by default), Nada (12 original synthesized sounds, 30-second listening), Shvasa (natural breath awareness timer), Jnana (three original source-referenced philosophical summaries), Sakshi (observation timer and unsaved reflection), and Mauna (silent timer). English, Hindi and Gujarati cover the new wellness UI and dynamic practice states; translations are initial authored copy pending native-speaker review. The advanced Pulse Sync private workspace remains in English and preserves the previous mixer, library, device, microphone, games, history and diagnostics. Entering it requires explicit adult self-attestation each time; partner and hardware authorization remain separate. No room starts at wellness load. Exiting stops output, revokes partner control, closes signaling and bridge, and removes invite fragments. Reflection is in memory only and cleared on private entry or pagehide. No account or server-side wellness records. Philosophical references: Bhagavad Gita 2.48 (https://heritage.iitk.ac.in/SBG/2.48), Patanjali Yoga Sutras 3.1 and 2.54. These are optional modern activities, not classical practices in full, medical advice or spiritual claims. Remote infrastructure and physical hardware validation remain outstanding.

Private workspace exit also disconnects Bluetooth heart-rate notifications, discards unsaved command recording, and cancels an unsaved history timer. Explicitly saved history remains available in the private workspace.

## Spanda V5 — Nada

Nada now offers 19 locally synthesized sounds: all 12 prior soundscapes and seven new original studies inspired by tanpura, bansuri, veena, sitar, tabla, temple bells and monsoon. New names and descriptions are localized in English, Hindi and Gujarati. Choose 30 seconds, 1, 3 or 5 minutes, optionally add a quiet tanpura layer and adjust volume. Both layers share the previous gain budget. The tabla loop is an original eight-beat pattern at 80 BPM, not a formal tala or raga lesson. No sampled recordings, devotional chants, microphone, internet, medical or spiritual claims. Existing advanced mixer remains unchanged. Stop, studio switch, hidden page and private entry cancel audio. Native-speaker and listening quality review remain pending.

## Spanda V6 — Sparsha

Sparsha adds single-cycle tactile groupings inspired by Teental (16), Keherwa (8), Dadra (6) and Rupak (7), and an editable eight-step rhythm. These are simplified cues, not formal tala instruction. Tempo is bounded to 60–120 BPM; tap tempo and horizontal swipes adjust it, with accessible buttons as alternatives. A short cue is 50 ms and an accent is 100 ms (timing, not amplitude). Optional generated percussion uses the same schedule as the bounded vibration pattern, with no microphone; real motor/audio latency is not measured. Visual-only is the default and every start requires a user gesture. Local 30-second contact, pause and surroundings awareness exercises have English, Hindi and Gujarati instructions. Leaving a studio, hiding the page, changing settings, Escape and Stop cancel output. No remote or external-device access is added to wellness. Physical phone testing and native-language/cultural review remain required.

## Spanda V7 — Shvasa

The default natural-breath timer remains available. New optional gentle equal (4/4 seconds), slightly longer exhale (4/5 seconds) and humming-inspired observation modes include English, Hindi and Gujarati instructions and a short educational note referencing Yoga Sutra 2.49. These are modern awareness exercises, not full pranayama instruction or medical treatment. No breath retention, forced breathing, rapid breathing, microphone or breath measurement. Choose 30 seconds, 1, 3 or 5 minutes. Paced modes optionally use low-gain generated audio and 50/80 ms tactile phase markers from the same monotonic phase clock; actual hardware latency is unmeasured. Natural/humming modes disable output cues. Stop, Escape, studio switch, settings changes, private entry and hidden page cancel output. Reduced-motion preference disables visual scaling. Physical testing and native-language review remain pending.

## Spanda V8 — Jnana

The Wisdom studio includes 14 introductory lessons across six traditions, including all four commonly cited Vedantic Mahavakyas, with English, Hindi and Gujarati summaries and modern optional reflection prompts. Every lesson includes a precise textual reference and an external reading link (some links lead to a collected text or overview). The summaries are original and not authoritative translations; distinct schools are not treated as equivalent. Search across languages, tradition filtering, three ordered learning journeys, local bookmarks and explicit studied markers are available offline. Only known lesson IDs persist; reflection activity is a silent 30-second timer with no output or journal data. Native-language and scholarly review remain outstanding.

## Spanda V9 — Sakshi

Six multilingual awareness exercises, local calendar-based daily suggestion, optional 30-second to five-minute guided practice with settle/observe/return phases, and three manual cross-studio journeys. No automatic output, breath measurement or therapy claims. The existing unsaved reflection field is retained; explicit save adds an entry to a local journal (50 entries, 500 characters each). The journal is unencrypted browser localStorage, not a secure vault; export JSON is also unencrypted. Delete an individual entry or all entries, and clear journey progress independently. No journal text enters private connection or a server; unsaved drafts still clear on private entry/pagehide. No tracking, accounts or notifications. Native-language review remains outstanding.

## Spanda V10 — Mauna

The original quiet timer remains the default, now offering 30 seconds to ten minutes. Optional transition mode fades a low-gain locally generated rain or tanpura-inspired sound to zero and can request three progressively shorter tactile cues (80, 50, 25 ms), never stronger/weaker amplitude. Transition lasts at most half the session; the rest has no generated sound or vibration. Optional distraction-free mode hides navigation and configuration during practice while keeping Stop and keyboard Escape available. All output cancels on stop, studio switch, settings changes, hidden page or private entry. English/Hindi/Gujarati guidance, safety text and Yoga Sutra 2.54 educational context distinguish a modern exercise from classical pratyahara. Return to Sakshi for manual journey completion; no automatic progress or tracking. Physical device output and native-language review remain outstanding.

## Spanda V11 — Intelligent Personalization

My Spanda adds explicit local preferences (interest, time and sound family), deterministic daily recommendations, soundscape preparation without playback, next unfinished journey suggestions and a unified study/journey overview. Journal text, biometrics and private workspace are not used. Preferences can be reset independently. Jnana guide retrieves existing multilingual lesson summaries and source links; unsupported queries return no match. Optional Netlify function `/ .netlify/functions/spanda-guide` (without the space) uses server-only `SPANDA_AI_KEY`, `SPANDA_AI_ACCESS_CODE` (minimum 24 characters, high entropy) and optional `SPANDA_AI_MODEL`. It is disabled by default; a user must explicitly consent and supply the access code for each request. Only question and language are forwarded to the AI provider; it may process the query. Returned IDs are allowlisted and rendered from the local library, never generated prose. No journal/preferences or browser credentials forwarded. Questions/codes are not saved; private entry/navigation/pagehide clear them. Offline fallback is deterministic. Live provider verification, deployment secrets, rate limits/usage quotas and native-language review are outstanding; do not enable public unrestricted access. No keys committed.

## Spanda V12 — Commercial foundation (test only)

All V1–V11 functionality remains free. Plus is a proposed INR 199 / 30-day manually renewable test entitlement, not auto-renewing subscription billing. Netlify function spanda-commerce uses Supabase verified email/password authentication and server-only service role, server-priced Razorpay Orders, HMAC checkout signature, ownership and provider paid/captured/amount/currency/no-refund checks, plus transactional idempotent grant and recovery. Live key IDs are rejected, regardless of configuration. No secrets committed. Apply `supabase/migrations/20261229_spanda_commercial.sql` to a dedicated test project, configure email confirmation and provider limits; set `SPANDA_COMMERCIAL_ENABLED=true`, `SPANDA_SUPABASE_URL`, `SPANDA_SUPABASE_ANON_KEY`, `SPANDA_SUPABASE_SERVICE_ROLE`, then `SPANDA_TEST_CHECKOUT_ENABLED=true`, `SPANDA_RAZORPAY_KEY_ID` (test only), `SPANDA_RAZORPAY_KEY_SECRET` only after verifying configuration. Never use production data for test entitlements. Test checkout script loads only on explicit click. Account tokens in memory; no payment data captured by app beyond payment identifiers/signature. Premium journey definitions served only on authenticated active entitlement. Admin-assigned auth app_metadata spanda_org UUID and spanda_role manager control organisation aggregate; counts suppressed below five consenting users. Analytics opt-in counts explicit visits once/day, withdraw deletes own counts. Pilot inquiries stored by account and kind; no automatic sales contact. No employee individual activity tracking. Live payments, recurring subscriptions, refunds/webhooks, account deletion/inquiry management UI, production deployment and database integration tests, external review, and provider compliance approval remain release blockers. Do not use as live billing until these are resolved.

## Spanda V13 — Production hardening (test-only)

See [release audit](docs/V13-RELEASE-AUDIT.md). Added isolated checkout iframe, raw-signed test webhook and refund reconciliation, persistent AI quota, account deletion, PostgreSQL integration CI, axe reporting, static size/cache validation and draft privacy/terms. Apply both migrations before using test commercial or AI services. Webhook endpoint `/.netlify/functions/spanda-webhook` requires `SPANDA_TEST_WEBHOOK_ENABLED=true` and independent `SPANDA_TEST_WEBHOOK_SECRET`, plus existing test-only checkout settings. No live payments, no actual provider transaction or refund attempted. Partial processed refund revokes the corresponding test grant. Accessibility report is not certification; real provider, device, legal and production checks remain blockers.

## Spanda V14 — Guided stepper UX

The six wellness studios form a guided, optional stepper: Sparsha → Nada → Shvasa → Jnana → Sakshi → Mauna. All existing controls and direct studio navigation remain. Back, Next/skip, explicit Mark complete, Undo, Resume next unfinished and Reset are available in English/Hindi/Gujarati. Only six completion IDs persist locally; the current step opens at Touch unless the user chooses Resume. Completion is manual, not a claim of wellness improvement, and navigation stops ongoing output without auto-starting a new practice. A sticky practice status/Stop bar remains accessible, and Mauna's minimal mode hides the stepper. Membership and personalization remain available below the main journey. Live payments remain disabled.
