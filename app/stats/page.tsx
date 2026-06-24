"use client";

import AppShell from "@/components/AppShell";
import { useAuth } from "@/lib/auth-context";

export default function StatsPage() {
  const { profile } = useAuth();
  const answered = profile?.totalAnswered || 0;
  const correct = profile?.totalCorrect || 0;
  const percent = answered > 0 ? Math.round((correct / answered) * 100) : null;

  return (
    <AppShell>
      <div className="space-y-5 px-4 py-5">
        <header>
          <p className="text-xs font-black text-brutal-red">כללי</p>
          <h1 className="font-display text-4xl">סטטיסטיקות</h1>
          <p className="mt-2 text-sm text-brutal-grey">
            גרסה ראשונה לסטטיסטיקות האישיות שלך בכל הקורסים.
          </p>
        </header>

        <div className="grid grid-cols-2 gap-3">
          <StatCard label="שאלות שנענו" value={answered} />
          <StatCard label="אחוז הצלחה" value={percent === null ? "-" : `${percent}%`} />
          <StatCard label="רצף נוכחי" value={profile?.currentStreak || 0} />
          <StatCard label="הרצף הכי טוב" value={profile?.bestStreak || 0} />
        </div>

        <div className="brutal-card p-4">
          <div className="mb-2 flex items-center justify-between text-sm font-black">
            <span>מד התקדמות</span>
            <span>{percent ?? 0}%</span>
          </div>
          <div className="h-8 border-3 border-brutal-black bg-white">
            <div
              className="h-full bg-brutal-red transition-all"
              style={{ width: `${percent ?? 0}%` }}
            />
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="brutal-card bg-white p-4 text-center">
      <div className="font-display text-3xl tabular-nums">{value}</div>
      <div className="mt-1 text-xs font-bold text-brutal-grey">{label}</div>
    </div>
  );
}
