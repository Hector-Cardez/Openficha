import type { IncomingMessage, ServerResponse } from "node:http"

import type { NextFunction, Request, Response } from "express"

import { createApp } from "../server/app"

const app = createApp()

export const config = {
  runtime: "nodejs",
  maxDuration: 30,
}

export default function handler(req: IncomingMessage, res: ServerResponse) {
  app(req as Request, res as Response, ((error?: unknown) => {
    if (res.writableEnded) return
    if (error) {
      res.statusCode = 500
      res.setHeader("content-type", "application/json; charset=utf-8")
      res.end(JSON.stringify({ error: "Could not complete that request." }))
      return
    }
    res.statusCode = 404
    res.setHeader("content-type", "application/json; charset=utf-8")
    res.end(JSON.stringify({ error: "Not found." }))
  }) as NextFunction)
}
