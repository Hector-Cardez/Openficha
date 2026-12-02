import type { Request, Response } from "express"

import { createApplication } from "../applications"
import { isClientUsername } from "../clients"
import { applicationInputSchema, toStoredApplication } from "../validate"

export async function postApplication(req: Request, res: Response) {
  const parsed = applicationInputSchema.safeParse(req.body)
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {}
    for (const issue of parsed.error.issues) {
      const key = issue.path.join(".") || "form"
      if (!fieldErrors[key]) fieldErrors[key] = issue.message
    }
    res.status(400).json({ error: "Check the highlighted fields.", fieldErrors })
    return
  }

  const client = typeof req.body?.client === "string" ? req.body.client.trim().toLowerCase() : ""
  if (client && !isClientUsername(client)) {
    res.status(404).json({ error: "That form is not available." })
    return
  }

  try {
    const stored = await createApplication(toStoredApplication(parsed.data), client || undefined)
    res.json({ id: stored.id, reference: stored.reference })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save the application."
    res.status(400).json({ error: message })
  }
}
