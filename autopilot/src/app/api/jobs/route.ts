import { NextResponse } from "next/server";
import { z } from "zod";
import { jobStore } from "@/lib/jobStore";
import { runRankingPipeline } from "@/lib/pipeline";

const requestSchema = z.object({
  query: z.string().min(3),
  regionCode: z.string().length(2).optional(),
  safeSearch: z.enum(["none", "moderate", "strict"]).optional(),
  candidatePoolSize: z.number().min(5).max(30).optional(),
  targetCount: z.number().min(1).max(10).optional(),
  clipSeconds: z.number().min(5).max(120).optional(),
  cardSeconds: z.number().min(1).max(12).optional(),
  includeCards: z.boolean().optional(),
  uploadToYouTube: z.boolean().optional(),
  privacyStatus: z.enum(["private", "public", "unlisted"]).optional(),
  tags: z.array(z.string().min(1).max(40)).max(30).optional(),
  nicheLabel: z.string().optional(),
  keepArtifacts: z.boolean().optional(),
});

export const runtime = "nodejs";
export const maxDuration = 300;

export async function POST(request: Request) {
  try {
    const json = await request.json();
    const payload = requestSchema.parse(json);

    const job = jobStore.create();

    setImmediate(() => {
      runRankingPipeline(job.id, payload).catch((error) => {
        console.error("Pipeline failed", error);
      });
    });

    return NextResponse.json({ jobId: job.id }, { status: 202 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid request";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
