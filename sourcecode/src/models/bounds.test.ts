import { describe, expect, it } from 'vitest';
import {
  clamp,
  clampComputeMax,
  clampPercent,
  clampStrategicValue,
  clampTime,
} from './bounds';

describe('bounds', () => {
  it('clamps percent values to 0-100', () => {
    expect(clampPercent(-5)).toBe(0);
    expect(clampPercent(50)).toBe(50);
    expect(clampPercent(150)).toBe(100);
  });

  it('clamps strategic value to 1-5', () => {
    expect(clampStrategicValue(0)).toBe(1);
    expect(clampStrategicValue(3)).toBe(3);
    expect(clampStrategicValue(9)).toBe(5);
  });

  it('clamps time and computeMax to documented ranges', () => {
    expect(clampTime(-1)).toBe(0);
    expect(clampTime(10000)).toBe(9999);
    expect(clampComputeMax(50)).toBe(100);
    expect(clampComputeMax(5000)).toBe(2000);
  });

  it('supports generic clamp helper', () => {
    expect(clamp(12, 0, 10)).toBe(10);
  });
});
