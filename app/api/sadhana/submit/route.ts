import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { getSessionFromRequest } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!session.accountApproved) {
    return NextResponse.json({ error: "Account not yet approved." }, { status: 403 });
  }

  const { log_date, selected_data } = await req.json();

  if (!log_date || !selected_data || typeof selected_data !== "object") {
    return NextResponse.json({ error: "Missing log_date or selected_data." }, { status: 400 });
  }

  // Validate date — cannot be more than 2 days in the past, not in future
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const logDate = new Date(log_date);
  logDate.setHours(0, 0, 0, 0);
  const diffDays = Math.floor((today.getTime() - logDate.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return NextResponse.json({ error: "Cannot log for future dates." }, { status: 400 });
  }
  if (diffDays > 2) {
    return NextResponse.json({ error: "Can only log up to 2 days back." }, { status: 400 });
  }

  // Upsert
  const { data, error } = await supabaseAdmin
    .from("sadhana_logs")
    .upsert(
      { user_id: session.userId, log_date, selected_data },
      { onConflict: "user_id,log_date" }
    )
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true, log: data });
}
