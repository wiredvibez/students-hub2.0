import { Timestamp } from "firebase/firestore";

export type CourseRole = "creator" | "contributor" | "student";
export type QuestionReactionType = "heart" | "flag";
export type QuizMode = "classic" | "simulation";

export interface Course {
  id: string;
  name: string;
  major: string;
  university: string;
  studyYear: number;
  simulationQuestionCount: number;
  createdAt: Timestamp;
  createdBy: string;
  inviteToken: string;
  searchTokens: string[];
  questionCount: number;
  answerCount: number;
  subscriberCount: number;
  totalCorrect: number;
  deletedAt?: Timestamp | null;
  deletedBy?: string | null;
}

export interface CourseMember {
  uid: string;
  courseId: string;
  role: CourseRole;
  canCreateQuestions: boolean;
  joinedAt: Timestamp;
  joinedViaInvite: boolean;
  inviteTokenUsed?: string | null;
  answeredCount: number;
  correctCount: number;
  contributedCount: number;
  unsubscribedAt?: Timestamp | null;
}

export interface Question {
  id: string;
  courseId: string;
  question: string;
  options: string[];
  correctAnswerIndex: number; // 0-based index into options
  createdAt: Timestamp;
  createdBy: string;
  timesAnswered: number;
  correctCount: number;
  heartCount: number;
  flagCount: number;
  hiddenAt?: Timestamp | null;
  hiddenBy?: string | null;
  searchTokens: string[];
  // Legacy fields kept optional while old admin/review helpers are retired.
  ratings?: number[];
  avgRating?: number;
}

export interface QuestionReaction {
  uid: string;
  courseId: string;
  questionId: string;
  type: QuestionReactionType;
  createdAt: Timestamp;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  createdAt: Timestamp;
  totalAnswered: number;
  totalCorrect: number;
  totalQuestionsAdded: number;
  currentStreak: number;
  bestStreak: number;
  lastAnsweredDate?: string;
  admin?: boolean;
}

export interface UserAnswer {
  courseId: string;
  questionId: string;
  userAnswer: number; // 0-based index into options
  isCorrect: boolean;
  startTime: Timestamp;
  submitTime: Timestamp;
  mode: QuizMode;
}

export interface TestSession {
  questions: Question[];
  answers: (UserAnswerLocal | null)[];
  currentIndex: number;
  state: "loading" | "testing" | "review";
}

export interface UserAnswerLocal {
  courseId: string;
  questionId: string;
  userAnswer: number;
  isCorrect: boolean;
  startTime: Date;
  submitTime: Date;
  mode: QuizMode;
  rating?: number;
}

export interface LeaderboardEntry {
  uid: string;
  displayName: string;
  totalAnswered: number;
}

export interface CourseSearchHit {
  course: Course;
  matchedQuestion?: Question;
}
