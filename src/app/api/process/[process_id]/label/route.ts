import { NextRequest, NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";

const VALID_IDS = new Set(["retp_2xMRpxelTNqglWuT3lEBQuOw8si"]);

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ process_id: string }> }
) {
  const { process_id } = await params;

  if (!VALID_IDS.has(process_id)) {
    return new NextResponse(null, { status: 404 });
  }

  const filePath = path.join(process.cwd(), "public", "labels", `${process_id}.png`);
  const file = await readFile(filePath);

  return new NextResponse(file, {
    headers: {
      "Content-Type": "image/png",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
