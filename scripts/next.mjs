// Runs `next <command>` on the port from PORT. The Next CLI only reads PORT from the shell, not
// from .env files, so load them first (same files and precedence Next uses; shell vars win).
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import nextEnv from "@next/env";

const nextBin = createRequire(import.meta.url).resolve("next/dist/bin/next");

const DEFAULT_PORT = "3021";
const [command = "dev", ...args] = process.argv.slice(2);

nextEnv.loadEnvConfig(process.cwd(), command === "dev");
const port = process.env.PORT || DEFAULT_PORT;

const child = spawn(process.execPath, [nextBin, command, "-p", port, ...args], { stdio: "inherit" });

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => child.kill(signal));
}
child.on("exit", (code, signal) => process.exit(code ?? (signal ? 1 : 0)));
