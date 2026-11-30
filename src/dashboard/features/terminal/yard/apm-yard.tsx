'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three-r128';
import './apm-yard.css';
import { APM_YARD_MARKUP } from './apm-yard-markup';
import {
  mountApmYard,
  type ApmYardHandle,
  type YardContainer,
  type YardTruck,
} from './apm-yard-scene';

/**
 * APM terminal yard in 3D (Three.js). Fills its parent; give the parent a height.
 * In live mode the demo simulation is off: only `trucks` are drawn (inside: parked in the yard;
 * inbound: queued at the gate) and the demo panels are hidden so the page can show real ones.
 */
export default function ApmYard({
  className = '',
  live = false,
  trucks,
  containers,
  selectedJobId = null,
  focusContainer = null,
  onSelectTruck,
}: {
  className?: string;
  live?: boolean;
  trucks?: YardTruck[];
  containers?: YardContainer[];
  selectedJobId?: string | null;
  /** Fly to and select this job's container (a new object re-focuses the same job). */
  focusContainer?: { jobId: string } | null;
  onSelectTruck?: (jobId: string | null) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const handleRef = useRef<ApmYardHandle | null>(null);
  const onSelectRef = useRef(onSelectTruck);
  useEffect(() => {
    onSelectRef.current = onSelectTruck;
  }, [onSelectTruck]);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    root.innerHTML = APM_YARD_MARKUP;
    const handle = mountApmYard(root, THREE, {
      assetBase: '/terminal-maps/apm/',
      live,
      onSelect: (jobId) => onSelectRef.current?.(jobId),
    });
    handleRef.current = handle;
    return () => {
      handle.destroy();
      handleRef.current = null;
      root.innerHTML = '';
    };
  }, [live]);

  useEffect(() => {
    if (live && trucks) handleRef.current?.yard?.setRealTrucks?.(trucks);
  }, [live, trucks]);

  // A searched container that was not placed yet (data still loading): focus it once it is.
  const pendingFocusRef = useRef<string | null>(null);

  useEffect(() => {
    const yard = handleRef.current?.yard;
    if (!live || !containers || !yard) return;
    yard.setRealContainers?.(containers);
    const pending = pendingFocusRef.current;
    if (pending && yard.selectContainer?.(pending)) pendingFocusRef.current = null;
  }, [live, containers]);

  useEffect(() => {
    if (live) handleRef.current?.yard?.selectTruck?.(selectedJobId);
  }, [live, selectedJobId]);

  useEffect(() => {
    if (!live || !focusContainer) return;
    const found = handleRef.current?.yard?.selectContainer?.(focusContainer.jobId);
    pendingFocusRef.current = found ? null : focusContainer.jobId;
  }, [live, focusContainer]);

  return <div ref={ref} className={`apm-yard ${live ? 'live' : ''} ${className}`} />;
}
