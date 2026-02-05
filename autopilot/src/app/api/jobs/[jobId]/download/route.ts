import fs from "fs";
import path from "path";
import { Readable } from "stream";
import { NextResponse } from "next/server";
import { jobStore } from "@/lib/jobStore";

export const runtime = "nodejs";

export async function GET(_: Request, context: { params: Promise<{ jobId: string }> }) {
  const { jobId } = await context.params;
  const job = jobStore.get(jobId);
  if (!job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  const filePath = job.result?.finalVideoPath;
  if (!filePath) {
    return NextResponse.json({ error: "Final video not available" }, { status: 404 });
  }

  if (!fs.existsSync(filePath)) {
    return NextResponse.json({ error: "File missing on server" }, { status: 410 });
  }

  const stream = fs.createReadStream(filePath);
  const readable = Readable.toWeb(stream);
  const fileName = path.basename(filePath);

  return new Response(readable as unknown as ReadableStream, {
    headers: {
      "Content-Type": "video/mp4",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Cache-Control": "no-store",
    },
  });
}
