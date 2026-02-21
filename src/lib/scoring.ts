import { supabase } from "@/lib/supabase";

export async function validateSubmission(
  phaseId: number,
  challengeCode: string,
  teamNumber: number,
  value: unknown
): Promise<boolean> {
  // Try team-specific solution first
  const { data: teamSolution } = await supabase
    .from("solutions")
    .select("expected")
    .eq("phase_id", phaseId)
    .eq("challenge_code", challengeCode)
    .eq("team_number", teamNumber)
    .maybeSingle();

  // Fall back to shared solution (team_number IS NULL)
  const solution = teamSolution ?? (await supabase
    .from("solutions")
    .select("expected")
    .eq("phase_id", phaseId)
    .eq("challenge_code", challengeCode)
    .is("team_number", null)
    .maybeSingle()).data;

  if (!solution) return false;

  return compareExpected(solution.expected, value);
}

function normalizeValue(val: unknown): string {
  if (val === null || val === undefined) return "";
  return String(val).trim().toLowerCase();
}

function compareExpected(expected: unknown, submitted: unknown): boolean {
  if (typeof expected === "object" && expected !== null && typeof submitted === "object" && submitted !== null) {
    const exp = expected as Record<string, unknown>;
    const sub = submitted as Record<string, unknown>;
    return Object.keys(exp).every((key) => compareExpected(exp[key], sub[key]));
  }
  return normalizeValue(expected) === normalizeValue(submitted);
}
