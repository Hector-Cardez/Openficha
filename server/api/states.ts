import type { Request, Response } from "express"

import { allStates } from "../geo"

export function getStates(_req: Request, res: Response) {
  res.json({ items: allStates() })
}
