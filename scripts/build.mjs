import { spawnSync } from "node:child_process"
import { cpSync, rmSync } from "node:fs"
import { fileURLToPath } from "node:url"
import path from "node:path"

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))

function run(bin, args) {
  const result = spawnSync(path.join(root, "node_modules", ".bin", bin), args, {
    cwd: root,
    stdio: "inherit",
  })
  if (result.status !== 0) process.exit(result.status ?? 1)
}

run("vite", ["build"])
rmSync(path.join(root, "dist"), { recursive: true, force: true })
cpSync(path.join(root, "client", "dist"), path.join(root, "dist"), { recursive: true })
run("esbuild", [
  "server/vercel.ts",
  "--bundle",
  "--platform=node",
  "--format=esm",
  "--outfile=api/_bundle.js",
  "--packages=external",
])
