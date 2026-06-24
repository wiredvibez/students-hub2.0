"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import AppShell from "@/components/AppShell";
import { useAuth } from "@/lib/auth-context";
import { getSuccessRate } from "@/lib/course-utils";
import {
  getCourse,
  getGeminiPrompt,
  getQuestion,
  getQuizQuestions,
  getUserReaction,
  saveCourseAnswer,
  setQuestionReaction,
} from "@/lib/courses";
import type { Course, Question, QuestionReactionType, UserAnswerLocal } from "@/lib/types";

const LETTERS = ["א", "ב", "ג", "ד", "ה", "ו", "ז", "ח"];

export default function CourseQuizPage() {
  const params = useParams<{ courseId: string; mode: "classic" | "simulation" }>();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const [course, setCourse] = useState<Course | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<(UserAnswerLocal | null)[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [startedAt, setStartedAt] = useState(new Date());
  const [showFeedback, setShowFeedback] = useState(false);
  const [review, setReview] = useState(false);
  const [loading, setLoading] = useState(true);

  const courseId = params.courseId;
  const mode = params.mode === "simulation" ? "simulation" : "classic";
  const requestedQuestionId = searchParams.get("question");

  const loadQuestions = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const courseResult = await getCourse(courseId);
    if (!courseResult) {
      setCourse(null);
      setLoading(false);
      return;
    }

    const count = mode === "classic" ? 1 : courseResult.simulationQuestionCount;
    const batch = await getQuizQuestions(courseId, user.uid, count);
    if (requestedQuestionId) {
      const requested = await getQuestion(courseId, requestedQuestionId);
      if (requested && !batch.some((question) => question.id === requested.id)) {
        batch.unshift(requested);
      }
    }

    setCourse(courseResult);
    setQuestions(batch.slice(0, count));
    setAnswers(new Array(Math.min(batch.length, count)).fill(null));
    setCurrentIndex(0);
    setSelected(null);
    setShowFeedback(false);
    setReview(false);
    setStartedAt(new Date());
    setLoading(false);
  }, [courseId, mode, requestedQuestionId, user]);

  useEffect(() => {
    loadQuestions();
  }, [loadQuestions]);

  const currentQuestion = questions[currentIndex];

  const handleSubmit = async () => {
    if (!user || !currentQuestion || selected === null || showFeedback) return;
    const answer: UserAnswerLocal = {
      courseId,
      questionId: currentQuestion.id,
      userAnswer: selected,
      isCorrect: selected === currentQuestion.correctAnswerIndex,
      startTime: startedAt,
      submitTime: new Date(),
      mode,
    };

    setAnswers((prev) => prev.map((item, index) => (index === currentIndex ? answer : item)));
    setShowFeedback(true);
    saveCourseAnswer(user.uid, answer).catch(console.error);
  };

  const goNext = () => {
    if (mode === "classic") {
      loadQuestions();
      return;
    }
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((index) => index + 1);
      setSelected(null);
      setShowFeedback(false);
      setStartedAt(new Date());
    } else {
      setReview(true);
    }
  };

  if (loading) {
    return (
      <AppShell>
        <div className="p-6 text-center font-bold text-brutal-grey">טוען שאלות...</div>
      </AppShell>
    );
  }

  if (!course || questions.length === 0) {
    return (
      <AppShell>
        <div className="space-y-4 p-4">
          <div className="brutal-card p-5">
            <h1 className="font-display text-2xl">אין עדיין שאלות זמינות</h1>
            <p className="mt-2 text-sm text-brutal-grey">
              אפשר לחזור לקורס ולהוסיף שאלות אם יש לך הרשאה.
            </p>
          </div>
          <Link href={`/courses/${courseId}`} className="brutal-btn-red block text-center">
            חזרה לקורס
          </Link>
        </div>
      </AppShell>
    );
  }

  if (review) {
    const correct = answers.filter((answer) => answer?.isCorrect).length;
    return (
      <AppShell>
        <div className="space-y-4 px-4 py-5">
          <header className="brutal-card bg-brutal-black p-4 text-white">
            <h1 className="font-display text-3xl">סיכום סימולציה</h1>
            <p className="font-black">
              {correct} / {answers.filter(Boolean).length} נכונות
            </p>
          </header>
          {questions.map((question, index) => (
            <ReviewItem
              key={question.id}
              course={course}
              question={question}
              answer={answers[index]}
              uid={user?.uid || ""}
            />
          ))}
          <div className="grid grid-cols-2 gap-2">
            <Link href={`/courses/${course.id}`} className="brutal-btn text-center">
              לקורס
            </Link>
            <button onClick={loadQuestions} className="brutal-btn-red">
              עוד סבב
            </button>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="flex min-h-dvh flex-col">
        <div className="h-[6px] bg-brutal-lightGrey">
          <div
            className="h-full bg-brutal-red transition-all"
            style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
          />
        </div>
        <div className="flex items-center justify-between border-b-3 border-brutal-black bg-white px-3 py-2">
          <Link href={`/courses/${course.id}`} className="text-xs font-bold text-brutal-grey">
            ← יציאה
          </Link>
          <span className="font-black text-sm">
            {mode === "classic" ? "קלאסי" : "סימולציה"} {currentIndex + 1}/{questions.length}
          </span>
        </div>

        <div className="flex-1 space-y-3 px-3 py-4">
          <QuestionCard
            course={course}
            question={currentQuestion}
            selected={selected}
            showFeedback={showFeedback}
            onSelect={setSelected}
            uid={user?.uid || ""}
          />
        </div>

        <div className="sticky bottom-20 border-t-3 border-brutal-black bg-white p-3">
          {!showFeedback ? (
            <button
              onClick={handleSubmit}
              disabled={selected === null}
              className="brutal-btn-red w-full disabled:opacity-40"
            >
              בדוק תשובה
            </button>
          ) : (
            <button onClick={goNext} className="brutal-btn-black w-full">
              {mode === "simulation" && currentIndex === questions.length - 1
                ? "סיום וסיכום"
                : "השאלה הבאה"}
            </button>
          )}
        </div>
      </div>
    </AppShell>
  );
}

