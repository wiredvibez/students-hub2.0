"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import CourseCard from "@/components/CourseCard";
import { useAuth } from "@/lib/auth-context";
import { listUserCourses } from "@/lib/courses";
import type { Course } from "@/lib/types";

export default function MyCoursesPage() {
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    listUserCourses(user.uid)
      .then(setCourses)
      .catch(() => setCourses([]))
      .finally(() => setLoading(false));
  }, [user]);

  return (
    <AppShell>
      <div className="space-y-5 px-4 py-5">
        <header className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-black text-brutal-red">שלך</p>
            <h1 className="font-display text-4xl">הקורסים שלי</h1>
          </div>
          <Link href="/courses/new" className="brutal-btn px-3 py-2 text-sm">
            + קורס
          </Link>
        </header>

        {loading ? (
          <div className="brutal-card p-6 text-center font-bold text-brutal-grey">
            טוען קורסים...
          </div>
        ) : courses.length === 0 ? (
          <div className="brutal-card space-y-3 p-5">
            <h2 className="font-display text-2xl">עוד אין קורסים</h2>
            <p className="text-sm text-brutal-grey">
              קורסים שיצרת, הצטרפת אליהם, ענית בהם או הוספת אליהם שאלות יופיעו כאן.
            </p>
            <Link href="/" className="brutal-btn-red inline-block text-sm">
              לך לגלריה
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {courses.map((course, index) => (
              <CourseCard key={course.id} course={course} index={index} />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
