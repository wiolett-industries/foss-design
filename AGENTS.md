# Agent guide

This repository holds foss-design: the `foss-design` npm package (CLI, preview server, screen runtime, viewer) and the Agent Skills that teach coding agents to use it.

## Map

| Area | Location | Purpose |
| --- | --- | --- |
| Formats | `packages/design/src/core/` | `schema.ts` (design.json, system.json, canvas.json), `canvas.ts`, `system.ts`, `tokens.ts` (token parsing), `project.ts`. |
| Server | `packages/design/src/server/` | Vite in middleware mode, the framework compiler plugins taken from the app (`vite.ts`), generated frame entries, package links, the project's Astro dev server for `.astro` screens (`astro.ts`), API, events, snapshots. |
| Runtime | `packages/design/src/runtime/` | Code injected into every frame: theme, size reporting, errors, snapshots, the inspector (`index.ts`, framework-free), and one adapter per framework (`react.ts`, `vue.ts`, `svelte.ts`, `solid.ts`, `preact.ts`, `angular.ts`, `vanilla.ts`) that mounts screens with the project's own copy of it. foss-design ships no UI framework. Frames may sit on another origin than the viewer (see `viewer/src/lib/frames.ts`), so the viewer talks to them only through postMessage. Built to `dist/runtime`. |
| CLI | `packages/design/src/cli/` | Commands; `index.ts` holds the help text, which is the CLI contract. |
| Capture | `packages/design/src/capture/` | Chrome launching and frame loading for `check --render` and `shot`. |
| Viewer | `packages/design/viewer/` | The React app served at `/`, built to `dist/viewer`; also the `foss-design/viewer` library (`src/library.ts`, `ViewerSource`) built to `dist/viewer-lib`. |
| Cloud client | `packages/design/src/cloud/` | Device login, credentials, units and manifests, push and pull against foss-design Cloud. |
| Skills | `skills/<name>/` | `SKILL.md`, `references/`, `agents/openai.yaml`. |
| Plugins | `.claude-plugin/`, `.codex-plugin/`, `.agents/plugins/` | Plugin and marketplace metadata. |
| Examples | `examples/` | Projects with a `.design` folder, one per framework (`demo` is React with Tailwind), for trying changes end to end; `npm install` in one before using it. |

## Rules

- The skills document behavior; the code defines it. When a format, a default or a CLI flag changes, update `skills/*/references/*` and `README.md` in the same change.
- Keep the plugin name and version aligned in `.claude-plugin/plugin.json`, `.codex-plugin/plugin.json` and `packages/design/package.json`.
- Every skill folder name equals its frontmatter `name`; descriptions stay on one line.
- No hooks: installing the plugin must not change a user's settings or run anything.
- Screens are the user's code: the server must never modify files outside `.design/.cache` and `.design/node_modules`. Two exceptions, both written only on the user's action in the viewer (or `design drawings --clear`): `.design/icon.*`, when the user sets or removes the project icon, and `.design/canvas/<id>/.drawings.json`, the canvas's idea boards and screen markup as they are drawn (and, for a linked project, as the cloud's members draw them).

## Verify

```bash
pnpm install
pnpm build
pnpm typecheck
pnpm lint
cd examples/<project> && npm install && node ../../packages/design/dist/cli.js check --render
```

For server or runtime changes, run the check in every framework example (`vue`, `svelte`, `solid`, `preact`, `angular`, `astro`, `vanilla`, `demo`). For viewer or runtime changes, also run `design preview` in an example project and look at a canvas and `/system` in a browser, in both themes.
