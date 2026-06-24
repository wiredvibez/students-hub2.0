"use client";

import { FormEvent, useState } from "react";
import type { ReactElement } from "react";
import { useRouter } from "next/navigation";
import AppShell from "@/components/AppShell";
import { useAuth } from "@/lib/auth-context";
import { createCourse } from "@/lib/courses";

const CURRENT_YEAR = new Date().getFullYear();

export default function NewCoursePage() {
  const router = useRouter();
  const { user } = useAuth();
  const [name, setName] = useState("");
  const [major, setMajor] = useState("");
  const [university, setUniversity] = useState("");
  const [studyYear, setStudyYear] = useState(CURRENT_YEAR);
  const [simulationQuestionCount, setSimulationQuestionCount] = useState("10");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!user || saving) return;
    setSaving(true);
    setError("");

    try {
      const result = await createCourse(
        {
          name,
          major,
          university,
          studyYear,
          simulationQuestionCount: Number(simulationQuestionCount) || 10,
        },
        user.uid
      );
      router.push(`/courses/${result.courseId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "לא הצלחנו ליצור קורס");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-5 px-4 py-5">
        <header>
          <button onClick={() => router.back()} className="mb-4 text-sm font-bold text-brutal-grey">
            ← חזור
          </button>
          <h1 className="font-display text-4xl">יצירת קורס</h1>
          <p className="mt-2 text-sm text-brutal-grey">
            הקורס יופיע בגלריה ויקבל קישור הזמנה ליוצרי שאלות.
          </p>
        </header>

        <form onSubmit={handleSubmit} className="brutal-card space-y-4 p-4">
          <Field label="שם הקורס">
            <input value={name} onChange={(event) => setName(event.target.value)} required />
          </Field>
          <Field label="חוג / תחום לימוד">
            <input value={major} onChange={(event) => setMajor(event.target.value)} required />
          </Field>
          <Field label="אוניברסיטה">
            <input
              value={university}
              onChange={(event) => setUniversity(event.target.value)}
              required
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="שנת לימוד">
              <input
                type="number"
                value={studyYear}
                onChange={(event) => setStudyYear(Number(event.target.value))}
                required
              />
            </Field>
            <Field label="שאלות בסימולציה">
              <input
                type="number"
                min={1}
                max={100}
                value={simulationQuestionCount}
                onChange={(event) => setSimulationQuestionCount(event.target.value)}
              />
            </Field>
          </div>

          {error && (
            <div className="border-2 border-brutal-red bg-red-50 p-3 text-sm font-bold text-brutal-red">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="brutal-btn-red w-full text-lg disabled:opacity-50"
          >
            {saving ? "יוצר..." : "צור קורס"}
          </button>
        </form>
      </div>
    </AppShell>
  );
}

function Field({ label, children }: { label: string; children: ReactElement }) {
  return (
    <label className="block space-y-1 text-sm font-black">
      <span>{label}</span>
      <span className="block [&_input]:w-full [&_input]:border-3 [&_input]:border-brutal-black [&_input]:bg-white [&_input]:p-3 [&_input]:font-bold [&_input]:outline-none [&_input:focus]:border-brutal-red">
        {children}
      </span>
    </label>
  );
}
