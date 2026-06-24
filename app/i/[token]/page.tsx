"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import AuthGuard from "@/components/AuthGuard";
import { useAuth } from "@/lib/auth-context";
import { joinCourseByInviteToken } from "@/lib/courses";

export default function InvitePage() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user || !params.token) return;
    joinCourseByInviteToken(params.token, user.uid)
      .then((courseId) => router.replace(`/courses/${courseId}`))
      .catch((err) => {
        setError(err instanceof Error ? err.message : "קישור ההזמנה לא תקין");
      });
  }, [params.token, router, user]);

  return (
    <AuthGuard>
      <div className="flex min-h-dvh items-center justify-center bg-brutal-paper p-4">
        <div className="brutal-card max-w-sm space-y-3 p-6 text-center">
          <h1 className="font-display text-3xl">מצטרפים לקורס</h1>
          {error ? (
            <p className="font-bold text-brutal-red">{error}</p>
          ) : (
            <p className="font-bold text-brutal-grey">
              רגע קטן, אנחנו מחברים אותך לקורס ופותחים הרשאת יצירת שאלות.
            </p>
          )}
        </div>
      </div>
    </AuthGuard>
  );
}
