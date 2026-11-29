// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { loadEnv, type Plugin } from "vite";

// Vite inlines VITE_* values at build time, so a build made without .env.local
// ships a bundle where every Supabase call fails with "Supabase is not configured".
// Fail the build instead of deploying a sign-in screen nobody can use.
function requireSupabaseBuildEnv(): Plugin {
  return {
    name: "samul-bikers:require-supabase-env",
    apply: "build",
    configResolved(config) {
      const env = loadEnv(config.mode, config.envDir, "");
      const url = env["VITE_SUPABASE_URL"];
      const key = env["VITE_SUPABASE_PUBLISHABLE_KEY"] ?? env["VITE_SUPABASE_ANON_KEY"];
      if (!url || !key) {
        throw new Error(
          "Missing VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY. " +
            "Create .env.local (see .env.example) before running the production build.",
        );
      }
    },
  };
}

export default defineConfig({
  plugins: [requireSupabaseBuildEnv()],
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
