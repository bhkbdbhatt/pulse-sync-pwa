# Pulse Sync — local test setup

Use Node 24 from the project root. In PowerShell:

```powershell
npm install --no-package-lock
npm test
```

## Automated browser and device check

Install Chrome and extract [Intiface Engine 1.4.8](https://github.com/intiface/intiface-engine/releases/tag/v1.4.8).
Close Central and free ports 12345 and 54817. Set the path to your executable:

```powershell
$env:INTIFACE_ENGINE = 'C:\tools\intiface-engine.exe'
npm run smoke
```

The test starts a temporary app server, a WebSocket-device-only engine, a
Lovense mock and two isolated Chrome contexts. It checks opt-in, WebRTC stats,
slider changes, pattern playback, pause and peer loss. It closes them on exit.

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
