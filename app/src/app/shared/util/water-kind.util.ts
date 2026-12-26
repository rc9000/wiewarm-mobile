export type WaterKind = 'river' | 'lake' | 'pool';

const riverNames = /(^|[^a-zäöü])(aare|reuss|rhein|rhone|rhône|inn|emme|gürbe|limmat|sihl|thur|saane|ticino|birs|giesse|fluss)([^a-zäöü]|$)|bach([^a-zäöü]|$)|fluss/;
const poolNames = /becken|bassin|hallenbad|freibad|innenpool|aussenpool|\d+\s*-?\s*m(eter)?([^a-zäöü]|$)/;
const lakeNames = /see([^a-zäöü]|$)|seebad|strandbad|seeli([^a-zäöü]|$)|lago|weih?er/;

/**
 * Picks the water shown for a station. The list API has no basin type, so the basin's name decides and,
 * if that says nothing («Mythenquai»), the name of the bath («Zürichsee»). Unknown stations are pools,
 * by far the most common kind.
 */
export function waterKind(basin: string, bath: string): WaterKind {
  return kindFromName(basin) ?? kindFromName(bath) ?? 'pool';
}

/** 0 for cold (5 °C and below), 1 for warm water (25 °C and above). */
export function waterWarmth(temperature: number): number {
  return Math.min(1, Math.max(0, (temperature - 5) / 20));
}

function kindFromName(value: string): WaterKind | null {
  const name = value.toLocaleLowerCase('de-CH');
  if (poolNames.test(name)) return 'pool';
  if (riverNames.test(name)) return 'river';
  return lakeNames.test(name) ? 'lake' : null;
}
