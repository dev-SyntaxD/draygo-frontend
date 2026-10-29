"use client";
import { useEffect } from "react";

// Reveals .mk-reveal elements as they scroll into view, including ones mounted later
// (filtered lists, tabs). Styles live in globals.css under "Marketing motion".
export default function MarketingMotion() {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("mk-js");
    if (!("IntersectionObserver" in window)) {
      document.querySelectorAll(".mk-reveal").forEach((el) => el.classList.add("is-in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
      }),
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );
    const watch = (scope: ParentNode) => scope.querySelectorAll(".mk-reveal:not(.is-in)").forEach((el) => io.observe(el));
    watch(document);
    const mo = new MutationObserver((muts) => muts.forEach((m) => m.addedNodes.forEach((n) => {
      if (!(n instanceof HTMLElement)) return;
      if (n.matches(".mk-reveal:not(.is-in)")) io.observe(n);
      watch(n);
    })));
    mo.observe(document.body, { childList: true, subtree: true });
    return () => { io.disconnect(); mo.disconnect(); };
  }, []);
  return null;
}
