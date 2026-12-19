import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

export default async function RootPage() {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  if (!session.accountApproved) {
    redirect("/dashboard/pending");
  }

  if (session.isAdmin) {
    redirect("/admin");
  }

  redirect("/dashboard");
}
