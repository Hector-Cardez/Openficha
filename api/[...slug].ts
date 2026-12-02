export { default } from "../server/vercel"

export const config = {
  runtime: "nodejs",
  maxDuration: 30,
  includeFiles: "server/google-sheet/**",
}
