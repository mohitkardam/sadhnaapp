"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function LogoutPage() {
  const router = useRouter();

  useEffect(() => {
    fetch("/api/auth/login", { method: "DELETE" }).then(() => {
      router.push("/login");
      router.refresh();
    });
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center space-y-3">
        <div className="spinner mx-auto w-8 h-8 border-saffron-500" />
        <p style={{ color: "var(--text-secondary)" }}>Signing out...</p>
      </div>
    </div>
  );
}
