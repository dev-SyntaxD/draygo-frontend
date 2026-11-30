"use client";
// One load board job, in the Draygo dashboard's job tracking design (timeline, driver position,
// live status, trip progress, job details and the route map). No prices.
// Anyone can open it from the load board: the job comes from the public board list. Signed-in
// visitors also get the job's live tracking where the API allows it (the job's own parties).
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { PageShell } from "@/components/marketing/Sections";
import { D, DashFrame } from "@/components/tracking/dash";
import { useAuth } from "@/components/auth";
import { findBoardJob, type BoardJob } from "@/lib/load-board-api";
import type { JobDetail } from "@/dashboard/features/container-jobs/api/container-jobs.api";

const JobTrackingApp = dynamic(() => import("@/dashboard/job-tracking-app"), {
  ssr: false,
  loading: () => <div className="grid min-h-[60vh] place-items-center text-sm text-white/60">Loading job…</div>,
});

/** The board's job as the tracking screen's job shape (no price fields are passed on). */
function fromBoard(j: BoardJob): JobDetail {
  return {
    id: String(j.id),
    jobNumber: j.jobNumber,
    status: j.status ? { value: j.status.value, label: j.status.label, color: j.status.color } : undefined,
    statusPlace: j.statusPlace ?? j.status?.value,
    createdAt: j.createdAt,
    updatedAt: j.updatedAt ?? null,
    pickupAddress: j.pickupAddress,
    pickupDate: j.pickupDate,
    pickupTime: j.pickupTime,
    dropoffCity: j.dropoffCity,
    dropoffState: j.dropoffState,
    dropoffDate: j.dropoffDate,
    dropoffTime: j.dropoffTime,
    distance: j.distance,
    loadType: j.loadType,
    jobType: j.jobType,
    jobStatus: j.jobStatus,
    tripType: j.tripType,
    grossWeight: j.grossWeight,
    originCoords: j.originCoords,
    destinationCoords: j.destinationCoords,
  };
}

function JobPage() {
  const { ready, signedIn } = useAuth();
  // undefined: not read yet.
  const [id, setId] = useState<string | null | undefined>(undefined);
  // undefined: looking it up; null: not on the board.
  const [boardJob, setBoardJob] = useState<JobDetail | null | undefined>(undefined);

  useEffect(() => {
    const v = new URLSearchParams(window.location.search).get("id")?.trim();
    setId(v && /^\d+$/.test(v) ? v : null);
  }, []);

  useEffect(() => {
    if (!id) return;
    const ctrl = new AbortController();
    findBoardJob(id, ctrl.signal)
      .then((j) => setBoardJob(j ? fromBoard(j) : null))
      .catch(() => { if (!ctrl.signal.aborted) setBoardJob(null); });
    return () => ctrl.abort();
  }, [id]);

  if (id === null) {
    return (
      <DashFrame>
        <div className="space-y-2 p-6 text-sm">
          <p>This link has no job number.</p>
          <a href="/load-board/" className="underline" style={{ color: D.mutedText }}>← Back to the load board</a>
        </div>
      </DashFrame>
    );
  }
  // Wait for the session and the board lookup; a signed-in visitor can still see a job that left
  // the board (the API decides what they may read).
  if (!id || !ready || boardJob === undefined) {
    return <DashFrame><p className="p-6 text-sm" style={{ color: D.mutedText }}>Loading job…</p></DashFrame>;
  }
  if (boardJob === null && !signedIn) {
    return (
      <DashFrame>
        <div className="space-y-2 p-6 text-sm">
          <p>Job #{id} is not on the load board any more.</p>
          <a href="/load-board/" className="underline" style={{ color: D.mutedText }}>← Back to the load board</a>
        </div>
      </DashFrame>
    );
  }
  return <JobTrackingApp jobId={id} boardJob={boardJob} signedIn={signedIn} />;
}

export default function LoadBoardJobPage() {
  return (
    <PageShell>
      <JobPage />
    </PageShell>
  );
}
