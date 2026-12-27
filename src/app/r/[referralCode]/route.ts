import { NextResponse, type NextRequest } from "next/server";

/** /r/ABC12345?to=/properti/SRG-PK1-03060 -> simpan kode referral 30 hari, lalu redirect. */
export async function GET(req: NextRequest, ctx: { params: Promise<{ referralCode: string }> }) {
  const { referralCode } = await ctx.params;
  const to = req.nextUrl.searchParams.get("to") ?? "/";
  const safeTo = to.startsWith("/") && !to.startsWith("//") ? to : "/"; // cegah open redirect

  const res = NextResponse.redirect(new URL(safeTo, req.url));
  if (/^[A-Za-z0-9]{4,12}$/.test(referralCode)) {
    res.cookies.set("azam_ref", referralCode.toUpperCase(), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 30,
      path: "/",
    });
  }
  return res;
}
