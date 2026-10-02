import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const files = [
  "katex.min.js",
  "marked.min.js",
  "prism.min.js",
  "prism-autoloader.min.js",
  "manifest.json",
  "icon.svg",
  "icon-192.png",
  "icon-512.png"
];

for (const file of files) {
  const destination = resolve(root, "dist", file);
  await mkdir(dirname(destination), { recursive: true });
  await copyFile(resolve(root, file), destination);
}

const serviceWorker = await readFile(resolve(root, "sw.js"), "utf8");
const nativeServiceWorker = serviceWorker.replace(
  /^\s*"\/node_modules\/dompurify\/dist\/purify\.es\.mjs",?\n/m,
  ""
);
await writeFile(resolve(root, "dist/sw.js"), nativeServiceWorker);
