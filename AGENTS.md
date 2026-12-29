# Agent guide

Scenes that listen to a whole song and take as long as it does. A package with no dependencies, and its site. Frontend only: no backend, credentials or telemetry.

Node 26 and pnpm 12. Do not add a package manager field to package.json.

## What belongs here

A piece lasts what the song lasts, shows where the song peaks, and moves through it when it is dragged. Something that only reacts to the present instant does not belong, and neither does a live source, which has no end.

## Where things are

- `src/score/score.ts`: reads the samples of a song and finds its peak. Pure, so it also runs in the worker and in Node. `file.ts` packs it and `load.ts` gets it in the browser.
- `src/stage/`: the one WebGL context of the page, the glow and the exposure. Each picture is copied to its own 2D canvas.
- `src/pieces/`: one file for each piece, with its shaders. `piece.ts` is the contract.
- `src/mount.ts`: the audio, the hand, the keyboard, the loop and what a screen reader hears.
- `src/react/`, `src/element.ts`, `src/cli.ts`: the other ways in.
- `site/`: the site. It uses the package by its public name.

## Rules

- No browser globals at module scope: a server imports these files.
- The media element belongs to the page. A piece only reads it and sets `currentTime`, and never plays, stops or mutes it.
- Every text exists in English and Spanish.
- A piece works with mouse, touch and keyboard, has a still picture for reduced motion, and frees what it made in `drop`.
- Without WebGL 2 there is a plain bar that still works.
- Never copy GPL source or shaders.

## Add a piece

1. `src/pieces/<name>.ts`, exporting a `Piece`. Add its name to the type in `piece.ts`.
2. `src/react/<name>.tsx`, its entry in `vite.lib.config.ts` and its two exports in `package.json`.
3. `PIECES` in `src/element.ts` and in `site/main.ts`, and its texts in `site/text.ts`.
4. Look at it as a scene, as a bar, on a phone and with reduced motion.

## Verification

- `pnpm run verify` before merging. It also installs the package in `fixtures/external-consumer`. That install needs ignore-workspace, lockfile-dir `.` (relative to the folder passed to `--dir`) and the hoisted node-linker.
- A shader that does not compile falls back to the plain bar and says why in `onError`. Types do not catch it: look at the piece in a browser.
- `pnpm run publish:site` puts the site at https://visualizers.gvaste.dev. Do not run it without being asked.
- People install from the tag of a version, which holds only the built package. The package is not on npm. To release: raise `version`, put it in the three addresses of the README, commit, `pnpm run release` and push the tag, with permission.
- Logs go to `logs/`, scratch to `.scratch/`.
