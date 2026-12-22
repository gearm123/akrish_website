"use client";

import { useState } from "react";
import type { KitCardData } from "@/lib/view";
import type { KitCardLabels } from "./KitCard";
import { KitGrid } from "./KitGrid";

type Tab = { id: string; name: string; kits: KitCardData[] };

export function FeaturedTabs({ tabs, label, labels }: { tabs: Tab[]; label: string; labels: KitCardLabels }) {
  const [active, setActive] = useState(tabs[0]?.id);

  function onKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    // In RTL the next tab is to the left.
    const forward = getComputedStyle(e.currentTarget).direction === "rtl" ? "ArrowLeft" : "ArrowRight";
    const index = tabs.findIndex((t) => t.id === active);
    const next = tabs[(index + (e.key === forward ? 1 : -1) + tabs.length) % tabs.length];
    setActive(next.id);
    document.getElementById(`tab-${next.id}`)?.focus();
  }

  return (
    <>
      <div role="tablist" aria-label={label} onKeyDown={onKeyDown} className="mb-6 flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            id={`tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={tab.id === active}
            aria-controls={`panel-${tab.id}`}
            tabIndex={tab.id === active ? 0 : -1}
            onClick={() => setActive(tab.id)}
            className="rounded-full border border-field px-4 py-2 font-bold aria-selected:border-paper aria-selected:bg-paper aria-selected:text-ink"
          >
            {tab.name}
          </button>
        ))}
      </div>
      {/* All panels are server-rendered so every kit link is in the HTML. */}
      {tabs.map((tab) => (
        <div key={tab.id} id={`panel-${tab.id}`} role="tabpanel" aria-labelledby={`tab-${tab.id}`} hidden={tab.id !== active}>
          <KitGrid kits={tab.kits} labels={labels} />
        </div>
      ))}
    </>
  );
}
