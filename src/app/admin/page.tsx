"use client";

import { useState, useEffect, useCallback } from "react";
import { Loading } from "@/components/loading";
import { formatTime } from "@/lib/utils";
import type { Phase, Team } from "@/types";

export default function AdminPage() {
  const [secret, setSecret] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [phases, setPhases] = useState<Phase[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [newTeamName, setNewTeamName] = useState("");
  const [loading, setLoading] = useState(false);
  const [timerRemaining, setTimerRemaining] = useState<number | null>(null);
  const [timerStatus, setTimerStatus] = useState<string>("stopped");
  const [timerMinutes, setTimerMinutes] = useState("30");

  const headers = { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" };

  const fetchData = useCallback(async () => {
    const [phasesRes, teamsRes, timerRes] = await Promise.all([
      fetch("/api/leaderboard"),
      fetch("/api/admin/teams", { headers: { Authorization: `Bearer ${secret}` } }),
      fetch("/api/timer"),
    ]);
    const leaderboard = await phasesRes.json();
    const teamsData = await teamsRes.json();
    const timerData = await timerRes.json();
    setPhases(leaderboard.phases ?? []);
    setTeams(teamsData.teams ?? []);
    setTimerRemaining(timerData.remaining);
    setTimerStatus(timerData.status ?? "stopped");
  }, [secret]);

  const [initialLoad, setInitialLoad] = useState(true);

  useEffect(() => {
    if (authenticated) {
      fetchData().then(() => setInitialLoad(false));
      const interval = setInterval(fetchData, 5000);
      return () => clearInterval(interval);
    }
  }, [authenticated, fetchData]);

  // Tick timer locally every second (only when running)
  useEffect(() => {
    if (timerStatus !== "running") return;
    const tick = setInterval(() => {
      setTimerRemaining((prev) => (prev !== null && prev > 0 ? prev - 1 : prev));
    }, 1000);
    return () => clearInterval(tick);
  }, [timerStatus]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (secret.trim()) setAuthenticated(true);
  };

  const adminAction = async (url: string, method: string, body: unknown) => {
    setLoading(true);
    const res = await fetch(url, { method, headers, body: JSON.stringify(body) });
    if (!res.ok) alert(`Action failed: ${res.status} ${res.statusText}`);
    await fetchData();
    setLoading(false);
  };

  const handlePhaseAction = (phaseId: number, action: "start" | "end") =>
    adminAction("/api/admin/phases", "POST", { phase_id: phaseId, action });

  const handleTimerAction = (action: string, duration_seconds?: number) =>
    adminAction("/api/admin/timer", "POST", { action, duration_seconds });

  const handleAddTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeamName.trim()) return;
    await adminAction("/api/admin/teams", "POST", { name: newTeamName.trim() });
    setNewTeamName("");
  };

  const handleReviveAll = async () => {
    if (!confirm("Revive all eliminated teams?")) return;
    setLoading(true);
    const eliminated = teams.filter((t) => t.eliminated);
    await Promise.all(
      eliminated.map((t) =>
        fetch("/api/admin/teams", {
          method: "PATCH",
          headers,
          body: JSON.stringify({ id: t.id, eliminated: false }),
        })
      )
    );
    await fetchData();
    setLoading(false);
  };

  const handleEliminateTeam = (id: string) =>
    adminAction("/api/admin/teams", "PATCH", { id, eliminated: true });

  const handleReviveTeam = (id: string) =>
    adminAction("/api/admin/teams", "PATCH", { id, eliminated: false });

  const handleReset = async (action: string, label: string) => {
    if (!confirm(`${label}? This cannot be undone.`)) return;
    await adminAction("/api/admin/reset", "POST", { action });
  };

  const handleDeleteTeam = async (id: string) => {
    if (!confirm("Delete this team?")) return;
    await adminAction("/api/admin/teams", "DELETE", { id });
  };

  if (!authenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-navy">

        <form onSubmit={handleLogin} className="flex flex-col gap-4 w-80">
          <h1 className="font-display text-2xl font-semibold text-white text-center">
            Admin Login
          </h1>
          <input
            type="password"
            value={secret}
            onChange={(e) => setSecret(e.target.value)}
            placeholder="Admin secret"
            className="px-4 py-2 rounded-lg bg-white/10 text-white border border-white/10 focus:border-rever-blue focus:outline-none"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-rever-blue text-white font-semibold hover:bg-rever-blue/80"
          >
            Enter
          </button>
        </form>
      </div>
    );
  }

  if (initialLoad) return <Loading />;

  return (
    <div className="min-h-screen p-8 bg-navy">
      <h1 className="font-display text-3xl font-semibold text-white mb-8">
        Hackathon Admin
      </h1>

      {/* Phases */}
      <section className="mb-10">
        <h2 className="font-display text-xl font-semibold text-white mb-4">Phases</h2>
        <div className="flex gap-4">
          {phases.map((phase) => (
            <div
              key={phase.id}
              className={`
                flex-1 rounded-lg border p-4
                ${phase.active ? "border-rever-blue bg-rever-blue/10" : "border-white/10 bg-white/5"}
              `}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-white font-semibold">{phase.name}</span>
                {phase.active && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-rever-blue text-white">
                    LIVE
                  </span>
                )}
                {phase.ended_at && !phase.active && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-white/20 text-white/60">
                    ENDED
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                {!phase.active && !phase.ended_at && (
                  <button
                    onClick={() => handlePhaseAction(phase.id, "start")}
                    disabled={loading}
                    className="px-3 py-1.5 text-sm rounded bg-rever-green text-navy font-semibold hover:bg-rever-green/80 disabled:opacity-50"
                  >
                    Start
                  </button>
                )}
                {phase.active && (
                  <button
                    onClick={() => handlePhaseAction(phase.id, "end")}
                    disabled={loading}
                    className="px-3 py-1.5 text-sm rounded bg-rever-red text-white font-semibold hover:bg-rever-red/80 disabled:opacity-50"
                  >
                    End Phase
                  </button>
                )}
                {phase.ended_at && !phase.active && (
                  <button
                    onClick={() => handlePhaseAction(phase.id, "start")}
                    disabled={loading}
                    className="px-3 py-1.5 text-sm rounded bg-white/10 text-white/60 font-semibold hover:bg-white/20 disabled:opacity-50"
                  >
                    Restart
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Timer */}
      <section className="mb-10">
        <h2 className="font-display text-xl font-semibold text-white mb-4">Timer</h2>
        <div className="flex items-center gap-4">
          <div className="font-display text-4xl font-semibold text-white tabular-nums">
            {timerRemaining !== null ? formatTime(timerRemaining) : "--:--"}
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => handleTimerAction("start")}
              disabled={loading}
              className="px-3 py-1.5 text-sm rounded bg-rever-green text-navy font-semibold hover:bg-rever-green/80 disabled:opacity-50"
            >
              Start
            </button>
            <button
              onClick={() => handleTimerAction("pause")}
              disabled={loading}
              className="px-3 py-1.5 text-sm rounded bg-rever-amber text-navy font-semibold hover:bg-rever-amber/80 disabled:opacity-50"
            >
              Pause
            </button>
            <button
              onClick={() => handleTimerAction("reset")}
              disabled={loading}
              className="px-3 py-1.5 text-sm rounded bg-rever-red text-white font-semibold hover:bg-rever-red/80 disabled:opacity-50"
            >
              Reset
            </button>
          </div>
          <div className="flex items-center gap-2 ml-4">
            <input
              type="number"
              value={timerMinutes}
              onChange={(e) => setTimerMinutes(e.target.value)}
              className="w-16 px-2 py-1.5 text-sm rounded bg-white/10 text-white border border-white/10 focus:border-rever-blue focus:outline-none text-center"
              min="1"
            />
            <span className="text-white/40 text-sm">min</span>
            <button
              onClick={() => handleTimerAction("set", parseInt(timerMinutes) * 60)}
              disabled={loading}
              className="px-3 py-1.5 text-sm rounded bg-white/10 text-white/60 font-semibold hover:bg-white/20 disabled:opacity-50"
            >
              Set
            </button>
          </div>
        </div>
      </section>

      {/* Reset */}
      <section className="mb-10">
        <h2 className="font-display text-xl font-semibold text-white mb-4">Reset</h2>
        <div className="flex gap-2">
          <button
            onClick={() => handleReset("submissions", "Clear all submissions")}
            disabled={loading}
            className="px-3 py-1.5 text-sm rounded bg-white/10 text-white/60 font-semibold hover:bg-rever-red/20 hover:text-rever-red disabled:opacity-50"
          >
            Clear Submissions
          </button>
          <button
            onClick={() => handleReset("phases", "Reset all phases")}
            disabled={loading}
            className="px-3 py-1.5 text-sm rounded bg-white/10 text-white/60 font-semibold hover:bg-rever-red/20 hover:text-rever-red disabled:opacity-50"
          >
            Reset Phases
          </button>
          <button
            onClick={() => handleReset("eliminations", "Revive all teams")}
            disabled={loading}
            className="px-3 py-1.5 text-sm rounded bg-white/10 text-white/60 font-semibold hover:bg-rever-red/20 hover:text-rever-red disabled:opacity-50"
          >
            Revive All Teams
          </button>
          <button
            onClick={() => handleReset("full", "FULL RESET (submissions + phases + eliminations + timer)")}
            disabled={loading}
            className="px-3 py-1.5 text-sm rounded bg-rever-red/20 text-rever-red font-semibold hover:bg-rever-red/30 disabled:opacity-50"
          >
            Full Reset
          </button>
        </div>
      </section>

      {/* Teams */}
      <section>
        <div className="flex items-center gap-3 mb-4">
          <h2 className="font-display text-xl font-semibold text-white">
            Teams ({teams.length})
          </h2>
          {teams.some((t) => t.eliminated) && (
            <button
              onClick={handleReviveAll}
              disabled={loading}
              className="text-xs px-3 py-1 rounded bg-rever-green/20 text-rever-green hover:bg-rever-green/30 disabled:opacity-50"
            >
              Revive All
            </button>
          )}
        </div>

        <form onSubmit={handleAddTeam} className="flex gap-2 mb-4">
          <input
            type="text"
            value={newTeamName}
            onChange={(e) => setNewTeamName(e.target.value)}
            placeholder="New team name"
            className="px-4 py-2 rounded-lg bg-white/10 text-white border border-white/10 focus:border-rever-blue focus:outline-none flex-1"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 rounded-lg bg-rever-blue text-white font-semibold hover:bg-rever-blue/80 disabled:opacity-50"
          >
            Add
          </button>
        </form>

        <div className="grid grid-cols-4 gap-2">
          {teams.map((team) => (
            <div
              key={team.id}
              className={`
                flex items-center justify-between rounded-lg border px-3 py-2
                ${team.eliminated ? "border-rever-red/30 bg-rever-red/5" : "border-white/10 bg-white/5"}
              `}
            >
              <span
                className={`text-sm font-medium truncate ${
                  team.eliminated ? "text-white/40 line-through" : "text-white"
                }`}
              >
                {team.name}
              </span>
              <div className="flex items-center gap-1 shrink-0 ml-2">
                {team.eliminated ? (
                  <button
                    onClick={() => handleReviveTeam(team.id)}
                    disabled={loading}
                    className="text-xs px-2 py-0.5 rounded bg-rever-green/20 text-rever-green hover:bg-rever-green/30 disabled:opacity-50"
                  >
                    Revive
                  </button>
                ) : (
                  <button
                    onClick={() => handleEliminateTeam(team.id)}
                    disabled={loading}
                    className="text-xs px-2 py-0.5 rounded bg-rever-red/20 text-rever-red hover:bg-rever-red/30 disabled:opacity-50"
                  >
                    Eliminate
                  </button>
                )}
                <button
                  onClick={() => handleDeleteTeam(team.id)}
                  className="text-xs px-2 py-0.5 rounded bg-white/10 text-white/40 hover:bg-rever-red/20 hover:text-rever-red"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
