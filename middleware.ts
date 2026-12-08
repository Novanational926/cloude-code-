import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";

export async function middleware(request: NextRequest) {
  const response = NextResponse.next({ request: { headers: request.headers } });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll: () => request.cookies.getAll(), setAll: (cookies) => cookies.forEach(c => response.cookies.set(c.name,c.value,c.options)) } }
  );
  const { data: { user } } = await supabase.auth.getUser();
  if (request.nextUrl.pathname.startsWith("/admin") && !request.nextUrl.pathname.startsWith("/admin/login") && !user) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }
  if (request.nextUrl.pathname.startsWith("/admin") && user && !request.nextUrl.pathname.startsWith("/admin/login")) {
    const email=(user.email||"").toLowerCase().trim();
    const envEmails=(process.env.ALLOWED_ADMIN_EMAILS||"").split(",").map(v=>v.trim().toLower().trim()).filter(Boolean);
    if (!envEmails.includes(email)) {
      await supabase.auth.signOut();
      return NextResponse.redirect(new URL("/admin/login?denied=1", request.url));
    }
  }
  return response;
}

export const config = { matcher: ["/admin/:path*"] };
