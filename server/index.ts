import { existsSync } from "node:fs"
import { createServer, type Server } from "node:http"
import path from "node:path"

const envFile = path.join(process.cwd(), "server/.env")
if (existsSync(envFile)) process.loadEnvFile(envFile)

import cookieParser from "cookie-parser"
import express from "express"
import { createServer as createViteServer } from "vite"

import { listAllApplications } from "./applications"
import { registerApi } from "./api/index"
import { syncLiveSpreadsheet } from "./spreadsheet"

const PORT = 43211
const root = process.cwd()

async function start() {
  const app = express()
  app.use(express.json({ limit: "1mb" }))
  app.use(cookieParser())
  registerApi(app)

  // One IPv4 socket on every interface. A second listener on :: makes the
  // preview dial the IPv6 wildcard and refuse the page.
  const httpServer = createServer(app)

  if (process.env.NODE_ENV === "production") {
    const dist = path.join(root, "dist")
    app.use(express.static(dist))
    app.get(/.*/, (_req, res) => {
      res.sendFile(path.join(dist, "index.html"))
    })
  } else {
    const vite = await createViteServer({
      configFile: path.join(root, "vite.config.ts"),
      server: { middlewareMode: true, hmr: { server: httpServer } },
      appType: "spa",
    })
    app.use(vite.middlewares)
  }

  await listenOn(httpServer, { port: PORT, host: "0.0.0.0" })
  const bound = httpServer.address()
  const where = bound && typeof bound === "object" ? `${bound.address}:${bound.port}` : "open"
  console.log(`Openficha at http://127.0.0.1:${PORT} (${where})`)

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

void start()
