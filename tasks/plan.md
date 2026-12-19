# Pulse Sync: hardware-free local development

Goal: two browser contexts on one Windows PC can share intensity over WebRTC,
with optional output to one explicitly selected Intiface vibration device.
Node 24, browser ES modules and the existing Express/ws server suffice.

1. Verify the device side independently: text WSDM registration, then binary
   Lovense queries and timestamped command logs. Keep config changes manual.
2. Verify the client side: Buttplug v3 discovery, selected vibration features,
   latest-value throttling and immediate stop. Test both sockets on loopback.
3. Limit rooms to two. Relay only SDP over WebSocket; gather ICE before sending.
   Use ordered WebRTC data, sequence checks, clock probes and a freshness limit.
   No STUN/TURN needed for the local test. Room IDs are visible to signaling.
4. Wire the existing page to these modules. Start at zero, require local opt-in
   for partner control, revoke on pause or peer loss. Test two isolated Chrome
   contexts and check telemetry. Track evidence and pending checks in todo.md.

Risk: Intiface config formats vary by release. A WebSocket fixture cannot
prove compatibility with an installed engine. Verify against a real engine
before claiming it. Physical latency requires separate hardware testing.
