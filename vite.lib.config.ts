import { resolve } from "node:path";
import { defineConfig } from "vite";

const entry = {
  index: "index.ts",
  eclipse: "pieces/eclipse.ts",
  matches: "pieces/matches.ts",
  "react/eclipse": "react/eclipse.tsx",
  "react/matches": "react/matches.tsx",
  element: "element.ts",
  cli: "cli.ts",
};

export default defineConfig({
  // The songs of the site stay out of the package.
  publicDir: false,
  build: {
    target: "es2022",
    emptyOutDir: true,
    lib: {
      entry: Object.fromEntries(
        Object.entries(entry).map(([name, file]) => [name, resolve("src", file)]),
      ),
      formats: ["es"],
    },
    rollupOptions: {
      external: [/^node:/, /^react/],
      output: { chunkFileNames: "shared/[name].js", entryFileNames: "[name].js" },
    },
  },
});
