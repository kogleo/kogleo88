import { readFileSync, existsSync } from "fs"
import { resolve, dirname } from "path"
import { fileURLToPath } from "url"

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = resolve(__dirname, "..")

function loadEnv() {
  const envPath = resolve(root, ".env.local")
  if (!existsSync(envPath)) {
    console.error("Missing .env.local")
    process.exit(1)
  }
  for (const line of readFileSync(envPath, "utf-8").split("\n")) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith("#")) continue
    const [k, ...v] = trimmed.split("=")
    if (k && v.length) process.env[k.trim()] = v.join("=").trim()
  }
}

loadEnv()

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
const MANAGEMENT_TOKEN = process.env.SUPABASE_MANAGEMENT_TOKEN

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env.local")
  process.exit(1)
}

const PROJECT_REF = SUPABASE_URL.match(/https:\/\/(.+)\.supabase\.co/)?.[1]
if (!PROJECT_REF) {
  console.error("Could not extract project ref from SUPABASE_URL")
  process.exit(1)
}

const SCHEMA_SQL = readFileSync(resolve(root, "src/lib/schema.sql"), "utf-8")

async function api(path, options = {}) {
  const url = path.startsWith("http") ? path : `${SUPABASE_URL}${path}`
  const res = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      Accept: "application/json",
      ...options.headers,
    },
  })
  const text = await res.text()
  let data
  try {
    data = JSON.parse(text)
  } catch {
    data = text
  }
  return { ok: res.ok, status: res.status, data }
}

async function createTables() {
  if (MANAGEMENT_TOKEN) {
    console.log("Creating tables via Management API...")
    const res = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/database/query`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${MANAGEMENT_TOKEN}`,
      },
      body: JSON.stringify({ query: SCHEMA_SQL }),
    })
    if (!res.ok) {
      const text = await res.text()
      throw new Error(`Management API error (${res.status}): ${text}`)
    }
    console.log("Tables created.\n")
    return
  }

  // Check if tables already exist
  const { ok } = await api("/rest/v1/matches?limit=1")
  if (ok) {
    console.log("Tables already exist.\n")
    return
  }

  console.log("Tables do not exist and no SUPABASE_MANAGEMENT_TOKEN is set.")
  console.log("")
  console.log("To create tables, paste the SQL below into your Supabase SQL Editor:")
  console.log("  https://supabase.com/dashboard/project/" + PROJECT_REF + "/sql/new")
  console.log("")
  console.log("--- SQL START ---")
  console.log(SCHEMA_SQL)
  console.log("--- SQL END ---")
  console.log("")
  console.log("After running the SQL, re-run this script to seed data.")
  process.exit(0)
}

async function getAuthUserId(email) {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/admin/users?email=${encodeURIComponent(email)}`, {
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
    },
  })
  if (res.ok) {
    const data = await res.json()
    if (data?.users?.length) return data.users[0].id
  }
  return null
}

async function seedAdminUser() {
  console.log("Seeding admin user (hellresiak@gmail.com)...")

  let authUserId = await getAuthUserId("hellresiak@gmail.com")

  if (!authUserId) {
    const authRes = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: SERVICE_KEY,
        Authorization: `Bearer ${SERVICE_KEY}`,
      },
      body: JSON.stringify({
        email: "hellresiak@gmail.com",
        password: "kogleo",
        email_confirm: true,
        user_metadata: { name: "Kogleo" },
      }),
    })
    if (!authRes.ok) {
      const text = await authRes.text()
      throw new Error(`Auth error (${authRes.status}): ${text}`)
    }
    const data = await authRes.json()
    authUserId = data.id
    console.log("  Created in auth.users.")
  } else {
    console.log("  Already exists in auth.users.")
  }

  if (!authUserId) throw new Error("Could not determine auth user ID")

  const { ok } = await api("/rest/v1/users", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates" },
    body: JSON.stringify({
      id: authUserId,
      email: "hellresiak@gmail.com",
      name: "Kogleo",
      is_admin: true,
    }),
  })
  if (!ok) {
    const { data } = await api("/rest/v1/users", {
      method: "POST",
      body: JSON.stringify({
        id: authUserId,
        email: "hellresiak@gmail.com",
        name: "Kogleo",
        is_admin: true,
      }),
    })
    if (!ok && !String(data).includes("duplicate")) {
      throw new Error(`User upsert failed: ${JSON.stringify(data)}`)
    }
  }

  console.log("  Upserted into public.users.\n")
}

async function importMatches() {
  console.log("Importing matches...")

  const raw = readFileSync(resolve(root, "src/data/matches.json"), "utf-8")
  const { matches } = JSON.parse(raw)

  let count = 0
  for (const match of matches) {
    const { ok } = await api("/rest/v1/matches", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify({
        match_id: match.match_id,
        home: match.home,
        away: match.away,
        date: match.date,
        time: match.time,
        odds: match.odds,
      }),
    })
    if (ok || (!ok && match.match_id)) count++
  }

  console.log(`  Done. ${count} matches imported.\n`)
}

async function main() {
  console.log("=== Supabase Seed Script ===\n")

  await createTables()
  await seedAdminUser()
  await importMatches()

  console.log("Seed complete!")
}

main().catch((err) => {
  console.error("Fatal:", err.message)
  process.exit(1)
})
