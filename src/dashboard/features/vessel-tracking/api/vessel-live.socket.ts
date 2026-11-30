'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { API_BASE_URL } from '@/dashboard/lib/api/config';
import { tokenStore } from '@/dashboard/lib/auth/token-store';
import { refreshAccessToken } from '@/dashboard/lib/auth/refresh';
import type { TrackedVessel, VesselDetail } from './vessel-tracking.api';

/** Must match the API's VesselTrackingGateway. */
const NAMESPACE = '/vessels';
const EVENTS = {
  SUBSCRIBE: 'vessels:subscribe',
  UNSUBSCRIBE: 'vessels:unsubscribe',
  POSITION: 'vessel:position',
  UPDATED: 'vessel:updated',
} as const;
const MAX_AUTH_RETRIES = 3;
/** Keep the live track in the cache bounded. */
const MAX_TRACK_POINTS = 1500;

export interface VesselPositionPush {
  id: string;
  latitude: number;
  longitude: number;
  speed: number | null;
  course: number | null;
  heading: number | null;
  navStatus: number | null;
  navStatusLabel: string | null;
  at: string;
}

/** Same origin rules as the support chat socket (NEXT_PUBLIC_SOCKET_URL, API origin, page). */
function socketOrigin(): string {
  const explicit = process.env.NEXT_PUBLIC_SOCKET_URL;
  if (explicit) return explicit.replace(/\/$/, '');
  if (API_BASE_URL && /^https?:\/\//i.test(API_BASE_URL)) {
    try {
      return new URL(API_BASE_URL).origin;
    } catch {
      // fall through
    }
  }
  return typeof window !== 'undefined' ? window.location.origin : '';
}

const patchVessel = <T extends TrackedVessel>(v: T, p: VesselPositionPush): T => ({
  ...v,
  latitude: p.latitude,
  longitude: p.longitude,
  speed: p.speed,
  course: p.course,
  heading: p.heading,
  navStatus: p.navStatus ?? v.navStatus,
  navStatusLabel: p.navStatusLabel ?? v.navStatusLabel,
  lastPositionAt: p.at,
  live: true,
});

/** Writes one live position into every cached view of that vessel. */
export function applyVesselPosition(qc: QueryClient, p: VesselPositionPush): void {
  qc.setQueriesData<TrackedVessel[]>(
    { queryKey: ['vessel-tracking', 'list'] },
    (list) =>
      list?.some((v) => v.id === p.id)
        ? list.map((v) => (v.id === p.id ? patchVessel(v, p) : v))
        : list,
  );
  qc.setQueriesData<VesselDetail>(
    { queryKey: ['vessel-tracking', 'detail', p.id] },
    (d) => {
      if (!d) return d;
      const last = d.track[d.track.length - 1];
      const track =
        last && last.at === p.at
          ? d.track
          : [
              ...d.track,
              {
                latitude: p.latitude,
                longitude: p.longitude,
                speed: p.speed,
                at: p.at,
              },
            ].slice(-MAX_TRACK_POINTS);
      return { ...patchVessel(d, p), track };
    },
  );
  // Container Tracking: the vessel carrying a followed container.
  type CtPosition = {
    latitude: number;
    longitude: number;
    speed: number | null;
    course: number | null;
    at: string | null;
  };
  type CtWatch = { vessel: { id: string } | null; position: CtPosition | null };
  const position: CtPosition = {
    latitude: p.latitude,
    longitude: p.longitude,
    speed: p.speed,
    course: p.course,
    at: p.at,
  };
  qc.setQueriesData<CtWatch[]>({ queryKey: ['container-tracking', 'list'] }, (list) =>
    list?.some((w) => w.vessel?.id === p.id)
      ? list.map((w) => (w.vessel?.id === p.id ? { ...w, position } : w))
      : list,
  );
  qc.setQueriesData<
    CtWatch & {
      liveIssue: string | null;
      live: {
        live: boolean;
        heading: number | null;
        navStatusLabel: string | null;
        track: Array<{ latitude: number; longitude: number; at: string }>;
      } | null;
    }
  >({ queryKey: ['container-tracking', 'detail'] }, (d) => {
    if (!d || d.vessel?.id !== p.id) return d;
    const track = d.live?.track ?? [];
    const last = track[track.length - 1];
    return {
      ...d,
      position,
      liveIssue: null,
      live: d.live
        ? {
            ...d.live,
            live: true,
            heading: p.heading,
            navStatusLabel: p.navStatusLabel ?? d.live.navStatusLabel,
            track:
              last && last.at === p.at
                ? track
                : [
                    ...track,
                    { latitude: p.latitude, longitude: p.longitude, at: p.at },
                  ].slice(-MAX_TRACK_POINTS),
          }
        : d.live,
    };
  });
  // Terminal tracking pages list vessels at their berths.
  qc.setQueriesData<{ vessels: Array<Record<string, unknown> & { id: string }> }>(
    { queryKey: ['terminal', 'live'] },
    (live) =>
      live?.vessels?.some((v) => v.id === p.id)
        ? {
            ...live,
            vessels: live.vessels.map((v) =>
              v.id === p.id
                ? {
                    ...v,
                    lat: p.latitude,
                    lng: p.longitude,
                    speed: p.speed,
                    heading: p.heading,
                    navStatusLabel: p.navStatusLabel ?? v.navStatusLabel,
                    lastPositionAt: p.at,
                  }
                : v,
            ),
          }
        : live,
  );
}

