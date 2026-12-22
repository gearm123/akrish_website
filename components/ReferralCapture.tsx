"use client";

import { useEffect } from "react";
import { captureReferrer } from "@/lib/referral";

export function ReferralCapture() {
  useEffect(() => captureReferrer(window.location.search), []);
  return null;
}
