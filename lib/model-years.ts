import type { Kit, Model } from "./types";

type Years = NonNullable<Model["years"]>;

/** Ranges that overlap or follow on, as one. */
function joinYears(ranges: Years): Years {
  const joined: Years = [];
  for (const [from, to] of [...ranges].sort((a, b) => a[0] - b[0])) {
    const last = joined[joined.length - 1];
    if (!last || (last[1] !== undefined && from > last[1] + 1)) joined.push(to === undefined ? [from] : [from, to]);
    else if (last[1] !== undefined) joined[joined.length - 1] = to === undefined ? [last[0]] : [last[0], Math.max(last[1], to)];
  }
  return joined;
}

/**
 * The models with their years, which come only from their sets and factory-match sets. One set
 * without years means the model's are not known.
 */
export function datedModels(models: Model[], kits: Kit[]): Model[] {
  return models.map((model) => {
    const sets = kits.filter((kit) => (kit.type === "set" || kit.type === "oem") && !kit.general && kit.modelIds.includes(model.id));
    const years = sets.every((kit) => kit.years) ? joinYears(sets.flatMap((kit) => kit.years!)) : [];
    return years.length ? { ...model, years } : model;
  });
}
