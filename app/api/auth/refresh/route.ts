import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { getSessionFromRequest, signToken, createAuthCookie } from "@/lib/auth";

/**
 * POST /api/auth/refresh
 *
 * Re-reads the user's current state from the database and re-issues
 * a fresh JWT cookie with up-to-date flags (accountApproved, isAdmin, isCounsellor).
 *
 * Called by the pending page after detecting that approvals are complete,
 * because the original login cookie still carries accountApproved=false.
 */
export async function POST(req: NextRequest) {
  // We still need the old token to know WHO the user is
  const session = await getSessionFromRequest(req);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Fetch current DB state
  const { data: user, error } = await supabaseAdmin
    .from("users")
    .select("id, username, display_name, is_admin, is_counsellor, account_approved")
    .eq("id", session.userId)
    .single();

  if (error || !user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  // Issue a new token with fresh flags from DB
  const newToken = await signToken({
    userId: user.id,
    username: user.username,
    displayName: user.display_name || user.username,
    isAdmin: user.is_admin,
    isCounsellor: user.is_counsellor,
    accountApproved: user.account_approved,
  });

  const response = NextResponse.json({
    success: true,
    accountApproved: user.account_approved,
    isAdmin: user.is_admin,
    isCounsellor: user.is_counsellor,
  });

  response.cookies.set(createAuthCookie(newToken));
  return response;
}
