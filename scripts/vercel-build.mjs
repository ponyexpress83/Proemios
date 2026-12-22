/** Showcase build: migrations are never allowed. */
import { spawnSync } from "node:child_process";
console.log("Vetrina: nessuna migrazione o job operativo.");
const build = spawnSync("npx", ["next", "build"], { stdio: "inherit" });
process.exit(build.status ?? 1);
