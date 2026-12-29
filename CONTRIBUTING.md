# Contributing

Thanks for helping improve the-visualizers.

## Before you start

- Search existing issues before opening a new one.
- A new piece has to follow the rule in [AGENTS.md](AGENTS.md): it lasts what the song lasts.
- Importing the package must not touch browser globals.
- Without WebGL 2 a piece still has to show and move the place in the song.

## Local workflow

Use Node.js 26 and pnpm 12.

```sh
pnpm install --frozen-lockfile
pnpm run verify
```

Add the smallest test that proves changed public behavior. For visual changes, look at the piece as a scene, as a bar, with reduced motion and on a narrow screen.

## Pull requests

Describe the user-visible or public API change, the affected pieces, and the exact verification you ran. Include screenshots for visual changes.
