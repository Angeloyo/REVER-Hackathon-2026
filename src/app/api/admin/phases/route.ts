import { supabase } from "@/lib/supabase";
import { NextRequest, NextResponse } from "next/server";

function isAuthorized(req: NextRequest) {
  const auth = req.headers.get("authorization");
  return auth === `Bearer ${process.env.ADMIN_SECRET}`;
}

// Start or end a phase
export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { phase_id, action } = body;

  if (!phase_id || !["start", "end"].includes(action)) {
    return NextResponse.json(
      { error: "Required: phase_id and action (start|end)" },
      { status: 400 }
    );
  }

  if (action === "start") {
    // Deactivate all phases first
    await supabase.from("phases").update({ active: false }).neq("id", 0);

    // Activate the requested phase
    const { error } = await supabase
      .from("phases")
      .update({ active: true, started_at: new Date().toISOString() })
      .eq("id", phase_id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }

  if (action === "end") {
    // Deactivate and set ended_at
    const { error } = await supabase
      .from("phases")
      .update({ active: false, ended_at: new Date().toISOString() })
      .eq("id", phase_id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Eliminate teams that didn't pass this phase
    const { data: teams } = await supabase.from("teams").select("id");

    for (const team of teams ?? []) {
      const { data: passed } = await supabase
        .from("submissions")
        .select("id")
        .eq("team_id", team.id)
        .eq("phase_id", phase_id)
        .eq("is_correct", true)
        .maybeSingle();

      if (!passed) {
        await supabase
          .from("teams")
          .update({ eliminated: true })
          .eq("id", team.id);
      }
    }
  }

  return NextResponse.json({ ok: true });
}
