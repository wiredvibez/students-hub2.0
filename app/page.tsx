"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import AppShell from "@/components/AppShell";
import CourseCard from "@/components/CourseCard";
import { getCourseDisplayName } from "@/lib/course-utils";
import { searchCourses } from "@/lib/courses";
import type { CourseSearchHit } from "@/lib/types";

function GalleryPage() {
  const [search, setSearch] = useState("");
  const [hits, setHits] = useState<CourseSearchHit[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setLoading(true);
      searchCourses(search)
        .then(setHits)
        .catch(() => setHits([]))
        .finally(() => setLoading(false));
    }, search ? 250 : 0);
    return () => window.clearTimeout(timer);
  }, [search]);

  return (
    <AppShell>
      <div className="space-y-5 px-4 py-5">
        <header className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-black text-brutal-red">מאגר שאלות קורסים</p>
              <h1 className="font-display text-4xl leading-tight">גלריית קורסים</h1>
            </div>
            <Link href="/courses/new" className="brutal-btn-red px-3 py-2 text-sm">
              + קורס
            </Link>
          </div>

          <div className="brutal-card bg-white p-3">
            <label className="mb-2 block text-xs font-black text-brutal-grey">
              חיפוש לפי קורס, אוניברסיטה, חוג, שאלה או תשובה
            </label>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="לדוגמה: מבוא לפסיכולוגיה"
              className="w-full border-3 border-brutal-black bg-brutal-white p-4 text-lg font-bold outline-none focus:border-brutal-red"
            />
          </div>
        </header>

        {loading ? (
          <div className="brutal-card p-6 text-center font-bold text-brutal-grey">
            טוען קורסים...
          </div>
        ) : hits.length === 0 ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="brutal-card p-5">
            <h2 className="font-display text-2xl">אין עדיין תוצאות</h2>
            <p className="mt-2 text-sm text-brutal-grey">
              אפשר ליצור את הקורס הראשון ולהזמין סטודנטים להוסיף שאלות.
            </p>
          </motion.div>
        ) : (
          <div className="space-y-4">
            {hits.map((hit, index) => (
              <div key={hit.course.id} className="space-y-2">
                <CourseCard course={hit.course} index={index} />
                {hit.matchedQuestion && (
                  <Link
                    href={`/courses/${hit.course.id}/quiz/classic?question=${hit.matchedQuestion.id}`}
                    className="block border-2 border-dashed border-brutal-black bg-white p-3 text-sm"
                  >
                    <span className="mb-1 block text-xs font-black text-brutal-red">
                      נמצאה שאלה בתוך {getCourseDisplayName(hit.course)}
                    </span>
                    <span className="font-bold">{hit.matchedQuestion.question}</span>
                  </Link>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}

export default function Page() {
  return <GalleryPage />;
}
