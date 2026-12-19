# Pulse Sync development

Read `tasks/plan.md` and `tasks/todo.md` for scope and verification status.
This is a Node 24 server with plain browser modules. `index.html` owns the
canvas and tab UI; `src/app.ts` binds controls. Under `src/lib`, `transport/`
owns the worker and Buttplug v3, `safety/` and `mapper/` constrain commands,
`testing/` handles mock profiles and traces, and `sync/` owns WebRTC. `server.js` handles
signaling. The mock connects to Intiface's **device** socket, not the PWA.

- Install with `bun install --frozen-lockfile` or `npm install --no-package-lock`.
- Run `npm run typecheck`, `npm run build` and `npm test`. Don't edit emitted
  `dist/` files. Update the service worker shell when adding browser modules.
- For changes to browser controls, transport or output, run the Chrome smoke
  test in `README.md`. Record which checks actually ran in the handoff.
- Keep hardware selection and partner control explicit. Stop must cancel
  pending writes, and a new peer must never inherit control.
- Keep intensity off the signaling server. Do not commit engine binaries,
  personal Central config, room invites or captured session logs.
