import "./env"

import cookieParser from "cookie-parser"
import express from "express"

import { registerApi } from "./api/index"

export function createApp() {
  const app = express()
  app.set("trust proxy", 1)
  app.use(express.json({ limit: "1mb" }))
  app.use(cookieParser())
  registerApi(app)
  return app
}
