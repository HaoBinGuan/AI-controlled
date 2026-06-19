export const NUMERIC_BOUNDS = {
  percent: { min: 0, max: 100 },
  strategicValue: { min: 1, max: 5 },
  time: { min: 0, max: 9999 },
  computeMax: { min: 100, max: 2000 },
} as const;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function clampPercent(value: number): number {
  return clamp(value, NUMERIC_BOUNDS.percent.min, NUMERIC_BOUNDS.percent.max);
}

export function clampStrategicValue(value: number): number {
  return clamp(
    value,
    NUMERIC_BOUNDS.strategicValue.min,
    NUMERIC_BOUNDS.strategicValue.max,
  );
}

export function clampTime(value: number): number {
  return clamp(value, NUMERIC_BOUNDS.time.min, NUMERIC_BOUNDS.time.max);
}

export function clampComputeMax(value: number): number {
  return clamp(value, NUMERIC_BOUNDS.computeMax.min, NUMERIC_BOUNDS.computeMax.max);
}
