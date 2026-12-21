// Copies the website files into www/ for the iPhone app (Capacitor's webDir).
// The website itself (GitHub Pages) uses the repo root as-is; www/ is never committed.
import { rmSync, mkdirSync, cpSync, existsSync } from "fs";

const FILES = ["index.html", "privacy.html", "manifest.json"];
const DIRS = ["lib", "icons"];

rmSync("www", { recursive: true, force: true });
mkdirSync("www");
for (const f of FILES) cpSync(f, `www/${f}`);
for (const d of DIRS) if (existsSync(d)) cpSync(d, `www/${d}`, { recursive: true });
console.log("www/ ready:", [...FILES, ...DIRS].join(", "));
