// Re-renders the 3D pictures in public/3d from the models in src/three.
// Usage: node scripts/render3d/run.mjs [name ...]   (needs Playwright's Chromium and ffmpeg)
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createServer } from "vite";
import { chromium } from "@playwright/test";

const SIZE = { hero: [1000, 1250], face: [512, 512] };
const server = await createServer({ server: { port: 5199, host: "127.0.0.1" }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage();
page.on("pageerror", (e) => console.error(e.message));
await page.goto("http://127.0.0.1:5199/scripts/render3d/index.html");
await page.waitForFunction(() => window.jobs, null, { timeout: 60000 });
const names = process.argv.length > 2 ? process.argv.slice(2) : await page.evaluate(() => window.jobs);
mkdirSync("public/3d", { recursive: true });
for (const n of names) {
  const [w, h] = SIZE[n] ?? [384, 384];
  // Rendered at double size, then scaled down for clean edges.
  const url = await page.evaluate(([n, w, h]) => window.renderIcon(n, w, h), [n, w * 2, h * 2]);
  const tmp = `public/3d/${n}.tmp.png`;
  writeFileSync(tmp, Buffer.from(url.split(",")[1], "base64"));
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", tmp, "-vf", `scale=${w}:${h}:flags=lanczos`, "-c:v", "libwebp", "-quality", "88", `public/3d/${n}.webp`]);
  rmSync(tmp);
  console.log(n);
}
await browser.close();
await server.close();
