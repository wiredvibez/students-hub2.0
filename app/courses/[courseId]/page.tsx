"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import AppShell from "@/components/AppShell";
import { useAuth } from "@/lib/auth-context";
import { getAverageGrade, getCourseDisplayName } from "@/lib/course-utils";
import {
  getCourse,
  getMembership,
  joinCourse,
  softDeleteCourse,
  unsubscribeFromCourse,
} from "@/lib/courses";
import type { Course, CourseMember } from "@/lib/types";

export default function CoursePage() {
  const params = useParams<{ courseId: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [course, setCourse] = useState<Course | null>(null);
  const [member, setMember] = useState<CourseMember | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleteText, setDeleteText] = useState("");
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);

  const courseId = params.courseId;
  const isCreator = Boolean(user && course?.createdBy === user.uid);
  const canCreateQuestions = isCreator || Boolean(member?.canCreateQuestions);
  const inviteUrl = useMemo(() => {
    if (!course || typeof window === "undefined") return "";
    return `${window.location.origin}/i/${course.inviteToken}`;
  }, [course]);

  useEffect(() => {
    if (!user || !courseId) return;
    Promise.all([getCourse(courseId), getMembership(courseId, user.uid)])
      .then(([courseResult, memberResult]) => {
        setCourse(courseResult);
        setMember(memberResult);
      })
      .finally(() => setLoading(false));
  }, [courseId, user]);

  const handleJoin = async () => {
    if (!user || !course) return;
    setBusy(true);
    await joinCourse(course.id, user.uid, { viaInvite: false });
    setMember(await getMembership(course.id, user.uid));
    setBusy(false);
  };

  const handleCopyInvite = async () => {
    if (!inviteUrl) return;
    await navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleUnsubscribe = async () => {
    if (!user || !course) return;
    setBusy(true);
    await unsubscribeFromCourse(course.id, user.uid);
    router.push("/my-courses");
  };

  const handleDelete = async () => {
    if (!user || !course || deleteText !== getCourseDisplayName(course)) return;
    setBusy(true);
    await softDeleteCourse(course.id, user.uid);
    router.push("/");
  };

  if (loading) {
    return (
      <AppShell>
        <div className="p-6 text-center font-bold text-brutal-grey">טוען קורס...</div>
      </AppShell>
    );
  }

  if (!course) {
    return (
      <AppShell>
        <div className="p-4">
          <div className="brutal-card p-5">
            <h1 className="font-display text-2xl">הקורס לא נמצא</h1>
            <Link href="/" className="brutal-btn-red mt-4 inline-block text-sm">
              חזרה לגלריה
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  const average = getAverageGrade(course);

  return (
    <AppShell>
      <div className="space-y-5 px-4 py-5">
        <header className="space-y-3">
          <Link href="/" className="text-sm font-bold text-brutal-grey">
            ← גלריה
          </Link>
          <div>
            <h1 className="font-display text-4xl leading-tight">
              {getCourseDisplayName(course)}
            </h1>
            <div className="mt-3 flex flex-wrap gap-2 text-xs font-black">
              <span className="border-2 border-brutal-black bg-white px-2 py-1">
                {course.university}
              </span>
              <span className="border-2 border-brutal-black bg-white px-2 py-1">
                {course.major}
              </span>
              <span className="border-2 border-brutal-black bg-white px-2 py-1">
                שנה {course.studyYear}
              </span>
            </div>
          </div>
        </header>

        <div className="grid grid-cols-2 gap-3">
          <Stat label="שאלות" value={course.questionCount} />
          <Stat label="ענו" value={course.answerCount} />
          <Stat label="סטודנטים" value={course.subscriberCount} />
          <Stat label="ממוצע" value={average === null ? "-" : `${average}%`} />
        </div>

        {!member && (
          <button onClick={handleJoin} disabled={busy} className="brutal-btn-black w-full">
            הצטרפות לקורס
          </button>
        )}

        <section className="space-y-3">
          <h2 className="font-display text-2xl">מצבי משחק</h2>
          <Link href={`/courses/${course.id}/quiz/classic`} className="brutal-card block p-4">
            <div className="font-display text-2xl">קלאסי</div>
            <p className="text-sm text-brutal-grey">שאלה אחת, תשובה ופידבק מידי.</p>
          </Link>
          <Link href={`/courses/${course.id}/quiz/simulation`} className="brutal-card block p-4">
            <div className="font-display text-2xl">סימולציה</div>
            <p className="text-sm text-brutal-grey">
              {course.simulationQuestionCount} שאלות, סיכום בסוף.
            </p>
          </Link>
        </section>

        <section className="grid grid-cols-2 gap-3">
          {canCreateQuestions && (
            <Link href={`/courses/${course.id}/add`} className="brutal-btn-red text-center text-sm">
              הוסף שאלות
            </Link>
          )}
          {isCreator && (
            <Link href={`/courses/${course.id}/manage`} className="brutal-btn text-center text-sm">
              ניהול קורס
            </Link>
          )}
        </section>

        {isCreator && (
          <div className="brutal-card space-y-3 p-4">
            <h2 className="font-display text-xl">קישור הזמנה</h2>
            <p className="break-all border-2 border-brutal-black bg-white p-2 text-left text-xs" dir="ltr">
              {inviteUrl}
            </p>
            <button onClick={handleCopyInvite} className="brutal-btn-black w-full text-sm">
              {copied ? "הקישור הועתק" : "העתק קישור"}
            </button>
          </div>
        )}

        <div className="brutal-card space-y-3 p-4">
          {isCreator ? (
            <>
              <h2 className="font-display text-xl text-brutal-red">מחיקת קורס</h2>
              <p className="text-sm text-brutal-grey">
                זו מחיקה רכה. כדי לאשר, הקלד בדיוק: {getCourseDisplayName(course)}
              </p>
              <input
                value={deleteText}
                onChange={(event) => setDeleteText(event.target.value)}
                className="w-full border-3 border-brutal-black bg-white p-3 font-bold outline-none focus:border-brutal-red"
              />
              <button
                onClick={handleDelete}
                disabled={busy || deleteText !== getCourseDisplayName(course)}
                className="brutal-btn-red w-full disabled:opacity-40"
              >
                הסתר קורס ושאלות
              </button>
            </>
          ) : (
            <button onClick={handleUnsubscribe} disabled={busy || !member} className="brutal-btn w-full">
              ביטול הרשמה לקורס
            </button>
          )}
        </div>
      </div>
    </AppShell>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="brutal-card bg-white p-3 text-center">
      <div className="font-display text-3xl tabular-nums">{value}</div>
      <div className="text-xs font-bold text-brutal-grey">{label}</div>
    </div>
  );
}
