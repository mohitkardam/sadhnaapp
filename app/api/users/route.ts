import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { getSessionFromRequest } from "@/lib/auth";

// GET /api/users?role=counsellor  — public endpoint for registration form
// GET /api/users                   — admin only: all users
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const role = searchParams.get("role");

  // Public: fetch counsellors for registration dropdown
  if (role === "counsellor") {
    const { data, error } = await supabaseAdmin
      .from("users")
      .select("id, username, display_name")
      .eq("is_counsellor", true)
      .eq("account_approved", true)
      .order("display_name");

    if (error) return NextResponse.json({ counsellors: [] });
    return NextResponse.json({ counsellors: data });
  }

  // Admin-only: all users with assignments
  const session = await getSessionFromRequest(req);
  if (!session?.isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { data: users, error } = await supabaseAdmin
    .from("users")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Enrich with assignments
  const { data: assignments } = await supabaseAdmin
    .from("counsellor_assignments")
    .select("*, counsellor:counsellor_id(id, username, display_name)");

  const enriched = users.map((u) => ({
    ...u,
    assignments: (assignments || []).filter((a) => a.mentee_id === u.id),
  }));

  return NextResponse.json({ users: enriched });
}

// PATCH /api/users — admin updates user fields
export async function PATCH(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session?.isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { userId, updates } = await req.json();
  if (!userId || !updates) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  const allowedFields = ["is_counsellor", "is_admin", "account_approved"];
  const sanitized: Record<string, unknown> = {};
  for (const key of allowedFields) {
    if (key in updates) sanitized[key] = updates[key];
  }

  const { error } = await supabaseAdmin.from("users").update(sanitized).eq("id", userId);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ success: true });
}
