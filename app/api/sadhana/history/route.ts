import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { getSessionFromRequest } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const userId = searchParams.get("userId") || session.userId;
  const days = parseInt(searchParams.get("days") || "7");

  // Check permission: only own history, counsellor mentees, or admin
  if (userId !== session.userId && !session.isAdmin) {
    // Verify counsellor-mentee relationship
    const { data: rel } = await supabaseAdmin
      .from("counsellor_assignments")
      .select("id")
      .eq("mentee_id", userId)
      .eq("counsellor_id", session.userId)
      .eq("counsellor_approved", true)
      .single();

    if (!rel) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  const fromDate = new Date();
  fromDate.setDate(fromDate.getDate() - days + 1);
  const fromStr = fromDate.toISOString().split("T")[0];
  const toStr = new Date().toISOString().split("T")[0];

  const { data, error } = await supabaseAdmin
    .from("sadhana_logs")
    .select("*")
    .eq("user_id", userId)
    .gte("log_date", fromStr)
    .lte("log_date", toStr)
    .order("log_date", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ logs: data || [], fromDate: fromStr, toDate: toStr });
}
