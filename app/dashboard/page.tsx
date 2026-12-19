import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase";
import DashboardClient from "./DashboardClient";

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.accountApproved) redirect("/dashboard/pending");

  // Fetch user details + counsellor assignments
  const { data: user } = await supabaseAdmin
    .from("users")
    .select("id, username, display_name, is_counsellor, is_admin, telegram_chat_id")
    .eq("id", session.userId)
    .single();

  const { data: assignments } = await supabaseAdmin
    .from("counsellor_assignments")
    .select("counsellor_approved, admin_approved, counsellor:counsellor_id(id, username, display_name)")
    .eq("mentee_id", session.userId);

  // Pending mentees count (for counsellors)
  let pendingMentees = 0;
  if (user?.is_counsellor) {
    const { count } = await supabaseAdmin
      .from("counsellor_assignments")
      .select("*", { count: "exact", head: true })
      .eq("counsellor_id", session.userId)
      .eq("counsellor_approved", false);
    pendingMentees = count || 0;
  }

  return (
    <DashboardClient
      user={user}
      assignments={assignments || []}
      pendingMentees={pendingMentees}
      session={session}
    />
  );
}
