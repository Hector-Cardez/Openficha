import type { IncomingMessage, ServerResponse } from "node:http"

import type { Request, Response } from "express"

import { createApp } from "./app"

const app = createApp()

export default function handler(req: IncomingMessage, res: ServerResponse) {
  app(req as Request, res as Response)
}
