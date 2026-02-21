// Raw DB types
export type Phase = {
  id: number;
  name: string;
  active: boolean;
  started_at: string | null;
  ended_at: string | null;
};

export type Team = {
  id: string;
  name: string;
  eliminated: boolean;
  created_at: string;
};

// Leaderboard types
export type PhaseStatus = "pending" | "active" | "completed" | "eliminated";

export type SubmissionResult = "correct" | "wrong" | null;

export type LeaderboardTeam = {
  id: string;
  name: string;
  eliminated: boolean;
  phases: PhaseStatus[];
  completedChallenges: string[];
  lastSubmission: string | null;
  lastResult: SubmissionResult;
};
