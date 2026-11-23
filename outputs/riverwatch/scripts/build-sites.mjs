import { cp, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { basename, extname, join } from "node:path";
import { spawnSync } from "node:child_process";

const cli = JSON.parse(await readFile("node_modules/nuxt/package.json", "utf8"))
  .bin.nuxt;
const result = spawnSync(
  process.execPath,
  [join("node_modules/nuxt", cli), "build", "--preset", "cloudflare_module"],
  { stdio: "inherit", env: { ...process.env, RIVERWATCH_SITES_BUILD: "1" } },
);
if (result.status !== 0) process.exit(result.status ?? 1);
const serverRoot = ".output-sites/server";
const output = "dist/server";
await mkdir(output, { recursive: true });
const files = await readdir(serverRoot);
const entry = ["index.mjs", "index.js", "_worker.js"].find((file) =>
  files.includes(file),
);
if (!entry) throw new Error("Missing Nitro Cloudflare entry");
await cp(serverRoot, output, {
  recursive: true,
  filter: (file) =>
    ![
      "node_modules",
      "package.json",
      "wrangler.json",
      "wrangler.jsonc",
    ].includes(basename(file)),
});
if (entry === "index.js")
  await writeFile(
    output + "/nitro-entry.mjs",
    await readFile(output + "/index.js"),
  );

const types = {
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};
const assets = {};
for (const file of await readdir(".output-sites/public", {
  recursive: true,
  withFileTypes: true,
})) {
  if (!file.isFile()) continue;
  const path = join(file.parentPath, file.name);
  const key =
    "/" + path.slice(".output-sites/public".length + 1).replaceAll("\\", "/");
  assets[key] = [
    types[extname(key)] || "application/octet-stream",
    (await readFile(path)).toString("base64"),
  ];
}
await writeFile(
  output + "/site-assets.mjs",
  "export default " + JSON.stringify(assets),
);
await writeFile(
  output + "/index.js",
  `
import worker from './${entry === "index.js" ? "nitro-entry.mjs" : entry}'
import assets from './site-assets.mjs'
export default {
  ...worker,
  fetch(request, env, ctx) {
    const path = new URL(request.url).pathname
    const asset = Object.hasOwn(assets, path) ? assets[path] : undefined
    if (asset && ['GET', 'HEAD'].includes(request.method)) {
      return new Response(request.method === 'HEAD' ? null : Uint8Array.from(atob(asset[1]), c => c.charCodeAt(0)), {
        headers: { 'Content-Type': asset[0], 'Cache-Control': path.startsWith('/_nuxt/') ? 'public, max-age=31536000, immutable' : 'public, max-age=300' }
      })
    }
    return worker.fetch(request, env, ctx)
  }
}
`,
);
