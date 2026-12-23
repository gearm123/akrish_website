"use client";

import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void) {
  window.addEventListener("load", onChange);
  return () => window.removeEventListener("load", onChange);
}

/** True once the page and its own pictures have loaded: the time to fetch ones not yet shown. */
export const useLoaded = () => useSyncExternalStore(subscribe, () => document.readyState === "complete", () => false);
