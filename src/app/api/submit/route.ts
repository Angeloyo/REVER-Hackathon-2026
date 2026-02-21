import { supabase } from "@/lib/supabase";
import { validateSubmission } from "@/lib/scoring";
import { NextRequest, NextResponse } from "next/server";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: corsHeaders });
}

export async function OPTIONS() {
  return json(null);
}

export async function POST(req: NextRequest) {
  let body;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON body" }, 400);
  }

  const { team, challenge_code, value } = body;

  if (team === undefined || !challenge_code || value === undefined) {
    return json(
      { error: "Missing required fields: team (number), challenge_code, value" },
      400
    );
  }

  // Find the team by number
  const { data: teamRow, error: teamError } = await supabase
    .from("teams")
    .select("*")
    .eq("number", team)
    .maybeSingle();

  if (teamError) {
    return json({ error: teamError.message }, 500);
  }

  if (!teamRow) {
    return json({ error: "Team not found" }, 404);
  }

  if (teamRow.eliminated) {
    return json({ error: "Team is eliminated" }, 403);
  }

  // Find active phase
  const { data: activePhase, error: phaseError } = await supabase
    .from("phases")
    .select("*")
    .eq("active", true)
    .maybeSingle();

  if (phaseError) {
    return json({ error: phaseError.message }, 500);
  }

  if (!activePhase) {
    return json({ error: "No active phase right now" }, 400);
  }

  // Check if team already passed this challenge
  const { data: existingCorrect, error: existingError } = await supabase
    .from("submissions")
    .select("id")
    .eq("team_id", teamRow.id)
    .eq("phase_id", activePhase.id)
    .eq("challenge_code", challenge_code)
    .eq("is_correct", true)
    .maybeSingle();

  if (existingError) {
    return json({ error: existingError.message }, 500);
  }

  if (existingCorrect) {
    return json({ error: "Already passed this challenge" }, 400);
  }

  // Validate against stored solution
  const is_correct = await validateSubmission(
    activePhase.id,
    challenge_code,
    teamRow.number,
    value
  );

  const { data: submission, error } = await supabase
    .from("submissions")
    .insert({
      team_id: teamRow.id,
      phase_id: activePhase.id,
      challenge_code,
      payload: { team: teamRow.number, value },
      is_correct,
    })
    .select()
    .single();

  if (error) {
    return json({ error: error.message }, 500);
  }

  return json({
    submission_id: submission.id,
    is_correct,
    message: is_correct
      ? "Correct! Phase completed."
      : "Wrong answer. Try again.",
  });
}
