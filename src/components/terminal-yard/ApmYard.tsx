"use client";
// 3D APM terminal yard (Three.js) in its demo mode: simulated trucks, cranes and containers.
// Scene, markup and CSS are copied from the Draygo dashboard
// (draygo-mono-repo/apps/dashboard/src/features/terminal/yard); keep them in sync from there.
import { useEffect, useRef } from "react";
import * as THREE from "three";
import "./apm-yard.css";
import { APM_YARD_MARKUP } from "./apm-yard-markup";
import { mountApmYard, type ApmYardHandle } from "./apm-yard-scene";
import { asset } from "@/lib/site";

/** Fills its parent: give the parent a height. */
export default function ApmYard({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    root.innerHTML = APM_YARD_MARKUP;
    let handle: ApmYardHandle | null = mountApmYard(root, THREE, {
      assetBase: asset("/terminal-maps/apm/"),
      live: false,
    });
    return () => {
      handle?.destroy();
      handle = null;
      root.innerHTML = "";
    };
  }, []);

  return <div ref={ref} className={`apm-yard ${className}`} />;
}
