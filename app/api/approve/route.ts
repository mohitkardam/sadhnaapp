import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { getSessionFromRequest } from "@/lib/auth";
import { sendTelegramMessage, formatApprovalMessage } from "@/lib/telegram";

export async function POST(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { assignmentId, type, action } = await req.json();
  // type: 'counsellor' | 'admin'
  // action: 'approve' | 'reject'

  if (!assignmentId || !type || !action) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  // Fetch the assignment
  const { data: assignment, error: fetchErr } = await supabaseAdmin
    .from("counsellor_assignments")
    .select("*, mentee:mentee_id(id, username, display_name, telegram_chat_id, account_approved)")
    .eq("id", assignmentId)
    .single();

  if (fetchErr || !assignment) {
    return NextResponse.json({ error: "Assignment not found" }, { status: 404 });
  }

  // Authorization check
  if (type === "counsellor" && assignment.counsellor_id !== session.userId && !session.isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (type === "admin" && !session.isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (action === "reject") {
    await supabaseAdmin.from("counsellor_assignments").delete().eq("id", assignmentId);
    return NextResponse.json({ success: true, action: "rejected" });
  }

  // Approve
  const updateField = type === "counsellor" ? "counsellor_approved" : "admin_approved";
  const { error: updateErr } = await supabaseAdmin
    .from("counsellor_assignments")
    .update({ [updateField]: true })
    .eq("id", assignmentId);

  if (updateErr) return NextResponse.json({ error: updateErr.message }, { status: 500 });

  // Re-fetch to check if both approved
  const { data: updated } = await supabaseAdmin
    .from("counsellor_assignments")
    .select("counsellor_approved, admin_approved")
    .eq("id", assignmentId)
    .single();

  const mentee = assignment.mentee as { id: string; username: string; display_name: string; telegram_chat_id: number | null; account_approved: boolean };

  if (updated?.counsellor_approved && updated?.admin_approved && !mentee.account_approved) {
    // Fully approved — unlock the account
    await supabaseAdmin
      .from("users")
      .update({ account_approved: true })
      .eq("id", mentee.id);

    // Also upgrade to counsellor if requested
    const { data: userRow } = await supabaseAdmin
      .from("users")
      .select("counsellor_requested")
      .eq("id", mentee.id)
      .single();

    if (userRow?.counsellor_requested) {
      await supabaseAdmin.from("users").update({ is_counsellor: true }).eq("id", mentee.id);
    }

    // Notify mentee
    if (mentee.telegram_chat_id) {
      await sendTelegramMessage(
        mentee.telegram_chat_id,
        formatApprovalMessage(
          mentee.display_name || mentee.username,
          process.env.NEXT_PUBLIC_APP_URL || ""
        )
      );
    }
  }

  return NextResponse.json({ success: true, action: "approved" });
}

// GET assignments for the currently logged-in user (mentee view — for pending page)
// OR all assignments (admin/counsellor view)
export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const view = searchParams.get("view");
  // view = "mentee"      → all assignments where I am the mentee (for pending page)
  // view = "counsellor"  → all assignments where I am the counsellor (for counsellor dashboard)
  // default (admin)      → all assignments in the system

  if (view === "mentee") {
    // Return ALL assignments for this user as a mentee (approved or not)
    const { data, error } = await supabaseAdmin
      .from("counsellor_assignments")
      .select(`
        id, counsellor_approved, admin_approved,
        counsellor:counsellor_id(id, username, display_name)
      `)
      .eq("mentee_id", session.userId)
      .order("created_at", { ascending: true });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ assignments: data || [] });
  }

  if (view === "counsellor") {
    // Return ALL assignments where this user is the counsellor (any approval state)
    const { data, error } = await supabaseAdmin
      .from("counsellor_assignments")
      .select(`
        id, mentee_id, counsellor_approved, admin_approved,
        mentee:mentee_id(id, username, display_name, account_approved)
      `)
      .eq("counsellor_id", session.userId)
      .order("created_at", { ascending: false });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ assignments: data || [] });
  }

  // Admin view — all assignments in the system
  if (!session.isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { data, error } = await supabaseAdmin
    .from("counsellor_assignments")
    .select(`
      *,
      mentee:mentee_id(id, username, display_name, created_at, account_approved, is_counsellor),
      counsellor:counsellor_id(id, username, display_name)
    `)
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ assignments: data || [] });
}
