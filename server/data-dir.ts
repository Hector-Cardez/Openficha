import os from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"

const serverDir = path.dirname(fileURLToPath(import.meta.url))

export function dataDir() {
  const custom = process.env.DATA_DIR || process.env.RAILWAY_VOLUME_MOUNT_PATH
  if (custom?.trim()) return path.resolve(custom.trim())
  if (process.env.VERCEL) return path.join(os.tmpdir(), "openficha")
  return path.join(serverDir, "data")
}

export function dataPath(name: string) {
  return path.join(dataDir(), name)
}
