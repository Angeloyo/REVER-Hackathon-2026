import { supabase } from "@/lib/supabase";
import { NextRequest, NextResponse } from "next/server";

function isAuthorized(req: NextRequest) {
  const auth = req.headers.get("authorization");
  return auth === `Bearer ${process.env.ADMIN_SECRET}`;
}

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

  const { action } = body;

  if (action === "submissions") {
    await supabase.from("submissions").delete().neq("id", "00000000-0000-0000-0000-000000000000");
    return NextResponse.json({ ok: true });
  }

  if (action === "phases") {
    await supabase
      .from("phases")
      .update({ active: false, started_at: null, ended_at: null })
      .neq("id", 0);
    return NextResponse.json({ ok: true });
  }

  if (action === "eliminations") {
    await supabase.from("teams").update({ eliminated: false }).neq("id", "00000000-0000-0000-0000-000000000000");
    return NextResponse.json({ ok: true });
  }

  if (action === "full") {
    await supabase.from("submissions").delete().neq("id", "00000000-0000-0000-0000-000000000000");
    await supabase
      .from("phases")
      .update({ active: false, started_at: null, ended_at: null })
      .neq("id", 0);
    await supabase.from("teams").update({ eliminated: false }).neq("id", "00000000-0000-0000-0000-000000000000");
    await supabase
      .from("timer")
      .update({ started_at: null, paused_remaining_seconds: null })
      .eq("id", 1);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}
