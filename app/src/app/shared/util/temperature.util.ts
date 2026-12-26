/** The one way measured temperatures are written: «8.0°». */
export function formatTemperature(temperature: number): string {
  return `${temperature.toFixed(1)}°`;
}

/** «8.0°» for equal values, otherwise «7.4–8.0°». */
export function formatTemperatureRange(low: number, high: number): string {
  return low === high ? formatTemperature(low) : `${low.toFixed(1)}–${formatTemperature(high)}`;
}
