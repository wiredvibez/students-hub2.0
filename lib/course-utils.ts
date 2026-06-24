import type { Course, Question } from "./types";

const TOKEN_SPLIT_RE = /[\s\-_,.;:!?()[\]{}"'״׳\/\\]+/u;

export function getCourseDisplayName(course: Pick<Course, "name" | "major" | "university">) {
  return `${course.name} - ${course.major} ${course.university}`;
}

export function normalizeForSearch(value: string) {
  return value
    .trim()
    .toLocaleLowerCase("he-IL")
    .replace(/\s+/g, " ");
}

export function buildSearchTokens(values: string[]) {
  const tokens = new Set<string>();

  for (const rawValue of values) {
    const value = normalizeForSearch(rawValue);
    if (!value) continue;

    tokens.add(value);

    for (const part of value.split(TOKEN_SPLIT_RE)) {
      if (!part || part.length < 2) continue;
      tokens.add(part);

      const maxPrefix = Math.min(part.length, 18);
      for (let i = 2; i <= maxPrefix; i++) {
        tokens.add(part.slice(0, i));
      }
    }
  }

  return [...tokens].slice(0, 250);
}

export function buildCourseSearchTokens(input: {
  name: string;
  major: string;
  university: string;
  studyYear: number;
}) {
  return buildSearchTokens([
    input.name,
    input.major,
    input.university,
    String(input.studyYear),
    `${input.name} ${input.major} ${input.university}`,
  ]);
}

export function buildQuestionSearchTokens(question: Pick<Question, "question" | "options">) {
  return buildSearchTokens([question.question, ...question.options]);
}

export function getSuccessRate(question: Pick<Question, "timesAnswered" | "correctCount">) {
  if (question.timesAnswered <= 0) return null;
  return Math.round((question.correctCount / question.timesAnswered) * 100);
}

export function getAverageGrade(course: Pick<Course, "answerCount" | "totalCorrect">) {
  if (course.answerCount <= 0) return null;
  return Math.round((course.totalCorrect / course.answerCount) * 100);
}

export function createInviteToken() {
  const array = new Uint8Array(12);
  crypto.getRandomValues(array);
  return Array.from(array, (byte) => byte.toString(36).padStart(2, "0")).join("");
}
