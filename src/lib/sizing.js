/** Planning assumptions shared by the home page estimator and Technical Guidance. */
export const SUN_HOURS = 4.5
export const SYSTEM_EFFICIENCY = 0.75
export const OVERNIGHT_SHARE = 0.6
export const LITHIUM_DEPTH = 0.8
export const PANEL_WATTS = 550

/** Rough system size for a daily usage in kWh. A site assessment sets the real design. */
export function estimateSystem(dailyKwh) {
  const panelKw = dailyKwh / (SUN_HOURS * SYSTEM_EFFICIENCY)
  return {
    panelKw,
    panelCount: Math.ceil((panelKw * 1000) / PANEL_WATTS),
    batteryKwh: (dailyKwh * OVERNIGHT_SHARE) / LITHIUM_DEPTH,
  }
}
