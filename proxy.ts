import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"

import { ACCOUNTS, SUPABASE_KEY, SUPABASE_URL } from "@/lib/accounts"

/** Everything else needs an account. */
const OPEN_PAGES = ["/sign-in", "/sign-up", "/forgot-password", "/privacy", "/try", "/api/try"]

/**
 * Runs before every page: renews the session and sends signed-out visitors to the sign-in page.
 * This is only for convenience. The layout, every server route and the database check again.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request })

  if (!ACCOUNTS) return response

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (changed, headers) => {
        for (const { name, value } of changed) request.cookies.set(name, value)
        response = NextResponse.next({ request })
        for (const { name, value, options } of changed) response.cookies.set(name, value, options)
        // They forbid storing this answer. Otherwise a cache could hand one person's session to another.
        for (const [name, value] of Object.entries(headers)) response.headers.set(name, value)
      },
    },
  })

  const { data } = await supabase.auth.getClaims()
  const { pathname, search } = request.nextUrl

  if (data || OPEN_PAGES.some((page) => pathname === page || pathname.startsWith(`${page}/`))) {
    return response
  }

  const signIn = new URL("/sign-in", request.url)
  if (pathname !== "/") signIn.searchParams.set("next", pathname + search)

  const refusal = pathname.startsWith("/api/")
    ? NextResponse.json({ error: "Please sign in first." }, { status: 401 })
    : NextResponse.redirect(signIn)

  // If the session has just ended, the browser has to forget it.
  for (const cookie of response.cookies.getAll()) refusal.cookies.set(cookie)

  return refusal
}

export const config = {
  // Not for files, such as pictures and scripts.
  matcher: ["/((?!_next/|_vercel/|.*\\.(?:ico|png|svg|jpg|webp|txt|xml|webmanifest)$).*)"],
}
