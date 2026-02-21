"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { Loading } from "@/components/loading";
import { formatTime } from "@/lib/utils";
import type { Phase, LeaderboardTeam } from "@/types";

const PHASE_3_CHALLENGES = [
  "final_phase_first",
  "final_phase_second",
  "final_phase_third",
];

function TeamCard({ team, activePhase }: { team: LeaderboardTeam; activePhase: Phase | null }) {
  const isEliminated = team.eliminated;
  const isPhase3 = activePhase?.id === 3;

  const cardClass = team.lastResult === "correct"
    ? "bg-rever-green/15 border-rever-green/30"
    : team.lastResult === "wrong"
      ? "bg-rever-red/15 border-rever-red/30"
      : isEliminated
        ? "bg-white/[0.02] border-white/[0.06] opacity-40"
        : "bg-white/[0.04] border-white/[0.06]";

  return (
    <div
      className={`
        relative flex items-stretch justify-between rounded-lg border px-3 py-2.5
        transition-all duration-500 ease-in-out
        ${cardClass}
      `}
    >
      <span
        className={`
          font-sans font-semibold text-lg truncate self-center
          ${isEliminated ? "line-through text-white/40" : "text-white"}
        `}
      >
        {team.name}
      </span>
      {isPhase3 && !isEliminated && (
        <div className="flex items-stretch gap-1.5 shrink-0 ml-2">
          {PHASE_3_CHALLENGES.map((code) => (
            <div
              key={code}
              className={`w-5 h-full rounded border transition-colors duration-300 ${
                team.completedChallenges.includes(code)
                  ? "bg-rever-green border-rever-green"
                  : "bg-transparent border-white/20"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function Leaderboard() {
  const [teams, setTeams] = useState<LeaderboardTeam[] | null>(null);
  const [phases, setPhases] = useState<Phase[]>([]);
  const [activePhase, setActivePhase] = useState<Phase | null>(null);
  const [timerRemaining, setTimerRemaining] = useState<number | null>(null);
  const [timerStatus, setTimerStatus] = useState<string>("stopped");

  const fetchLeaderboard = useCallback(async () => {
    try {
      const [leaderboardRes, timerRes] = await Promise.all([
        fetch("/api/leaderboard"),
        fetch("/api/timer"),
      ]);
      const data = await leaderboardRes.json();
      const timerData = await timerRes.json();
      setTeams(data.teams ?? []);
      setPhases(data.phases ?? []);
      setActivePhase(data.activePhase ?? null);
      setTimerRemaining(timerData.remaining);
      setTimerStatus(timerData.status ?? "stopped");
    } catch (e) {
      console.error("Leaderboard fetch failed:", e);
    }
  }, []);

  useEffect(() => {
    fetchLeaderboard();
    const interval = setInterval(fetchLeaderboard, 3000);
    return () => clearInterval(interval);
  }, [fetchLeaderboard]);

  // Tick timer locally every second (only when running)
  useEffect(() => {
    if (timerStatus !== "running") return;
    const tick = setInterval(() => {
      setTimerRemaining((prev) => (prev !== null && prev > 0 ? prev - 1 : prev));
    }, 1000);
    return () => clearInterval(tick);
  }, [timerStatus]);

  if (teams === null) return <Loading />;

  return (
    <div className="h-screen w-screen flex flex-col p-5 gap-4 bg-navy">
      {/* Header */}
      <header className="flex items-center justify-between shrink-0">
        <Image
          src="/rever-logo-white.svg"
          alt="REVER"
          width={120}
          height={48}
          priority
        />
        <div className="flex items-center gap-6">
          <h1 className="font-display text-2xl font-semibold text-white tracking-wide">
            {activePhase ? `PHASE ${activePhase.id}: ${activePhase.name.toUpperCase()}` : "HACKATHON"}
          </h1>
          {timerRemaining !== null && (
            <span
              className={`font-display text-3xl font-semibold tabular-nums ${
                timerRemaining <= 60 ? "text-rever-red" : timerRemaining <= 300 ? "text-rever-amber" : "text-white"
              }`}
            >
              {formatTime(timerRemaining)}
            </span>
          )}
        </div>
      </header>

      {/* Team grid */}
      <div
        className="grid gap-2.5 flex-1 min-h-0"
        style={{
          gridTemplateColumns: `repeat(5, 1fr)`,
          gridTemplateRows: `repeat(${Math.ceil(teams.length / 5)}, 1fr)`,
        }}
      >
        {teams.map((team) => (
          <TeamCard key={team.id} team={team} activePhase={activePhase} />
        ))}
      </div>

      {/* Empty state */}
      {teams.length === 0 && (
        <div className="flex-1 flex items-center justify-center">
          <p className="text-white/30 font-display text-xl">
            Waiting for teams...
          </p>
        </div>
      )}
    </div>
  );
}
