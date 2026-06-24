"use client";

import Link from "next/link";
import AdminGuard from "@/components/AdminGuard";

export default function AdminQuestionsPage() {
  return (
    <AdminGuard>
      <div className="min-h-dvh bg-brutal-paper p-4">
        <div className="mx-auto max-w-lg space-y-4">
          <Link href="/" className="text-sm font-bold text-brutal-grey">
            ← חזרה
          </Link>
          <div className="brutal-card p-5">
            <h1 className="font-display text-3xl">ניהול שאלות</h1>
            <p className="mt-2 text-sm font-bold text-brutal-grey">
              ניהול שאלות עבר לרמת הקורס. היכנס לקורס שיצרת ולחץ על ניהול קורס.
            </p>
          </div>
        </div>
      </div>
    </AdminGuard>
  );
}
