import {
  addDoc,
  collection,
  collectionGroup,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { getAppDb } from "./firebase";
import {
  buildCourseSearchTokens,
  buildQuestionSearchTokens,
  createInviteToken,
  normalizeForSearch,
} from "./course-utils";
import type {
  Course,
  CourseMember,
  CourseRole,
  CourseSearchHit,
  Question,
  QuestionReactionType,
  QuizMode,
  UserAnswerLocal,
} from "./types";

export interface CourseDraft {
  name: string;
  major: string;
  university: string;
  studyYear: number;
  simulationQuestionCount?: number;
}

export interface QuestionDraft {
  question: string;
  options: string[];
  correctAnswerIndex: number;
}

function toCourse(id: string, data: Record<string, unknown>): Course {
  return {
    id,
    name: String(data.name || ""),
    major: String(data.major || ""),
    university: String(data.university || ""),
    studyYear: Number(data.studyYear || new Date().getFullYear()),
    simulationQuestionCount: Number(data.simulationQuestionCount || 10),
    createdAt: data.createdAt as Timestamp,
    createdBy: String(data.createdBy || ""),
    inviteToken: String(data.inviteToken || ""),
    searchTokens: (data.searchTokens as string[]) || [],
    questionCount: Number(data.questionCount || 0),
    answerCount: Number(data.answerCount || 0),
    subscriberCount: Number(data.subscriberCount || 0),
    totalCorrect: Number(data.totalCorrect || 0),
    deletedAt: (data.deletedAt as Timestamp | null | undefined) || null,
    deletedBy: (data.deletedBy as string | null | undefined) || null,
  };
}

function toMember(data: Record<string, unknown>): CourseMember {
  return {
    uid: String(data.uid || ""),
    courseId: String(data.courseId || ""),
    role: (data.role as CourseRole) || "student",
    canCreateQuestions: Boolean(data.canCreateQuestions),
    joinedAt: data.joinedAt as Timestamp,
    joinedViaInvite: Boolean(data.joinedViaInvite),
    inviteTokenUsed: (data.inviteTokenUsed as string | null | undefined) || null,
    answeredCount: Number(data.answeredCount || 0),
    correctCount: Number(data.correctCount || 0),
    contributedCount: Number(data.contributedCount || 0),
    unsubscribedAt: (data.unsubscribedAt as Timestamp | null | undefined) || null,
  };
}

function toQuestion(id: string, courseId: string, data: Record<string, unknown>): Question {
  return {
    id,
    courseId,
    question: String(data.question || ""),
    options: (data.options as string[]) || [],
    correctAnswerIndex: Number(data.correctAnswerIndex || 0),
    createdAt: data.createdAt as Timestamp,
    createdBy: String(data.createdBy || ""),
    timesAnswered: Number(data.timesAnswered || 0),
    correctCount: Number(data.correctCount || 0),
    heartCount: Number(data.heartCount || 0),
    flagCount: Number(data.flagCount || 0),
    hiddenAt: (data.hiddenAt as Timestamp | null | undefined) || null,
    hiddenBy: (data.hiddenBy as string | null | undefined) || null,
    searchTokens: (data.searchTokens as string[]) || [],
  };
}

function getLocalDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export async function createCourse(input: CourseDraft, uid: string) {
  const db = getAppDb();
  const token = createInviteToken();
  const courseRef = doc(collection(db, "courses"));
  const memberRef = doc(db, "courses", courseRef.id, "members", uid);
  const simulationQuestionCount = Math.max(1, input.simulationQuestionCount || 10);

  const batch = writeBatch(db);
  batch.set(courseRef, {
    name: input.name.trim(),
    major: input.major.trim(),
    university: input.university.trim(),
    studyYear: input.studyYear,
    simulationQuestionCount,
    createdAt: serverTimestamp(),
    createdBy: uid,
    inviteToken: token,
    searchTokens: buildCourseSearchTokens({
      name: input.name,
      major: input.major,
      university: input.university,
      studyYear: input.studyYear,
    }),
    questionCount: 0,
    answerCount: 0,
    subscriberCount: 1,
    totalCorrect: 0,
    deletedAt: null,
    deletedBy: null,
  });
  batch.set(memberRef, {
    uid,
    courseId: courseRef.id,
    role: "creator",
    canCreateQuestions: true,
    joinedAt: serverTimestamp(),
    joinedViaInvite: false,
    answeredCount: 0,
    correctCount: 0,
    contributedCount: 0,
    unsubscribedAt: null,
  });
  await batch.commit();

  return { courseId: courseRef.id, inviteToken: token };
}

export async function listCourses(max = 40): Promise<Course[]> {
  const snapshot = await getDocs(
    query(
      collection(getAppDb(), "courses"),
      where("deletedAt", "==", null),
      orderBy("createdAt", "desc"),
      limit(max)
    )
  );
  return snapshot.docs.map((snap) => toCourse(snap.id, snap.data()));
}

export async function getCourse(courseId: string): Promise<Course | null> {
  const snap = await getDoc(doc(getAppDb(), "courses", courseId));
  if (!snap.exists()) return null;
  const course = toCourse(snap.id, snap.data());
  return course.deletedAt ? null : course;
}

export async function findCourseByInviteToken(token: string): Promise<Course | null> {
  const snapshot = await getDocs(
    query(collection(getAppDb(), "courses"), where("inviteToken", "==", token), limit(1))
  );
  const snap = snapshot.docs[0];
  if (!snap) return null;
  const course = toCourse(snap.id, snap.data());
  return course.deletedAt ? null : course;
}

export async function getMembership(
  courseId: string,
  uid: string
): Promise<CourseMember | null> {
  const snap = await getDoc(doc(getAppDb(), "courses", courseId, "members", uid));
  if (!snap.exists()) return null;
  const member = toMember(snap.data());
  return member.unsubscribedAt ? null : member;
}

export async function joinCourse(
  courseId: string,
  uid: string,
  options: { viaInvite: boolean; canCreateQuestions?: boolean; inviteToken?: string } = {
    viaInvite: false,
  }
) {
  const db = getAppDb();
  const courseRef = doc(db, "courses", courseId);
  const memberRef = doc(db, "courses", courseId, "members", uid);

  await runTransaction(db, async (tx) => {
    const [courseSnap, memberSnap] = await Promise.all([tx.get(courseRef), tx.get(memberRef)]);
    if (!courseSnap.exists() || courseSnap.data().deletedAt) {
      throw new Error("הקורס לא נמצא");
    }

    const existing = memberSnap.exists() ? toMember(memberSnap.data()) : null;
    const shouldCountSubscriber = !existing || Boolean(existing.unsubscribedAt);
    const canCreateQuestions = Boolean(options.canCreateQuestions || existing?.canCreateQuestions);

    tx.set(
      memberRef,
      {
        uid,
        courseId,
        role: existing?.role || (canCreateQuestions ? "contributor" : "student"),
        canCreateQuestions,
        joinedAt: existing?.joinedAt || serverTimestamp(),
        joinedViaInvite: Boolean(options.viaInvite || existing?.joinedViaInvite),
        inviteTokenUsed: options.inviteToken || existing?.inviteTokenUsed || null,
        answeredCount: existing?.answeredCount || 0,
        correctCount: existing?.correctCount || 0,
        contributedCount: existing?.contributedCount || 0,
        unsubscribedAt: null,
      },
      { merge: true }
    );

    if (shouldCountSubscriber) {
      tx.update(courseRef, { subscriberCount: increment(1) });
    }
  });
}

export async function joinCourseByInviteToken(token: string, uid: string) {
  const course = await findCourseByInviteToken(token);
  if (!course) throw new Error("קישור ההזמנה לא פעיל");
  await joinCourse(course.id, uid, {
    viaInvite: true,
    canCreateQuestions: true,
    inviteToken: token,
  });
  return course.id;
}

export async function listUserCourses(uid: string): Promise<Course[]> {
  const memberships = await getDocs(
    query(collectionGroup(getAppDb(), "members"), where("uid", "==", uid), limit(80))
  );
  const courseIds = new Set<string>();
  memberships.forEach((snap) => {
    const member = toMember(snap.data());
    if (!member.unsubscribedAt) courseIds.add(member.courseId);
  });

  const answerSnapshot = await getDocs(
    query(collection(getAppDb(), "users", uid, "answers"), limit(120))
  );
  answerSnapshot.forEach((snap) => {
    const courseId = snap.data().courseId;
    if (typeof courseId === "string") courseIds.add(courseId);
  });

  const courses = await Promise.all([...courseIds].map((courseId) => getCourse(courseId)));
  return courses.filter((course): course is Course => course !== null);
}

export async function searchCourses(search: string): Promise<CourseSearchHit[]> {
  const token = normalizeForSearch(search).split(/\s+/)[0];
  if (!token || token.length < 2) {
    return (await listCourses()).map((course) => ({ course }));
  }

  const db = getAppDb();
  const courseSnapshot = await getDocs(
    query(
      collection(db, "courses"),
      where("deletedAt", "==", null),
      where("searchTokens", "array-contains", token),
      limit(25)
    )
  );
  const hits = new Map<string, CourseSearchHit>();
  courseSnapshot.forEach((snap) => {
    const course = toCourse(snap.id, snap.data());
    hits.set(course.id, { course });
  });

  const questionSnapshot = await getDocs(
    query(
      collectionGroup(db, "questions"),
      where("hiddenAt", "==", null),
      where("searchTokens", "array-contains", token),
      limit(15)
    )
  );

  await Promise.all(
    questionSnapshot.docs.map(async (snap) => {
      const courseRef = snap.ref.parent.parent;
      if (!courseRef) return;
      const course = hits.get(courseRef.id)?.course || (await getCourse(courseRef.id));
      if (!course) return;
      hits.set(course.id, {
        course,
        matchedQuestion: toQuestion(snap.id, course.id, snap.data()),
      });
    })
  );

  return [...hits.values()];
}

export async function addQuestionsToCourse(
  courseId: string,
  questions: QuestionDraft[],
  uid: string
) {
  const db = getAppDb();
  const batch = writeBatch(db);

  for (const q of questions) {
    const questionRef = doc(collection(db, "courses", courseId, "questions"));
    batch.set(questionRef, {
      courseId,
      question: q.question.trim(),
      options: q.options.map((option) => option.trim()),
      correctAnswerIndex: q.correctAnswerIndex,
      createdAt: serverTimestamp(),
      createdBy: uid,
      timesAnswered: 0,
      correctCount: 0,
      heartCount: 0,
      flagCount: 0,
      hiddenAt: null,
      hiddenBy: null,
      searchTokens: buildQuestionSearchTokens(q),
    });
  }

  batch.update(doc(db, "courses", courseId), { questionCount: increment(questions.length) });
  batch.update(doc(db, "courses", courseId, "members", uid), {
    contributedCount: increment(questions.length),
  });
  batch.update(doc(db, "users", uid), { totalQuestionsAdded: increment(questions.length) });
  await batch.commit();
  return questions.length;
}

export async function listCourseQuestions(
  courseId: string,
  options: { includeHidden?: boolean } = {}
): Promise<Question[]> {
  const snapshot = await getDocs(
    query(
      collection(getAppDb(), "courses", courseId, "questions"),
      orderBy("createdAt", "desc"),
      limit(250)
    )
  );
  return snapshot.docs
    .map((snap) => toQuestion(snap.id, courseId, snap.data()))
    .filter((question) => options.includeHidden || !question.hiddenAt);
}

export async function getQuestion(courseId: string, questionId: string) {
  const snap = await getDoc(doc(getAppDb(), "courses", courseId, "questions", questionId));
  if (!snap.exists()) return null;
  const question = toQuestion(snap.id, courseId, snap.data());
  return question.hiddenAt ? null : question;
}

export async function getQuizQuestions(
  courseId: string,
  uid: string,
  count: number
): Promise<Question[]> {
  const [questions, answerSnapshot] = await Promise.all([
    listCourseQuestions(courseId),
    getDocs(query(collection(getAppDb(), "users", uid, "answers"), where("courseId", "==", courseId))),
  ]);

  const answerScore = new Map<string, number>();
  answerSnapshot.forEach((snap) => {
    const data = snap.data();
    const questionId = String(data.questionId || "");
    const previous = answerScore.get(questionId) || 0;
    answerScore.set(questionId, previous + (data.isCorrect ? -4 : 6));
  });

  return questions
    .map((question) => {
      const successBoost =
        question.timesAnswered === 0 ? 4 : question.correctCount / question.timesAnswered < 0.5 ? 3 : 0;
      const score =
        Math.random() * 8 +
        Math.max(0, question.heartCount * 1.5 - question.flagCount * 2) +
        successBoost +
        (answerScore.get(question.id) || 0);
      return { question, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, count)
    .map((item) => item.question);
}

export async function saveCourseAnswer(uid: string, answer: UserAnswerLocal) {
  const db = getAppDb();
  const answerRef = doc(collection(db, "users", uid, "answers"));
  const userRef = doc(db, "users", uid);
  const courseRef = doc(db, "courses", answer.courseId);
  const questionRef = doc(db, "courses", answer.courseId, "questions", answer.questionId);
  const memberRef = doc(db, "courses", answer.courseId, "members", uid);

  await runTransaction(db, async (tx) => {
    const [userSnap, memberSnap, questionSnap] = await Promise.all([
      tx.get(userRef),
      tx.get(memberRef),
      tx.get(questionRef),
    ]);
    if (!questionSnap.exists() || questionSnap.data().hiddenAt) {
      throw new Error("השאלה כבר לא זמינה");
    }

    const now = new Date();
    const yesterdayDate = new Date(now);
    yesterdayDate.setDate(now.getDate() - 1);
    const today = getLocalDateKey(now);
    const yesterday = getLocalDateKey(yesterdayDate);
    const userData = userSnap.data() || {};
    const lastAnsweredDate = userData.lastAnsweredDate;
    const currentStreak =
      lastAnsweredDate === today
        ? Number(userData.currentStreak || 0)
        : lastAnsweredDate === yesterday
        ? Number(userData.currentStreak || 0) + 1
        : 1;

    tx.set(answerRef, {
      courseId: answer.courseId,
      questionId: answer.questionId,
      userAnswer: answer.userAnswer,
      isCorrect: answer.isCorrect,
      startTime: Timestamp.fromDate(answer.startTime),
      submitTime: Timestamp.fromDate(answer.submitTime),
      mode: answer.mode,
    });
    tx.update(userRef, {
      totalAnswered: increment(1),
      totalCorrect: increment(answer.isCorrect ? 1 : 0),
      currentStreak,
      bestStreak: Math.max(Number(userData.bestStreak || 0), currentStreak),
      lastAnsweredDate: today,
    });
    tx.update(courseRef, {
      answerCount: increment(1),
      totalCorrect: increment(answer.isCorrect ? 1 : 0),
    });
    tx.update(questionRef, {
      timesAnswered: increment(1),
      correctCount: increment(answer.isCorrect ? 1 : 0),
    });

    if (memberSnap.exists() && !memberSnap.data().unsubscribedAt) {
      tx.update(memberRef, {
        answeredCount: increment(1),
        correctCount: increment(answer.isCorrect ? 1 : 0),
      });
    } else {
      const existing = memberSnap.exists() ? toMember(memberSnap.data()) : null;
      tx.set(memberRef, {
        uid,
        courseId: answer.courseId,
        role: existing?.role || "student",
        canCreateQuestions: existing?.canCreateQuestions || false,
        joinedAt: existing?.joinedAt || serverTimestamp(),
        joinedViaInvite: existing?.joinedViaInvite || false,
        inviteTokenUsed: existing?.inviteTokenUsed || null,
        answeredCount: (existing?.answeredCount || 0) + 1,
        correctCount: (existing?.correctCount || 0) + (answer.isCorrect ? 1 : 0),
        contributedCount: existing?.contributedCount || 0,
        unsubscribedAt: null,
      });
      tx.update(courseRef, { subscriberCount: increment(1) });
    }
  });
}

export async function setQuestionReaction(
  courseId: string,
  questionId: string,
  uid: string,
  type: QuestionReactionType
) {
  const db = getAppDb();
  const questionRef = doc(db, "courses", courseId, "questions", questionId);
  const reactionRef = doc(db, "courses", courseId, "questions", questionId, "reactions", uid);

  await runTransaction(db, async (tx) => {
    const [questionSnap, reactionSnap] = await Promise.all([
      tx.get(questionRef),
      tx.get(reactionRef),
    ]);
    if (!questionSnap.exists() || questionSnap.data().hiddenAt) return;

    const previous = reactionSnap.exists()
      ? (reactionSnap.data().type as QuestionReactionType)
      : null;

    if (previous === type) {
      tx.delete(reactionRef);
      tx.update(questionRef, {
        [`${type}Count`]: increment(-1),
      });
      return;
    }

    const updates: Record<string, unknown> = {
      [`${type}Count`]: increment(1),
    };
    if (previous) {
      updates[`${previous}Count`] = increment(-1);
    }

    const currentFlags = Number(questionSnap.data().flagCount || 0);
    const nextFlags = currentFlags + (type === "flag" ? 1 : 0) - (previous === "flag" ? 1 : 0);
    if (nextFlags >= 3) {
      updates.hiddenAt = serverTimestamp();
      updates.hiddenBy = "auto-flags";
    }

    tx.set(reactionRef, {
      uid,
      courseId,
      questionId,
      type,
      createdAt: serverTimestamp(),
    });
    tx.update(questionRef, updates);
  });
}

export async function hideQuestion(courseId: string, questionId: string, uid: string) {
  await updateDoc(doc(getAppDb(), "courses", courseId, "questions", questionId), {
    hiddenAt: serverTimestamp(),
    hiddenBy: uid,
  });
}

export async function regenerateInviteToken(courseId: string) {
  const inviteToken = createInviteToken();
  await updateDoc(doc(getAppDb(), "courses", courseId), { inviteToken });
  return inviteToken;
}

export async function updateCourseSettings(
  courseId: string,
  input: { simulationQuestionCount: number }
) {
  await updateDoc(doc(getAppDb(), "courses", courseId), {
    simulationQuestionCount: Math.max(1, input.simulationQuestionCount || 10),
  });
}

export async function softDeleteCourse(courseId: string, uid: string) {
  await updateDoc(doc(getAppDb(), "courses", courseId), {
    deletedAt: serverTimestamp(),
    deletedBy: uid,
  });
}

export async function unsubscribeFromCourse(courseId: string, uid: string) {
  const db = getAppDb();
  await runTransaction(db, async (tx) => {
    const memberRef = doc(db, "courses", courseId, "members", uid);
    const courseRef = doc(db, "courses", courseId);
    const memberSnap = await tx.get(memberRef);
    if (!memberSnap.exists() || memberSnap.data().unsubscribedAt) return;
    tx.update(memberRef, { unsubscribedAt: serverTimestamp() });
    tx.update(courseRef, { subscriberCount: increment(-1) });
  });
}

export async function getUserReaction(courseId: string, questionId: string, uid: string) {
  const snap = await getDoc(
    doc(getAppDb(), "courses", courseId, "questions", questionId, "reactions", uid)
  );
  if (!snap.exists()) return null;
  return snap.data().type as QuestionReactionType;
}

export function getGeminiPrompt(course: Course, question: Question) {
  const options = question.options
    .map((option, index) => `${index + 1}. ${option}`)
    .join("\n");
  const correctAnswer = question.options[question.correctAnswerIndex];

  return `Explain this multiple-choice question clearly.

Course: ${course.name}
Major: ${course.major}
University: ${course.university}

Question:
${question.question}

Options:
${options}

Correct answer:
${correctAnswer}

Please explain why the correct answer is correct and why the other options are less accurate.`;
}
