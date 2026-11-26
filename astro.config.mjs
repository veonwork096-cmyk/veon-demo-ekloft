// VEON demo base: technical setup only. Visual design comes from design/concept.md of each client.
// SITE_URL (env) — the real address of the deployment, used for the self-canonical; test and production differ only by env.
import { defineConfig } from "astro/config";

export default defineConfig({
  site: process.env.SITE_URL || undefined,
  build: { inlineStylesheets: "auto" },
  compressHTML: true,
});
