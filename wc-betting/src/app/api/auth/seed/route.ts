import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabase"

export async function POST() {
  const email = "hellresiak@gmail.com"
  const password = "kogleo"

  const { data: existing } = await supabaseAdmin
    .from("users")
    .select("id")
    .eq("email", email)
    .single()

  if (existing) {
    return NextResponse.json({ message: "Admin already exists" })
  }

  const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name: "Kogleo" },
  })

  if (authError) {
    return NextResponse.json({ error: authError.message }, { status: 400 })
  }

  const { error: dbError } = await supabaseAdmin.from("users").upsert(
    {
      id: authData.user.id,
      email,
      name: "Kogleo",
      is_admin: true,
    },
    { onConflict: "id" }
  )

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 })
  }

  return NextResponse.json({ success: true, message: "Admin seeded: hellresiak@gmail.com / kogleo" })
}
