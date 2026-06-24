"use client";

import { ReactNode } from "react";
import AuthGuard from "./AuthGuard";
import BottomNav from "./BottomNav";

export default function AppShell({ children }: { children: ReactNode }) {
  return (
    <AuthGuard>
      <div className="min-h-dvh bg-brutal-paper pb-20">
        <main className="mx-auto min-h-dvh w-full max-w-lg">{children}</main>
        <BottomNav />
      </div>
    </AuthGuard>
  );
}
