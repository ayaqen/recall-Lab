import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  // Relative URLs, so the built page works at /recall-Lab/ on GitHub Pages and at / in a preview.
  base: "./",
  plugins: [react()],
  // The demos import Recall Lab's own modules from ../src and the photographs from ../docs/images.
  server: { fs: { allow: [".."] } },
  experimental: {
    // Assets imported in components get the same page-relative URL in the prerendered HTML and in
    // the browser bundle, so they load under any path and hydration sees identical markup.
    // CSS keeps Vite's default: URLs relative to the stylesheet.
    renderBuiltUrl(filename, { hostType }) {
      return hostType === "js" ? `./${filename}` : { relative: true };
    },
  },
});
