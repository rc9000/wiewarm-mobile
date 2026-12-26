import { waterKind, waterProp, waterWarmth } from './water-kind.util';

describe('waterKind', () => {
  const cases: [string, string, string][] = [
    ['Aare', 'Aare', 'river'],
    ['Aare Marzili', 'Stadt Bern', 'river'],
    ['Flussbad Schwäbis (Aare)', 'Badebetriebe Thun', 'river'],
    ['Mülibach', 'Mülibach', 'river'],
    ['Bodensee', 'Strandbad Buchhorn', 'lake'],
    ['Strandbad Thun (See)', 'Badebetriebe Thun', 'lake'],
    ['Mythenquai', 'Zürichsee', 'lake'],
    ['Mannenweier', 'Gemeinschaftsbad Dreilinden Mannenweier', 'lake'],
    ['Strandbad Thun (50m)', 'Badebetriebe Thun', 'pool'],
    ['Schwimmbecken (50m)', 'Lido di Lugano', 'pool'],
    ['Ka-We-De', 'Stadtberner Bäder', 'pool'],
  ];

  for (const [basin, bath, kind] of cases) {
    it(`shows a ${kind} for ${basin}, ${bath}`, () => {
      expect(waterKind(basin, bath)).toBe(kind as ReturnType<typeof waterKind>);
    });
  }
});

describe('waterProp', () => {
  const cases: [string, string, ReturnType<typeof waterProp>][] = [
    ['Aare Marzili', 'Stadt Bern', 'swimmer'],
    ['Reuss', 'Reuss', 'swimmer'],
    ['Rhein', 'Rhein', 'buoy'],
    ['Mülibach', 'Mülibach', null],
    ['Inn', 'Inn', null],
    ['Mythenquai', 'Zürichsee', 'buoy'],
    ['Schwimmbecken (50m)', 'Lido di Lugano', 'lane'],
  ];

  for (const [basin, bath, prop] of cases) {
    it(`puts ${prop ?? 'nothing'} into ${basin}, ${bath}`, () => {
      expect(waterProp(basin, bath)).toBe(prop);
    });
  }
});

describe('waterWarmth', () => {
  it('goes from cold to warm and stays within 0 and 1', () => {
    expect([2, 5, 15, 25, 33].map(waterWarmth)).toEqual([0, 0, 0.5, 1, 1]);
  });
});
