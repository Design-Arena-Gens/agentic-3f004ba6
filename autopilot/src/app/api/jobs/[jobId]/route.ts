import { NextResponse } from "next/server";
import { jobStore } from "@/lib/jobStore";

export const runtime = "nodejs";

interface RouteContext {
  params: Promise<{ jobId: string }>;
}

export async function GET(_: Request, context: RouteContext) {
  const { jobId } = await context.params;
  const job = jobStore.get(jobId);
  if (!job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }
  return NextResponse.json(job);
}
