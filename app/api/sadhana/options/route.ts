import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { getSessionFromRequest } from "@/lib/auth";

export async function GET() {
  const { data, error } = await supabaseAdmin
    .from("activity_options")
    .select("*")
    .order("category")
    .order("sort_order");

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Group by category
  const grouped: Record<string, Array<{ id: string; option_value: string; sort_order: number }>> = {};
  for (const row of data || []) {
    if (!grouped[row.category]) grouped[row.category] = [];
    grouped[row.category].push({ id: row.id, option_value: row.option_value, sort_order: row.sort_order });
  }

  return NextResponse.json({ options: grouped, raw: data });
}

export async function POST(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session?.isAdmin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { category, option_value, sort_order } = await req.json();
  if (!category || !option_value) {
    return NextResponse.json({ error: "Category and option_value are required." }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .from("activity_options")
    .insert({ category, option_value, sort_order: sort_order || 0 })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ option: data });
}

export async function DELETE(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session?.isAdmin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await req.json();
  const { error } = await supabaseAdmin.from("activity_options").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
