"use client";

import { useEffect, useMemo, useState } from "react";

type JobStatus = "pending" | "running" | "succeeded" | "failed";

type JobLogLevel = "info" | "success" | "error";

type JobLogEntry = {
  id: string;
  timestamp: string;
  level: JobLogLevel;
  message: string;
};

type RankedVideo = {
  id: string;
  title: string;
  channelTitle: string;
  statistics: {
    viewCount: number;
    likeCount: number;
  };
};

type JobRecord = {
  id: string;
  status: JobStatus;
  createdAt: string;
  updatedAt: string;
  logs: JobLogEntry[];
  result: {
    finalVideoPath: string | null;
    uploadUrl?: string | null;
    youtubeVideoId?: string | null;
    metadata?: {
      ranked: RankedVideo[];
      query: string;
    };
  } | null;
  error: string | null;
};

type FormState = {
  query: string;
  nicheLabel: string;
  regionCode: string;
  clipSeconds: number;
  cardSeconds: number;
  includeCards: boolean;
  uploadToYouTube: boolean;
  privacyStatus: "private" | "public" | "unlisted";
  tags: string;
  targetCount: number;
  keepArtifacts: boolean;
};

const initialFormState: FormState = {
  query: "Top fitness gadgets 2024",
  nicheLabel: "Fitness Gadgets",
  regionCode: "US",
  clipSeconds: 45,
  cardSeconds: 4,
  includeCards: true,
  uploadToYouTube: false,
  privacyStatus: "public",
  tags: "fitness,ranking,top5,gear",
  targetCount: 5,
  keepArtifacts: false,
};

function levelColor(level: JobLogLevel) {
  switch (level) {
    case "success":
      return "text-emerald-500";
    case "error":
      return "text-rose-500";
    default:
      return "text-slate-400";
  }
}

