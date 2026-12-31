import { resolve } from "node:path";
import { defineConfig } from "vite";

/** Where it is published. The social cards and the languages point here. */
const SITE = "https://visualizers.gvaste.dev/";

export default defineConfig({
  root: "site",
  server: { port: 46143, strictPort: true },
  base: process.env["SITE_BASE"] ?? "/",
  resolve: {
    alias: [
      { find: /^the-visualizers$/, replacement: resolve("src/index.ts") },
      {
        find: /^the-visualizers\/(eclipse|matches)$/,
        replacement: `${resolve("src/pieces")}/$1.ts`,
      },
    ],
  },
  plugins: [{ name: "address", transformIndexHtml: (html) => html.replaceAll("%SITE%", SITE) }],
  build: {
    outDir: "../dist-site",
    emptyOutDir: true,
    target: "es2022",
    rollupOptions: { input: [resolve("site/index.html"), resolve("site/es/index.html")] },
  },
});
