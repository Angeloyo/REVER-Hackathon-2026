import { supabase } from "@/lib/supabase";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  // Get active phase
  const { data: phases, error: phasesError } = await supabase
    .from("phases")
    .select("*")
    .order("id");

  if (phasesError) {
    return NextResponse.json({ error: phasesError.message }, { status: 500 });
  }

  const activePhase = phases?.find((p) => p.active) ?? null;

  // Get all teams (hide test team in production)
  let teamsQuery = supabase.from("teams").select("*").order("created_at");
  if (process.env.NODE_ENV === "production") {
    teamsQuery = teamsQuery.gt("number", 0);
  }
  const { data: teams, error: teamsError } = await teamsQuery;

  if (teamsError) {
    return NextResponse.json({ error: teamsError.message }, { status: 500 });
  }

  // Get correct submissions (for phase statuses + completed challenges)
  const { data: correctSubs, error: correctSubsError } = await supabase
    .from("submissions")
    .select("team_id, phase_id, challenge_code")
    .eq("is_correct", true);

  if (correctSubsError) {
    return NextResponse.json({ error: correctSubsError.message }, { status: 500 });
  }

  // Get active phase submissions (for last result flash)
  const { data: activePhaseSubs } = activePhase
    ? await supabase
        .from("submissions")
        .select("team_id, phase_id, is_correct, submitted_at")
        .eq("phase_id", activePhase.id)
        .order("submitted_at", { ascending: false })
    : { data: [] };

  // Build team status: for each team, determine phase statuses
  const teamData = (teams ?? []).map((team) => {
    const teamCorrect = (correctSubs ?? []).filter((s) => s.team_id === team.id);

    const phaseStatuses = (phases ?? []).map((phase) => {
      const passed = teamCorrect.some((s) => s.phase_id === phase.id);

      if (passed) return "completed";
      if (team.eliminated) return "eliminated";
      if (phase.active) return "active";
      if (phase.ended_at) return "eliminated";
      return "pending";
    });

    // Last submission for pulse animation (active phase only)
    const lastSub = (activePhaseSubs ?? []).find((s) => s.team_id === team.id) ?? null;

    // Completed challenge codes (for multi-challenge phases like phase 3)
    const completedChallenges = teamCorrect.map((s) => s.challenge_code);

    return {
      id: team.id,
      name: team.name,
      eliminated: team.eliminated,
      phases: phaseStatuses,
      completedChallenges,
      lastSubmission: lastSub?.submitted_at ?? null,
      lastResult: lastSub?.is_correct ? "correct" : lastSub ? "wrong" : null,
    };
  });

  return NextResponse.json({
    activePhase,
    phases: phases ?? [],
    teams: teamData,
  });
}