function QuestionCard({
  course,
  question,
  selected,
  showFeedback,
  onSelect,
  uid,
}: {
  course: Course;
  question: Question;
  selected: number | null;
  showFeedback: boolean;
  onSelect: (index: number) => void;
  uid: string;
}) {
  const successRate = getSuccessRate(question);

  return (
    <article className="space-y-3">
      <div className="flex flex-wrap gap-2 text-xs font-black">
        {successRate !== null && successRate < 50 && (
          <span className="border-2 border-brutal-red bg-red-50 px-2 py-1 text-brutal-red">
            קשה
          </span>
        )}
        {successRate !== null && successRate >= 90 && (
          <span className="border-2 border-green-700 bg-green-50 px-2 py-1 text-green-800">
            רוב המשתמשים ענו נכון
          </span>
        )}
      </div>

      <div className="brutal-card p-4">
        <p className="text-lg font-black leading-relaxed">{question.question}</p>
      </div>

      <div className="space-y-2">
        {question.options.map((option, index) => {
          const isSelected = selected === index;
          const isCorrect = question.correctAnswerIndex === index;
          const revealCorrect = showFeedback && isCorrect;
          const revealWrong = showFeedback && isSelected && !isCorrect;

          return (
            <button
              key={index}
              onClick={() => !showFeedback && onSelect(index)}
              className={`flex w-full items-center gap-2 border-3 p-3 text-right font-bold transition-all ${
                revealCorrect
                  ? "border-green-700 bg-green-50 text-green-900"
                  : revealWrong
                  ? "border-brutal-red bg-red-50 text-brutal-red"
                  : isSelected
                  ? "border-brutal-red bg-white shadow-brutal-red"
                  : "border-brutal-black bg-white shadow-brutal-sm"
              }`}
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center border-2 border-current font-black">
                {LETTERS[index] || index + 1}
              </span>
              <span className="flex-1">{option}</span>
            </button>
          );
        })}
      </div>

      {showFeedback && (
        <div className="brutal-card space-y-3 p-4">
          <p className="font-display text-xl">
            {selected === question.correctAnswerIndex ? "נכון" : "לא נכון"}
          </p>
          <TeachMeButton course={course} question={question} />
          <ReactionButtons courseId={course.id} questionId={question.id} uid={uid} />
        </div>
      )}
    </article>
  );
}

function ReviewItem({
  course,
  question,
  answer,
  uid,
}: {
  course: Course;
  question: Question;
  answer: UserAnswerLocal | null;
  uid: string;
}) {
  const correct = answer?.isCorrect;

  return (
    <article className={`brutal-card overflow-hidden ${correct ? "border-green-700" : "border-brutal-red"}`}>
      <div className={`px-4 py-2 font-black text-white ${correct ? "bg-green-700" : "bg-brutal-red"}`}>
        {correct ? "נכון" : "שגוי"}
      </div>
      <div className="space-y-3 p-4">
        <p className="font-bold">{question.question}</p>
        <p className="text-sm font-bold text-green-800">
          תשובה נכונה: {question.options[question.correctAnswerIndex]}
        </p>
        <TeachMeButton course={course} question={question} />
        <ReactionButtons courseId={course.id} questionId={question.id} uid={uid} />
      </div>
    </article>
  );
}

function TeachMeButton({ course, question }: { course: Course; question: Question }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(getGeminiPrompt(course, question));
    setCopied(true);
  };

  return (
    <button onClick={handleCopy} className="brutal-btn w-full text-sm">
      {copied ? "הועתק פרומפט, לך להדביק בג׳מיני" : "✦ שאל את Gemini"}
    </button>
  );
}

function ReactionButtons({
  courseId,
  questionId,
  uid,
}: {
  courseId: string;
  questionId: string;
  uid: string;
}) {
  const [reaction, setReaction] = useState<QuestionReactionType | null>(null);

  useEffect(() => {
    if (!uid) return;
    getUserReaction(courseId, questionId, uid).then(setReaction);
  }, [courseId, questionId, uid]);

  const react = async (type: QuestionReactionType) => {
    if (!uid) return;
    await setQuestionReaction(courseId, questionId, uid, type);
    setReaction((current) => (current === type ? null : type));
  };

  return (
    <div className="grid grid-cols-2 gap-2">
      <button
        onClick={() => react("heart")}
        className={`border-3 border-brutal-black p-3 text-xl font-black ${
          reaction === "heart" ? "bg-brutal-red text-white" : "bg-white"
        }`}
        aria-label="סמן שאלה טובה"
      >
        ♥
      </button>
      <button
        onClick={() => react("flag")}
        className={`relative border-3 border-brutal-black p-3 text-xl font-black ${
          reaction === "flag" ? "bg-brutal-red text-white" : "bg-white"
        }`}
        aria-label="דווח על שאלה"
      >
        ⚐!
      </button>
    </div>
  );
}
