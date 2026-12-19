import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase";
import AdminOverviewClient from "./AdminOverviewClient";

export default async function AdminPage() {
  const session = await getSession();
  if (!session?.isAdmin) redirect("/dashboard");

  const today = new Date().toISOString().split("T")[0];

  // Stats
  const [
    { count: totalUsers },
    { count: activeCounsellors },
    { count: todaySubmissions },
    { count: pendingApprovals },
    { count: totalApproved },
  ] = await Promise.all([
    supabaseAdmin.from("users").select("*", { count: "exact", head: true }).eq("is_admin", false),
    supabaseAdmin.from("users").select("*", { count: "exact", head: true }).eq("is_counsellor", true),
    supabaseAdmin.from("sadhana_logs").select("*", { count: "exact", head: true }).eq("log_date", today),
    supabaseAdmin.from("counsellor_assignments").select("*", { count: "exact", head: true }).or("counsellor_approved.eq.false,admin_approved.eq.false"),
    supabaseAdmin.from("users").select("*", { count: "exact", head: true }).eq("account_approved", true).eq("is_admin", false),
  ]);

  return (
    <AdminOverviewClient
      stats={{
        totalUsers: totalUsers || 0,
        activeCounsellors: activeCounsellors || 0,
        todaySubmissions: todaySubmissions || 0,
        totalApproved: totalApproved || 0,
        pendingApprovals: pendingApprovals || 0,
      }}
      session={session}
    />
  );
}
