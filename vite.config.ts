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
import type { ViteDevServer } from "vite";

export default defineConfig({
  ...(process.env["VITE_HUSTL_LOCAL_PROGRESS"] === "1" && {
    vite: {
      plugins: [
        {
          name: "hustl-local-progress",
          configureServer(server: ViteDevServer) {
            if (server.config.server.host !== "127.0.0.1") {
              throw new Error("Hustl local progress requires --host 127.0.0.1");
            }
          },
        },
      ],
      server: {
        host: "127.0.0.1",
        cors: false,
        proxy: {
          "^/api/(?:account|projects(?:/[^/?]+(?:/(?:events|workspace|start|plan/(?:fix|units|kickoff)|decisions/[^/?]+|jobs/[^/?]+/recover|units/[^/?]+/(?:pause|resume|coder/proposal|candidate|candidates/[^/?]+/checks|history(?:/[^/?]+/files/[^/?]+)?|git(?:/preview|/[^/?]+/(?:push|merge))?)|spec-changes(?:/[^/?]+/apply)?))?)?)(?:\\?.*)?$":
            {
              target: "http://127.0.0.1:7331",
              changeOrigin: true,
            },
        },
      },
      preview: { proxy: {} },
    },
  }),
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
