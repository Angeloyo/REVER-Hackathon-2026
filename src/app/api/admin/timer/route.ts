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

  const { action, duration_seconds } = body;

  if (action === "set" && duration_seconds !== undefined) {
    // Set duration (in seconds), reset timer
    await supabase
      .from("timer")
      .update({
        duration_seconds,
        started_at: null,
        paused_remaining_seconds: null,
      })
      .eq("id", 1);
    return NextResponse.json({ ok: true });
  }

  if (action === "start") {
    const { data: timer } = await supabase
      .from("timer")
      .select("*")
      .eq("id", 1)
      .single();

    if (timer?.paused_remaining_seconds !== null && timer?.paused_remaining_seconds !== undefined) {
      // Resume from paused state
      const newStartedAt = new Date(
        Date.now() - (timer.duration_seconds - timer.paused_remaining_seconds) * 1000
      ).toISOString();
      await supabase
        .from("timer")
        .update({ started_at: newStartedAt, paused_remaining_seconds: null })
        .eq("id", 1);
    } else {
      // Fresh start
      await supabase
        .from("timer")
        .update({ started_at: new Date().toISOString(), paused_remaining_seconds: null })
        .eq("id", 1);
    }
    return NextResponse.json({ ok: true });
  }

  if (action === "pause") {
    const { data: timer } = await supabase
      .from("timer")
      .select("*")
      .eq("id", 1)
      .single();

    if (timer?.started_at) {
      const elapsed = Math.floor(
        (Date.now() - new Date(timer.started_at).getTime()) / 1000
      );
      const remaining = Math.max(0, timer.duration_seconds - elapsed);
      await supabase
        .from("timer")
        .update({ started_at: null, paused_remaining_seconds: remaining })
        .eq("id", 1);
    }
    return NextResponse.json({ ok: true });
  }

  if (action === "reset") {
    await supabase
      .from("timer")
      .update({ started_at: null, paused_remaining_seconds: null })
      .eq("id", 1);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}
