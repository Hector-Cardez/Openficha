import type { Request, Response } from "express"

import { OTHER_CITY, allCities } from "../geo"

export function getCities(req: Request, res: Response) {
  const country = String(req.query.country ?? "")
  const state = String(req.query.state ?? "")
  res.json({
    items: [...allCities(country, state), { name: OTHER_CITY, validated: false }],
  })
}