/**
 * Live AIS positions over Socket.IO for these vessels: every push updates the cached list,
 * detail (and its track) and terminal views in place, so maps move without polling. Returns
 * whether the socket is connected.
 */
export function useVesselLiveSocket(vesselIds: readonly string[]): boolean {
  const queryClient = useQueryClient();
  const socketRef = useRef<Socket | null>(null);
  const subscribedRef = useRef<Set<string>>(new Set());
  const [connected, setConnected] = useState(false);
  // Stable key so a new array with the same ids does not resubscribe.
  const key = useMemo(() => [...new Set(vesselIds)].sort().join(','), [vesselIds]);
  const wantedRef = useRef<string[]>([]);

  useEffect(() => {
    const origin = socketOrigin();
    if (!origin || !tokenStore.getAccessToken()) return;
    const socket = io(`${origin}${NAMESPACE}`, {
      auth: (cb) => cb({ token: tokenStore.getAccessToken() }),
      transports: ['websocket', 'polling'],
      withCredentials: true,
    });
    socketRef.current = socket;
    let disposed = false;
    let authRetries = 0;

    const reconnectWithFreshToken = async () => {
      if (disposed || authRetries >= MAX_AUTH_RETRIES) return;
      authRetries += 1;
      try {
        await refreshAccessToken(tokenStore.getAccessToken());
      } catch {
        return;
      }
      if (!disposed && !socket.connected) socket.connect();
    };

    socket.on('connect', () => {
      authRetries = 0;
      setConnected(true);
      // Rooms are per connection: subscribe again after every (re)connect.
      subscribedRef.current = new Set(wantedRef.current);
      if (wantedRef.current.length)
        socket.emit(EVENTS.SUBSCRIBE, { ids: wantedRef.current });
    });
    socket.on('disconnect', (reason) => {
      setConnected(false);
      if (reason === 'io server disconnect') void reconnectWithFreshToken();
    });
    socket.on('connect_error', () => {
      setConnected(false);
      if (!socket.active) void reconnectWithFreshToken();
    });
    socket.on(EVENTS.POSITION, (p: VesselPositionPush) => {
      if (p?.id) applyVesselPosition(queryClient, p);
    });
    socket.on(EVENTS.UPDATED, (e: { id?: string }) => {
      if (e?.id)
        void queryClient.invalidateQueries({
          queryKey: ['vessel-tracking', 'detail', e.id],
        });
    });
    const unsubscribeTokens = tokenStore.subscribe((message) => {
      if (message.type === 'tokens' && !socket.connected && !disposed) socket.connect();
    });

    return () => {
      disposed = true;
      unsubscribeTokens();
      socket.disconnect();
      socketRef.current = null;
      subscribedRef.current = new Set();
    };
  }, [queryClient]);

  // Follow the ids on screen: subscribe new ones, drop the ones that left.
  useEffect(() => {
    const ids = key ? key.split(',') : [];
    wantedRef.current = ids;
    const socket = socketRef.current;
    if (!socket?.connected) return;
    const current = subscribedRef.current;
    const add = ids.filter((id) => !current.has(id));
    const drop = [...current].filter((id) => !ids.includes(id));
    if (add.length) socket.emit(EVENTS.SUBSCRIBE, { ids: add });
    if (drop.length) socket.emit(EVENTS.UNSUBSCRIBE, { ids: drop });
    subscribedRef.current = new Set(ids);
  }, [key]);

  return connected;
}
