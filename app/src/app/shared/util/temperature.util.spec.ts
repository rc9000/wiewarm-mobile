import { formatTemperature, formatTemperatureRange } from './temperature.util';

describe('formatTemperature', () => {
  it('shows one decimal, also for whole numbers', () => {
    expect(formatTemperature(8)).toBe('8.0°');
    expect(formatTemperature(7.44)).toBe('7.4°');
  });
});

describe('formatTemperatureRange', () => {
  it('shows a range only for different values', () => {
    expect(formatTemperatureRange(8, 8)).toBe('8.0°');
    expect(formatTemperatureRange(7.4, 8)).toBe('7.4–8.0°');
  });
});
