export default async function handler(
  _req: unknown,
  res: { statusCode: number; setHeader: (name: string, value: string) => void; end: (body: string) => void },
) {
  try {
    const { createApp } = await import("../server/app")
    const app = createApp()
    res.statusCode = 200
    res.setHeader("content-type", "application/json; charset=utf-8")
    res.end(JSON.stringify({ ok: true, type: typeof app }))
  } catch (error) {
    res.statusCode = 500
    res.setHeader("content-type", "application/json; charset=utf-8")
    res.end(JSON.stringify({ ok: false, error: error instanceof Error ? error.message : "Could not start." }))
  }
}
