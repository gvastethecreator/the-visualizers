# the-visualizers

[![A total eclipse over the sea, at the loudest part of a song](site/public/social.en.jpg)](https://visualizers.gvaste.dev)

Scenes that listen to a whole song and take as long as it does. For React, for any page and as an HTML element.

Most visualizers only know the present instant. These read the song before it starts, so they know where it is going: the scene begins with it, peaks where it peaks and ends when it ends. The scene is also the progress bar. Drag it to move through the song.

| Piece     | What happens                                                                                                                                                  |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `eclipse` | The moon takes the whole song to cross the sun. Totality is the most intense passage, the corona is the sound, and each beat leaves as a ring. Drag the moon. |
| `matches` | The song is a row of matches, each as tall as its passage is loud. The song lights them. The fire is a real fluid, and the pointer can blow it.               |

Each one is a scene when there is room and a bar when it is long and low.

Try both with your own song at [visualizers.gvaste.dev](https://visualizers.gvaste.dev).

## Use it

```sh
npm install github:gvastethecreator/the-visualizers#v0.2.0
```

It is not on npm. That address is the package already built, in the tag of its version. pnpm and Bun take it too.

It follows the `<audio>` or `<video>` of the page, which keeps the sound, the volume and the play button.

```tsx
import { useRef } from "react";
import { Eclipse } from "the-visualizers/react/eclipse";

export function Song() {
  const audio = useRef<HTMLAudioElement>(null);
  return (
    <>
      <Eclipse audio={audio} />
      <audio ref={audio} src="/song.mp3" controls />
    </>
  );
}
```

Without React:

```ts
import { mount } from "the-visualizers";
import { matches } from "the-visualizers/matches";

const audio = document.querySelector("audio");
const visualizer = mount(document.querySelector("#scene"), matches, { audio });
visualizer.set({ tint: "#6a5cff" });
visualizer.dispose();
```

In HTML, without installing anything:

```html
<script
  type="module"
  src="https://cdn.jsdelivr.net/gh/gvastethecreator/the-visualizers@v0.2.0/dist/element.js"
></script>

<the-visualizer piece="eclipse" audio="song"></the-visualizer>
<audio id="song" src="/song.mp3" controls></audio>
```

It fills the width and is 20rem tall until a class or a style says something else.

## Options

The same ones for the component and for `mount`. The element takes `piece`, `audio`, `score`, `shape`, `tint`, `lang` and `paused`.

| Option                | What it does                                                                                                                       |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `audio`               | The media element, or a ref to it in React.                                                                                        |
| `score`               | A score made beforehand, or its address.                                                                                           |
| `shape`               | `scene`, `bar` or `auto`, which is a bar when it is more than five times wider than tall.                                          |
| `tint`                | Any CSS colour, for the light.                                                                                                     |
| `peak`                | `[from, to]` in seconds, when the piece chooses another passage than you would.                                                    |
| `lang`, `words`       | `en` or `es`. By itself, the language of the page. `words` replaces any text.                                                      |
| `paused`              | Stops the movement. The place in the song is still right.                                                                          |
| `maxFps`, `maxPixels` | 60 and 2.3 million.                                                                                                                |
| `onPosition`          | Gets the time, the duration, the peak and a text such as "0:19 to totality".                                                       |
| `onError`             | The song could not be read, or there is no WebGL 2. A plain bar takes the place of the piece, and it still moves through the song. |

## Scores

Without a score, the piece downloads the song a second time to read it. That needs CORS if the song is in another place, and it only works up to 15 minutes. Make the score once and none of that applies:

```sh
npx github:gvastethecreator/the-visualizers#v0.2.0 score song.mp3
```

It writes `song.score` next to the song, about 40 KB for each minute. It needs [ffmpeg](https://ffmpeg.org). Then use `score="/song.score"`.

A live stream or a microphone has no end, so there is no story to tell and these pieces do not take them.

## Good to know

- All the pieces of a page share one WebGL context. In a list of bars, only the last one played or touched moves.
- They work with mouse, touch and keyboard: arrows, Page Up, Page Down, Home and End. With `prefers-reduced-motion`, nothing moves but the place in the song.
- Jumping inside a song needs a server that sends parts of a file (`Accept-Ranges: bytes`). Most do. Cloudflare Workers static assets do not: there, download the song first and give the audio a `blob:` address, as [the site](site/main.ts) does.
- To start on its own without sound, give it a `<video muted playsinline>` with the song. Browsers do not let an `<audio>` start before the visitor touches the page.
- Importing any entry on a server is safe.
- There are no dependencies. React is optional.

## Work on it

Node 26 and pnpm 12.

```sh
pnpm install --frozen-lockfile
pnpm run dev             # both pieces at http://localhost:46143
pnpm run tray            # control the local server from the Windows tray
pnpm run verify          # types, lint, format, test, build, the package in another app and the site
```

[AGENTS.md](AGENTS.md) says how it is built and how to add a piece. See also [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE). On the site, the Prelude in C major is played by Kimiko Ishizaka (CC0) and Tide is a test track made for it.
