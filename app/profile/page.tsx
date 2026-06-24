"use client";

import AppShell from "@/components/AppShell";
import { useAuth } from "@/lib/auth-context";

export default function ProfilePage() {
  const { profile, signOut } = useAuth();

  return (
    <AppShell>
      <div className="space-y-5 px-4 py-5">
        <header>
          <p className="text-xs font-black text-brutal-red">חשבון</p>
          <h1 className="font-display text-4xl">פרופיל</h1>
        </header>

        <div className="brutal-card space-y-4 p-5">
          <div>
            <div className="text-xs font-black text-brutal-grey">שם תצוגה</div>
            <div className="font-display text-3xl">{profile?.displayName}</div>
          </div>
          <div>
            <div className="text-xs font-black text-brutal-grey">אימייל</div>
            <div className="font-bold">{profile?.email}</div>
          </div>
          <button onClick={signOut} className="brutal-btn-black w-full">
            התנתקות
          </button>
        </div>
      </div>
    </AppShell>
  );
}