function formatTimestamp(input: string) {
  const date = new Date(input);
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

export default function Home() {
  const [form, setForm] = useState<FormState>(initialFormState);
  const [jobId, setJobId] = useState<string | null>(null);
  const [job, setJob] = useState<JobRecord | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!jobId) return;
    let cancelled = false;

    async function fetchJob() {
      try {
        const response = await fetch(`/api/jobs/${jobId}`);
        if (!response.ok) {
          throw new Error("Failed to fetch job status");
        }
        const data: JobRecord = await response.json();
        if (!cancelled) {
          setJob(data);
        }
        if (data.status === "running" || data.status === "pending") {
          setTimeout(fetchJob, 4000);
        }
      } catch (err) {
        if (!cancelled) {
          console.error(err);
        }
      }
    }

    fetchJob();

    return () => {
      cancelled = true;
    };
  }, [jobId]);

  const rankedVideos = useMemo(() => {
    return job?.result?.metadata?.ranked ?? [];
  }, [job]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const payload = {
        query: form.query,
        nicheLabel: form.nicheLabel || undefined,
        regionCode: form.regionCode || undefined,
        clipSeconds: form.clipSeconds,
        cardSeconds: form.cardSeconds,
        includeCards: form.includeCards,
        uploadToYouTube: form.uploadToYouTube,
        privacyStatus: form.privacyStatus,
        tags: form.tags
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        targetCount: form.targetCount,
        keepArtifacts: form.keepArtifacts,
      };

      const response = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const json = await response.json();
        throw new Error(json?.error ?? "Failed to start pipeline");
      }

      const json = (await response.json()) as { jobId: string };
      setJobId(json.jobId);
      setJob(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto w-full max-w-5xl px-6 py-12">
        <div className="mb-12 rounded-3xl border border-slate-800 bg-slate-900/70 p-10 shadow-xl">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.3em] text-sky-400">Autopilot</p>
              <h1 className="mt-2 text-4xl font-semibold text-slate-50">
                Niche Ranking Video Generator
              </h1>
              <p className="mt-3 max-w-xl text-sm text-slate-400">
                Automate discovery, clipping, and publishing of top 5 ranking videos from any niche.
                Configure your clip duration, on-screen rank cards, and optional direct upload to YouTube.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-950 px-6 py-5 text-sm text-slate-400">
              <p className="font-semibold text-slate-100">Pipeline Summary</p>
              <ul className="mt-2 space-y-1 text-xs text-slate-400">
                <li>1. Search & score candidate videos</li>
                <li>2. Clip top 5 segments with transitions</li>
                <li>3. Optional upload via YouTube Data API</li>
              </ul>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="grid gap-8 rounded-3xl border border-slate-800 bg-slate-900/80 p-8 shadow-lg lg:grid-cols-[2fr,1fr]"
        >
          <div className="space-y-6">
            <div>
              <label className="text-sm font-medium text-slate-200" htmlFor="query">
                Niche focus
              </label>
              <input
                id="query"
                className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-3 text-sm text-slate-100 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/30"
                value={form.query}
                onChange={(event) => setForm((prev) => ({ ...prev, query: event.target.value }))}
                placeholder="eg. Top AI productivity tools"
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-sm font-medium text-slate-200" htmlFor="nicheLabel">
                  Branding label
                </label>
                <input
                  id="nicheLabel"
                  className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-3 text-sm text-slate-100 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/30"
                  value={form.nicheLabel}
                  onChange={(event) => setForm((prev) => ({ ...prev, nicheLabel: event.target.value }))}
                  placeholder="Used for metadata & overlays"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-200" htmlFor="regionCode">
                  Region code (optional)
                </label>
                <input
                  id="regionCode"
                  maxLength={2}
                  className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-3 text-sm uppercase tracking-[0.3em] text-slate-100 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/30"
                  value={form.regionCode}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, regionCode: event.target.value.toUpperCase() }))
                  }
                  placeholder="US"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="text-sm font-medium text-slate-200" htmlFor="targetCount">
                  Rankings
                </label>
                <input
                  id="targetCount"
                  type="number"
                  min={1}
                  max={10}
                  className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-3 text-sm text-slate-100 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/30"
                  value={form.targetCount}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, targetCount: Number(event.target.value) }))
                  }
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-200" htmlFor="clipSeconds">
                  Clip seconds
                </label>
                <input
                  id="clipSeconds"
                  type="number"
                  min={5}
                  max={120}
                  className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-3 text-sm text-slate-100 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/30"
                  value={form.clipSeconds}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, clipSeconds: Number(event.target.value) }))
                  }
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-200" htmlFor="cardSeconds">
                  Card seconds
                </label>
                <input
                  id="cardSeconds"
                  type="number"
                  min={1}
                  max={12}
                  className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-3 text-sm text-slate-100 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/30"
                  value={form.cardSeconds}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, cardSeconds: Number(event.target.value) }))
                  }
                />
              </div>
            </div>

            <div>
              <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-slate-800 bg-slate-950/80 px-6 py-4">
                <div>
                  <span className="font-medium text-slate-100">Include rank cards</span>
                  <p className="text-xs text-slate-400">
                    Adds branded intro slides before each clip with the rank and title.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={form.includeCards}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, includeCards: event.target.checked }))
                  }
                  className="h-5 w-5 rounded border border-slate-700 bg-slate-900"
                />
              </label>
            </div>

            <div>
              <label className="text-sm font-medium text-slate-200" htmlFor="tags">
                Metadata tags (comma separated)
              </label>
              <input
                id="tags"
                className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-3 text-sm text-slate-100 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/30"
                value={form.tags}
                onChange={(event) => setForm((prev) => ({ ...prev, tags: event.target.value }))}
              />
            </div>

            <div className="flex flex-wrap gap-4">
              <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-slate-800 bg-slate-950/80 px-5 py-3 text-sm">
                <input
                  type="checkbox"
                  checked={form.uploadToYouTube}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, uploadToYouTube: event.target.checked }))
                  }
                  className="h-4 w-4 rounded border border-slate-700 bg-slate-900"
                />
                <span className="text-slate-200">Upload directly to YouTube</span>
              </label>

              <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-slate-800 bg-slate-950/80 px-5 py-3 text-sm">
                <input
                  type="checkbox"
                  checked={form.keepArtifacts}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, keepArtifacts: event.target.checked }))
                  }
                  className="h-4 w-4 rounded border border-slate-700 bg-slate-900"
                />
                <span className="text-slate-200">Keep raw clip artifacts</span>
              </label>
            </div>

            {form.uploadToYouTube && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-sm font-medium text-slate-200" htmlFor="privacyStatus">
                    Privacy status
                  </label>
                  <select
                    id="privacyStatus"
                    value={form.privacyStatus}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        privacyStatus: event.target.value as FormState["privacyStatus"],
                      }))
                    }
                    className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-3 text-sm text-slate-100 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/30"
                  >
                    <option value="public">Public</option>
                    <option value="unlisted">Unlisted</option>
                    <option value="private">Private</option>
                  </select>
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-rose-500/50 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
                {error}
              </div>
            )}

            <button
              disabled={isSubmitting}
              className="group flex items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-sky-500 to-indigo-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-sky-900/40 transition hover:from-sky-400 hover:to-indigo-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Launching pipeline…" : "Run Autopilot"}
            </button>
          </div>

          <aside className="flex flex-col gap-6 rounded-2xl border border-slate-800 bg-slate-950/80 p-6 text-sm">
            <div>
              <h2 className="text-lg font-semibold text-slate-100">Pipeline status</h2>
              <p className="mt-1 text-xs text-slate-400">
                After launching, the autopilot agent will orchestrate video discovery, clipping, and merging.
              </p>
            </div>

            <div className="space-y-3 overflow-y-auto rounded-xl border border-slate-800 bg-slate-900/70 p-4">
              {job?.logs?.length ? (
                job.logs.map((log) => (
                  <div key={log.id} className="text-xs text-slate-400">
                    <span className="mr-2 text-slate-500">{formatTimestamp(log.timestamp)}</span>
                    <span className={`${levelColor(log.level)} font-medium`}>{log.message}</span>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-500">Logs will appear here once the pipeline starts.</p>
              )}
            </div>

            {job && (
              <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase tracking-[0.3em] text-slate-500">Status</span>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      job.status === "succeeded"
                        ? "bg-emerald-500/10 text-emerald-400"
                        : job.status === "failed"
                        ? "bg-rose-500/10 text-rose-400"
                        : "bg-sky-500/10 text-sky-400"
                    }`}
                  >
                    {job.status.toUpperCase()}
                  </span>
                </div>

                {job.error && (
                  <p className="text-xs text-rose-300">{job.error}</p>
                )}

                {job.result?.uploadUrl && (
                  <a
                    href={job.result.uploadUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-xs font-semibold text-sky-200 hover:border-sky-400/50"
                  >
                    View on YouTube
                  </a>
                )}

                {job.result?.finalVideoPath && (
                  <a
                    href={`/api/jobs/${job.id}/download`}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-sky-400/50"
                  >
                    Download final video
                  </a>
                )}

                {rankedVideos.length > 0 && (
                  <div className="mt-2 space-y-2 border-t border-slate-800 pt-3 text-xs">
                    <p className="font-medium text-slate-300">Source ranking</p>
                    <ul className="space-y-2">
                      {rankedVideos.map((video, index) => (
                        <li key={video.id} className="flex items-center justify-between gap-2 text-slate-400">
                          <span className="font-semibold text-slate-200">#{index + 1}</span>
                          <span className="flex-1 truncate px-2">{video.title}</span>
                          <span className="text-right text-[10px] text-slate-500">
                            {new Intl.NumberFormat().format(video.statistics.viewCount)} views
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </aside>
        </form>
      </div>
    </main>
  );
}
