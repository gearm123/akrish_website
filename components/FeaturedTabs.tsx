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
      <div role="tablist" aria-label={label} onKeyDown={onKeyDown} className="no-scrollbar mb-4 flex overflow-x-auto border-b border-paper lg:flex-wrap">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            id={`tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={tab.id === active}
            aria-controls={`panel-${tab.id}`}
            tabIndex={tab.id === active ? 0 : -1}
            onClick={(e) => {
              setActive(tab.id);
              // A tab half off the edge of the row comes fully into view.
              e.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" });
            }}
            className="label-caps shrink-0 whitespace-nowrap px-4 py-3 text-muted hover:text-paper focus-visible:-outline-offset-3 aria-selected:bg-paper aria-selected:text-ink aria-selected:[clip-path:polygon(0_0,calc(100%-0.6rem)_0,100%_0.6rem,100%_100%,0_100%)]"
          >
            {tab.name}
          </button>
        ))}
      </div>
      {/* All panels are server-rendered so every kit link is in the HTML. */}
      {tabs.map((tab) => (
        <div key={tab.id} id={`panel-${tab.id}`} role="tabpanel" aria-labelledby={`tab-${tab.id}`} hidden={tab.id !== active}>
          <KitGrid kits={tab.kits} labels={labels} row />
        </div>
      ))}
    </>
  );
}
