"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import AppShell from "@/components/AppShell";
import { useAuth } from "@/lib/auth-context";
import { getCourseDisplayName } from "@/lib/course-utils";
import {
  getCourse,
  hideQuestion,
  listCourseQuestions,
  regenerateInviteToken,
  updateCourseSettings,
} from "@/lib/courses";
import type { Course, Question } from "@/lib/types";

export default function ManageCoursePage() {
  const params = useParams<{ courseId: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [course, setCourse] = useState<Course | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [simulationCount, setSimulationCount] = useState("10");
  const [inviteCopied, setInviteCopied] = useState(false);
  const [saving, setSaving] = useState(false);

  const courseId = params.courseId;

  useEffect(() => {
    if (!user || !courseId) return;
    Promise.all([getCourse(courseId), listCourseQuestions(courseId, { includeHidden: true })]).then(
      ([courseResult, questionResult]) => {
        if (!courseResult || courseResult.createdBy !== user.uid) {
          router.push(`/courses/${courseId}`);
          return;
        }
        setCourse(courseResult);
        setSimulationCount(String(courseResult.simulationQuestionCount));
        setQuestions(questionResult);
      }
    );
  }, [courseId, router, user]);

  const refreshQuestions = async () => {
    setQuestions(await listCourseQuestions(courseId, { includeHidden: true }));
  };

  const handleHide = async (questionId: string) => {
    if (!user) return;
    await hideQuestion(courseId, questionId, user.uid);
    await refreshQuestions();
  };

  const handleRegenerate = async () => {
    if (!course) return;
    const token = await regenerateInviteToken(course.id);
    setCourse({ ...course, inviteToken: token });
  };

  const handleCopyInvite = async () => {
    if (!course) return;
    await navigator.clipboard.writeText(`${window.location.origin}/i/${course.inviteToken}`);
    setInviteCopied(true);
    window.setTimeout(() => setInviteCopied(false), 1800);
  };

  const handleSaveSettings = async () => {
    if (!course) return;
    setSaving(true);
    await updateCourseSettings(course.id, {
      simulationQuestionCount: Number(simulationCount) || 10,
    });
    setCourse({ ...course, simulationQuestionCount: Number(simulationCount) || 10 });
    setSaving(false);
  };

  if (!course) {
    return (
      <AppShell>
        <div className="p-6 text-center font-bold text-brutal-grey">טוען ניהול...</div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-5 px-4 py-5">
        <header>
          <Link href={`/courses/${course.id}`} className="text-sm font-bold text-brutal-grey">
            ← חזרה לקורס
          </Link>
          <h1 className="mt-3 font-display text-4xl">ניהול קורס</h1>
          <p className="mt-1 text-sm font-bold text-brutal-grey">
            {getCourseDisplayName(course)}
          </p>
        </header>

        <section className="brutal-card space-y-3 p-4">
          <h2 className="font-display text-xl">הגדרות סימולציה</h2>
          <input
            type="number"
            min={1}
            max={100}
            value={simulationCount}
            onChange={(event) => setSimulationCount(event.target.value)}
            className="w-full border-3 border-brutal-black bg-white p-3 font-bold outline-none focus:border-brutal-red"
          />
          <button onClick={handleSaveSettings} disabled={saving} className="brutal-btn-red w-full">
            {saving ? "שומר..." : "שמור"}
          </button>
        </section>

        <section className="brutal-card space-y-3 p-4">
          <h2 className="font-display text-xl">קישור הזמנה</h2>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={handleCopyInvite} className="brutal-btn-black text-sm">
              {inviteCopied ? "הועתק" : "העתק"}
            </button>
            <button onClick={handleRegenerate} className="brutal-btn text-sm">
              צור מחדש
            </button>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-2xl">שאלות</h2>
          {questions.length === 0 ? (
            <div className="brutal-card p-4 text-sm font-bold text-brutal-grey">
              אין עדיין שאלות בקורס.
            </div>
          ) : (
            questions.map((question) => (
              <article
                key={question.id}
                className={`brutal-card space-y-3 p-4 ${
                  question.hiddenAt ? "opacity-50" : ""
                }`}
              >
                <p className="font-bold leading-relaxed">{question.question}</p>
                <div className="flex gap-2 text-xs font-black">
                  <span className="border-2 border-brutal-black bg-white px-2 py-1">
                    ♥ {question.heartCount}
                  </span>
                  <span className="border-2 border-brutal-black bg-white px-2 py-1">
                    ⚐ {question.flagCount}
                  </span>
                  {question.hiddenAt && (
                    <span className="border-2 border-brutal-red bg-red-50 px-2 py-1 text-brutal-red">
                      מוסתרת
                    </span>
                  )}
                </div>
                {!question.hiddenAt && (
                  <button
                    onClick={() => handleHide(question.id)}
                    className="brutal-btn-red w-full text-sm"
                  >
                    הסתר שאלה
                  </button>
                )}
              </article>
            ))
          )}
        </section>
      </div>
    </AppShell>
  );
}
