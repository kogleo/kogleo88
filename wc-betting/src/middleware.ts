import { createServerClient } from "@supabase/ssr"
import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

function redirectWithCookies(
  url: URL,
  cookies: { name: string; value: string; options: Record<string, string> }[],
): NextResponse {
  const res = NextResponse.redirect(url)
  for (const { name, value, options } of cookies) {
    res.cookies.set(name, value, options as any)
  }
  return res
}

export async function middleware(req: NextRequest) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseKey) {
    return NextResponse.next()
  }

  let res = NextResponse.next({ request: req })
  const pendingCookies: { name: string; value: string; options: Record<string, string> }[] = []

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return req.cookies.getAll()
      },
      setAll(cookiesToSet) {
        for (const { name, value, options } of cookiesToSet) {
          res.cookies.set(name, value, options as any)
          pendingCookies.push({ name, value, options: options as any })
        }
      },
    },
  })

  const { data: { session } } = await supabase.auth.getSession()

  const isAuthPage = req.nextUrl.pathname === "/login" || req.nextUrl.pathname === "/register"
  const isHomePage = req.nextUrl.pathname === "/"

  if (isHomePage) {
    const url = req.nextUrl.clone()
    if (session) {
      url.pathname = "/dashboard"
    } else {
      url.pathname = "/login"
    }
    return redirectWithCookies(url, pendingCookies)
  }

  if (!session && !isAuthPage) {
    const url = req.nextUrl.clone()
    url.pathname = "/login"
    return redirectWithCookies(url, pendingCookies)
  }

  return res
}

export const config = {
  matcher: ["/", "/dashboard", "/leaderboard", "/my-bets", "/admin", "/login", "/register"],
}
