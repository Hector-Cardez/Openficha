import "./env"

import { existsSync } from "node:fs"
import { createServer, type Server } from "node:http"
import path from "node:path"
import { fileURLToPath } from "node:url"

import cookieParser from "cookie-parser"
import express from "express"

import { listAllApplications } from "./applications"
import { registerApi } from "./api/index"
import { syncLiveSpreadsheet } from "./spreadsheet"

const serverDir = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(serverDir, "..")

function listenPort() {
  const raw = process.env.PORT
  if (!raw) return 43211
  const port = Number(raw)
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be a whole number from 1 to 65535.")
  }
  return port
}

async function start() {
  const port = listenPort()
  const app = express()
  app.set("trust proxy", 1)
  app.use(express.json({ limit: "1mb" }))
  app.use(cookieParser())
  registerApi(app)

  const httpServer = createServer(app)
  const production = process.env.NODE_ENV === "production"

  if (production) {
    const dist = path.join(root, "client", "dist")
    const indexHtml = path.join(dist, "index.html")
    if (!existsSync(indexHtml)) {
      throw new Error(
        "Missing client/dist/index.html. The client folder has to be in this deploy. On Railway set the root directory to / and run npm run build.",
      )
    }
    app.use(express.static(dist))
    app.get(/.*/, (req, res) => {
      if (req.path.startsWith("/api/")) {
        res.status(404).json({ error: "Not found." })
        return
      }
      res.sendFile(indexHtml)
    })
  } else {
    const { createServer: createViteServer } = await import("vite")
    const vite = await createViteServer({
      configFile: path.join(root, "vite.config.ts"),
      server: { middlewareMode: true, hmr: { server: httpServer } },
      appType: "spa",
    })
    app.use(vite.middlewares)
  }

  await listenOn(httpServer, { port, host: "0.0.0.0" })
  const bound = httpServer.address()
  const where = bound && typeof bound === "object" ? `${bound.address}:${bound.port}` : "open"
  console.log(`Openficha at http://127.0.0.1:${port} (${where})`)

  try {
    await syncLiveSpreadsheet(await listAllApplications())
  } catch (error) {
    console.error("Could not refresh the Excel backup", error)
  }
}

function listenOn(server: Server, options: { port: number; host: string }) {
  return new Promise<void>((resolve, reject) => {
    const onError = (error: Error) => {
      server.off("listening", onListening)
      reject(error)
    }
    const onListening = () => {
      server.off("error", onError)
      resolve()
    }
    server.once("error", onError)
    server.once("listening", onListening)
    server.listen(options)
  })
}

void start().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
