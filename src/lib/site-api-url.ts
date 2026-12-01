// The draygo.net site API (server/site-api.mjs): same origin in production (nginx forwards /svc),
// or NEXT_PUBLIC_SITE_API_URL in development (e.g. http://localhost:3022/svc).
export const SITE_API_URL = (process.env.NEXT_PUBLIC_SITE_API_URL || "/svc").replace(/\/+$/, "");

/** Draygo API paths the site API serves to visitors who are not signed in. */
const GUEST_PATHS = [
  /^\/terminal-type(\?|$)/,
  /^\/container-type(\?|$)/,
  /^\/terminal(\?|\/|$)/,
  /^\/vessel-tracking\//,
  /^\/container-tracking(\?|\/|$)/,
  /^\/geo\/autocomplete(\?|$)/,
  /^\/quote-calculator\/calculate-quote(\?|$)/,
];

export const isGuestPath = (path: string) => GUEST_PATHS.some((re) => re.test(path));
