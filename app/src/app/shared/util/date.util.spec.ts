import { toTimestamp } from './date.util';

describe('toTimestamp', () => {
  const primary = '2026-07-01 12:00:00';
  const fallback = '2026-06-01 12:00:00';

  it('bevorzugt das primäre Datum', () => {
    expect(toTimestamp(primary, fallback)).toBe(new Date('2026-07-01T12:00:00').getTime());
  });

  it('nutzt das Ersatzdatum, wenn das primäre fehlt oder ungültig ist', () => {
    const expected = new Date('2026-06-01T12:00:00').getTime();
    expect(toTimestamp(null, fallback)).toBe(expected);
    expect(toTimestamp('', fallback)).toBe(expected);
    expect(toTimestamp('ungültig', fallback)).toBe(expected);
  });

  it('liefert 0 ohne gültiges Datum', () => {
    expect(toTimestamp(null, undefined)).toBe(0);
  });
});
