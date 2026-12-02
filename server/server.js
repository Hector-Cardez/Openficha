// Start from the repository root: npm start
// That runs: node server/server.js
import { tsImport } from "tsx/esm/api"

if (!process.env.NODE_ENV) process.env.NODE_ENV = "production"

await tsImport("./index.ts", import.meta.url)
