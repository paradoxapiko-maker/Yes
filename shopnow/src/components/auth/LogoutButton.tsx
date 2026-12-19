"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

export default function LogoutButton({
  className = "",
}: {
  className?: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleLogout = async () => {
    setLoading(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.push("/");
      router.refresh();
    }
  };

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      className={`inline-flex items-center gap-2 text-[13px] text-[#666666] hover:text-[#000000] transition-colors disabled:opacity-50 cursor-pointer ${className}`}
    >
      <LogOut className="h-4 w-4 shrink-0" strokeWidth={1.75} />
      <span>{loading ? "Loggar ut..." : "Logga ut"}</span>
    </button>
  );
}
