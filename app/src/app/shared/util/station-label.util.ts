import type { BadItem } from '../services/interfaces/bad-item.interface';

export type StationLabel = { title: string; place: string };

// Words that describe a facility without naming it: «Schwimmerbecken (50m)», «Hallen- und Freibad».
const genericWord =
  /^(\p{L}*(becken|bassin|pool)|(schwimm|parkschwimm|frei|hallen|strand|see|park|dorf|sonnen|sprudel)?bad|schwimm(er)?|nichtschwimmer|sprung|sprungbucht|erlebnis|frei|hallen|strand|see|badi|badesee|und|m|meter)$/iu;

function isGeneric(name: string): boolean {
  return name
    .split(/[^\p{L}]+/u)
    .filter(Boolean)
    .every((word) => genericWord.test(word));
}

/**
 * Names a station by its most telling part. Many stations are just called «Schwimmbad» and «Schwimmbecken»;
 * those go by their town instead. The remaining parts form the second line.
 */
export function stationLabel(
  item: Pick<BadItem, 'bad' | 'becken' | 'ort'>,
): StationLabel {
  const bad = item.bad.trim();
  const becken = item.becken.trim();
  const ort = item.ort.trim();

  let title = ort || bad;
  if (!isGeneric(bad)) title = bad;
  if (!isGeneric(becken)) title = becken;

  const parts = [ort, bad, becken].filter(
    (part, index, all) =>
      part && !title.includes(part) && all.indexOf(part) === index,
  );
  // «Bern · Stadt Bern» says the same thing twice.
  const place = parts.filter(
    (part) => !parts.some((other) => other !== part && part.includes(other)),
  );
  return { title, place: place.join(' · ') };
}
