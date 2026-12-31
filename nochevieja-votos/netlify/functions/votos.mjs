import { getStore } from "@netlify/blobs"

const PEOPLE = ["andrea-piqueras", "andrea-plaza", "borja", "laura", "paula", "alberto"]
const DISHES = ["gambas", "tartar", "hummus", "brioche", "pulpo", "carrillera",
  "limon", "frambuesa", "avellana", "naranja", "brownie"]

const json = (body, status = 200) =>
  Response.json(body, { status, headers: { "cache-control": "no-store" } })

// Un registro por persona: así dos personas nunca pisan los votos de la otra.
export default async (req) => {
  const store = getStore({ name: "votos-2026", consistency: "strong" })

  if (req.method === "GET") {
    const all = await Promise.all(PEOPLE.map((p) => store.get(p, { type: "json" })))
    return json(Object.fromEntries(PEOPLE.map((p, i) => [p, all[i] ?? {}])))
  }

  if (req.method === "POST") {
    const body = await req.json().catch(() => null)
    if (!body || !PEOPLE.includes(body.person) || typeof body.votes !== "object" || !body.votes)
      return json({ error: "Petición no válida" }, 400)
    const votes = {}
    for (const d of DISHES) {
      const n = body.votes[d]
      if (n === undefined) continue
      if (!Number.isInteger(n) || n < 1 || n > 10) return json({ error: "Nota no válida" }, 400)
      votes[d] = n
    }
    await store.setJSON(body.person, votes)
    return json({ ok: true })
  }

  return json({ error: "Método no permitido" }, 405)
}

export const config = { path: "/api/votos" }
