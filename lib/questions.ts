import { collection, getDocs } from "firebase/firestore";
import { getAppDb } from "./firebase";
import type { LeaderboardEntry } from "./types";

export async function fetchLeaderboard(): Promise<LeaderboardEntry[]> {
  const snapshot = await getDocs(collection(getAppDb(), "users"));
  const entries: LeaderboardEntry[] = [];

  snapshot.forEach((docSnap) => {
    const data = docSnap.data();
    if (data.totalAnswered > 0) {
      entries.push({
        uid: docSnap.id,
        displayName: data.displayName || "???",
        totalAnswered: data.totalAnswered || 0,
      });
    }
  });

  return entries.sort((a, b) => b.totalAnswered - a.totalAnswered);
}
