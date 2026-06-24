"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import AppShell from "@/components/AppShell";
import { useAuth } from "@/lib/auth-context";
import { getAppAuth } from "@/lib/firebase";
import { addQuestionsToCourse, getCourse, getMembership } from "@/lib/courses";
import type { Course } from "@/lib/types";

const LETTERS = ["א", "ב", "ג", "ד", "ה", "ו", "ז", "ח"];

interface QuestionDraft {
  question: string;
  options: string[];
  correctAnswerIndex: number;
}

async function generateWithAI(prompt: string, course: Course): Promise<QuestionDraft[]> {
  const token = await getAppAuth().currentUser?.getIdToken();
  if (!token) throw new Error("יש להתחבר מחדש");

  const res = await fetch("/api/openai", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      prompt,
      courseContext: {
        name: course.name,
        major: course.major,
        university: course.university,
        studyYear: course.studyYear,
      },
    }),
  });
  if (!res.ok) throw new Error("שגיאה ביצירת השאלות");
  const data = await res.json();

  let content: string = data.choices[0].message.content;
  const match = content.match(/```json([\s\S]*?)```/);
  if (match) content = match[1];

  const parsed = JSON.parse(content.trim());
  const arr = Array.isArray(parsed) ? parsed : [parsed];
  return arr.filter(
    (q: QuestionDraft) =>
      q.question &&
      Array.isArray(q.options) &&
      q.options.length >= 2 &&
      typeof q.correctAnswerIndex === "number" &&
      q.correctAnswerIndex >= 0 &&
      q.correctAnswerIndex < q.options.length
  );
}

export default function AddCourseQuestionsPage() {
  const params = useParams<{ courseId: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [course, setCourse] = useState<Course | null>(null);
  const [freeText, setFreeText] = useState("");
  const [drafts, setDrafts] = useState<QuestionDraft[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const courseId = params.courseId;

  useEffect(() => {
    if (!user || !courseId) return;
    Promise.all([getCourse(courseId), getMembership(courseId, user.uid)]).then(
      ([courseResult, member]) => {
        if (!courseResult) {
          router.push("/");
          return;
        }
        if (courseResult.createdBy !== user.uid && !member?.canCreateQuestions) {
          router.push(`/courses/${courseId}`);
          return;
        }
        setCourse(courseResult);
      }
    );
  }, [courseId, router, user]);

  const handleGenerate = async () => {
    if (!course || !freeText.trim()) return;
    setLoading(true);
    setError("");
    setDrafts([]);
    try {
      const results = await generateWithAI(freeText, course);
      if (results.length === 0) {
        setError("לא זוהו שאלות בטקסט");
      } else {
        setDrafts(results);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "שגיאה ביצירת שאלות");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!user || !course || drafts.length === 0) return;
    setLoading(true);
    setError("");
    try {
      await addQuestionsToCourse(course.id, drafts, user.uid);
      router.push(`/courses/${course.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "שגיאה בשמירת השאלות");
      setLoading(false);
    }
  };

  const updateDraft = (index: number, updated: QuestionDraft) => {
    setDrafts((prev) => prev.map((draft, i) => (i === index ? updated : draft)));
  };

  if (!course) {
    return (
      <AppShell>
        <div className="p-6 text-center font-bold text-brutal-grey">טוען...</div>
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
          <h1 className="mt-3 font-display text-4xl">הוספת שאלות</h1>
          <p className="text-sm font-bold text-brutal-grey">
            אפשר להדביק שאלות בעברית או באנגלית.
          </p>
        </header>

        {drafts.length === 0 ? (
          <section className="space-y-3">
            <textarea
              value={freeText}
              onChange={(event) => setFreeText(event.target.value)}
              placeholder="הדביקו כאן שאלות, תשובות, או חומר שממנו ליצור שאלות..."
              rows={12}
              className="w-full border-3 border-brutal-black bg-white p-4 font-bold outline-none focus:border-brutal-red"
            />
            {error && <ErrorBox error={error} />}
            <button
              onClick={handleGenerate}
              disabled={loading || !freeText.trim()}
              className="brutal-btn-red w-full disabled:opacity-50"
            >
              {loading ? "מסדר שאלות..." : "סדר עם AI"}
            </button>
          </section>
        ) : (
          <section className="space-y-4">
            {drafts.map((draft, index) => (
              <DraftEditor
                key={index}
                draft={draft}
                index={index}
                onUpdate={(updated) => updateDraft(index, updated)}
                onRemove={() => setDrafts((prev) => prev.filter((_, i) => i !== index))}
              />
            ))}
            {error && <ErrorBox error={error} />}
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => setDrafts([])} className="brutal-btn">
                חזרה
              </button>
              <button onClick={handleSave} disabled={loading} className="brutal-btn-red">
                שמור {drafts.length} שאלות
              </button>
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
}

function DraftEditor({
  draft,
  index,
  onUpdate,
  onRemove,
}: {
  draft: QuestionDraft;
  index: number;
  onUpdate: (draft: QuestionDraft) => void;
  onRemove: () => void;
}) {
  return (
    <article className="brutal-card overflow-hidden">
      <div className="flex items-center justify-between bg-brutal-black px-4 py-2 text-white">
        <span className="font-bold">שאלה {index + 1}</span>
        <button onClick={onRemove} className="font-black text-brutal-red">
          הסר
        </button>
      </div>
      <div className="space-y-3 p-4">
        <textarea
          value={draft.question}
          onChange={(event) => onUpdate({ ...draft, question: event.target.value })}
          rows={3}
          className="w-full border-2 border-brutal-black p-3 font-bold outline-none focus:border-brutal-red"
        />
        {draft.options.map((option, optionIndex) => (
          <div key={optionIndex} className="flex items-center gap-2">
            <button
              onClick={() => onUpdate({ ...draft, correctAnswerIndex: optionIndex })}
              className={`h-9 w-9 shrink-0 border-2 border-brutal-black font-black ${
                draft.correctAnswerIndex === optionIndex ? "bg-green-600 text-white" : "bg-white"
              }`}
            >
              {LETTERS[optionIndex] || optionIndex + 1}
            </button>
            <input
              value={option}
              onChange={(event) => {
                const options = [...draft.options];
                options[optionIndex] = event.target.value;
                onUpdate({ ...draft, options });
              }}
              className="min-w-0 flex-1 border-2 border-brutal-black p-2 text-sm font-bold outline-none focus:border-brutal-red"
            />
          </div>
        ))}
      </div>
    </article>
  );
}

function ErrorBox({ error }: { error: string }) {
  return (
    <div className="border-2 border-brutal-red bg-red-50 p-3 text-sm font-bold text-brutal-red">
      {error}
    </div>
  );
}
