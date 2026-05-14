// Dual-target Vite config:
// - On Vercel (process.env.VERCEL is set during their build), use TanStack
//   Start + Nitro so the build emits .vercel/output/.
// - Everywhere else (Lovable editor preview, local dev, Lovable Publish),
//   use @lovable.dev/vite-tanstack-config so the in-editor preview keeps
//   working unchanged.
import { defineConfig as defineLovableConfig } from "@lovable.dev/vite-tanstack-config";
import { defineConfig as defineViteConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";
import { nitro } from "nitro/vite";

const isVercel = !!process.env.VERCEL;

export default isVercel
  ? defineViteConfig({
      plugins: [
        tsConfigPaths(),
        tailwindcss(),
        tanstackStart(),
        nitro(),
        viteReact(),
      ],
    })
  : defineLovableConfig({
      tanstackStart: {
        server: { entry: "server" },
      },
    });
