// Ensure this route runs in the Node.js runtime (allows plain-http fetches)
export const runtime = "nodejs"

import type { NextRequest } from "next/server"

export async function POST(req: NextRequest) {
  const body = await req.text() // accept raw text to forward directly
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://23.239.4.160:5000"

  const apiRes = await fetch(`${apiUrl}/api/auth/student/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
  })

  // Stream/passthrough the exact body & content-type
  const contentType = apiRes.headers.get("content-type") ?? "text/plain"
  const rawBody = await apiRes.arrayBuffer()

  return new Response(rawBody, {
    status: apiRes.status,
    headers: { "Content-Type": contentType },
  })
}
