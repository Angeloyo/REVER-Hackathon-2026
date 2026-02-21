import { supabase } from "@/lib/supabase";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const { data: timer } = await supabase
    .from("timer")
    .select("*")
    .eq("id", 1)
    .single();

  if (!timer) {
    return NextResponse.json({ remaining: null, status: "stopped" });
  }

  // Timer is paused
  if (timer.paused_remaining_seconds !== null) {
    return NextResponse.json({ remaining: timer.paused_remaining_seconds, status: "paused" });
  }

  // Timer is not started
  if (!timer.started_at) {
    return NextResponse.json({ remaining: timer.duration_seconds, status: "stopped" });
  }

  // Timer is running — calculate remaining
  const elapsed = Math.floor(
    (Date.now() - new Date(timer.started_at).getTime()) / 1000
  );
  const remaining = Math.max(0, timer.duration_seconds - elapsed);

  return NextResponse.json({ remaining, status: "running" });
}
