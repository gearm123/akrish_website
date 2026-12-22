"use client";

import { useEffect } from "react";
import { updateCart } from "@/lib/cart-store";

/** Empties the cart once, right after a real order, not on later visits to the address. */
export function OrderPlaced({ orderId }: { orderId: string }) {
  useEffect(() => {
    try {
      if (window.sessionStorage.getItem("akrish-placed") !== orderId) return;
      window.sessionStorage.removeItem("akrish-placed");
    } catch {
      return;
    }
    updateCart(() => []);
  }, [orderId]);
  return null;
}
