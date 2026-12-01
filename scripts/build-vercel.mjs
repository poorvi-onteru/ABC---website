import { build } from "esbuild";
import path from "node:path";

const stub = path.resolve("server/_core/vite.stub.ts");

await build({
  entryPoints: ["server/_core/index.ts"],
  platform: "node",
  packages: "external",
  bundle: true,
  format: "esm",
  outfile: "api/_server.mjs",
  plugins: [
    {
      name: "stub-vite",
      setup(b) {
        b.onResolve({ filter: /^\.\/vite$/ }, () => ({ path: stub }));
      },
    },
  ],
});

console.log("Built api/_server.mjs");
