import path from "node:path"

export function dataDir() {
  const custom = process.env.DATA_DIR || process.env.RAILWAY_VOLUME_MOUNT_PATH
  if (custom?.trim()) return path.resolve(custom.trim())
  return path.join(process.cwd(), "server", "data")
}

export function dataPath(name: string) {
  return path.join(dataDir(), name)
}
