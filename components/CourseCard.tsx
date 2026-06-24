"use client";

import Link from "next/link";
import { getAverageGrade, getCourseDisplayName } from "@/lib/course-utils";
import type { Course } from "@/lib/types";

const COLORS = [
  "bg-[#FFDD00]",
  "bg-[#8BE9FD]",
  "bg-[#FFB3C7]",
  "bg-[#B8F7B0]",
  "bg-[#D6C2FF]",
];

export default function CourseCard({
  course,
  index = 0,
  subtitle,
}: {
  course: Course;
  index?: number;
  subtitle?: string;
}) {
  const average = getAverageGrade(course);

  return (
    <Link
      href={`/courses/${course.id}`}
      className={`block brutal-card p-4 transition-transform active:translate-x-1 active:translate-y-1 ${
        COLORS[index % COLORS.length]
      }`}
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <h2 className="font-display text-xl leading-tight">
          {getCourseDisplayName(course)}
        </h2>
        <span className="shrink-0 border-2 border-brutal-black bg-white px-2 py-1 text-xs font-black">
          שנה {course.studyYear}
        </span>
      </div>

      {subtitle && <p className="mb-3 text-sm font-bold text-brutal-grey">{subtitle}</p>}

      <div className="grid grid-cols-3 gap-2 text-center text-xs">
        <div className="border-2 border-brutal-black bg-white p-2">
          <div className="font-black tabular-nums">{course.questionCount}</div>
          <div>שאלות</div>
        </div>
        <div className="border-2 border-brutal-black bg-white p-2">
          <div className="font-black tabular-nums">{course.subscriberCount}</div>
          <div>סטודנטים</div>
        </div>
        <div className="border-2 border-brutal-black bg-white p-2">
          <div className="font-black tabular-nums">{average ?? "-"}</div>
          <div>ממוצע</div>
        </div>
      </div>
    </Link>
  );
}
