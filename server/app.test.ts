import assert from "node:assert/strict"
import { createServer } from "node:http"
import test from "node:test"

import { createApp } from "./app"

test("the client sign-in route answers on the same host as the pages", async () => {
  const previous = {
    CLIENT_LOGIN_1: process.env.CLIENT_LOGIN_1,
    ADMIN_SESSION_SECRET: process.env.ADMIN_SESSION_SECRET,
  }
  process.env.CLIENT_LOGIN_1 = "north:north-code"
  process.env.ADMIN_SESSION_SECRET = "test-session-secret"
  const server = createServer(createApp())
  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", resolve)
  })
  const address = server.address()
  assert.ok(address && typeof address === "object")
  try {
    const missing = await fetch(`http://127.0.0.1:${address.port}/api/client-account/nobody`)
    assert.equal(missing.status, 404)
    const known = await fetch(`http://127.0.0.1:${address.port}/api/client-account/north`)
    assert.equal(known.status, 200)
    assert.equal((await known.json()).username, "north")
    const login = await fetch(`http://127.0.0.1:${address.port}/api/client-login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "north", code: "north-code" }),
    })
    assert.equal(login.status, 200)
    assert.equal((await login.json()).username, "north")
    assert.match(login.headers.get("set-cookie") ?? "", /openficha_client=/)
  } finally {
    process.env.CLIENT_LOGIN_1 = previous.CLIENT_LOGIN_1
    process.env.ADMIN_SESSION_SECRET = previous.ADMIN_SESSION_SECRET
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()))
    })
  }
})
