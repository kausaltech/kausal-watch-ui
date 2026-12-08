import { getRelativeChange } from '@/utils/paths/relative-change';

describe('getRelativeChange', () => {
  it('gives the change as a fraction of the starting value', () => {
    expect(getRelativeChange(200, 150)).toBe(-0.25);
    expect(getRelativeChange(-200, -150)).toBe(0.25);
  });

  it('gives no change for equal values', () => {
    expect(getRelativeChange(1.2, 1.2)).toBeNull();
  });

  it('gives no change when the values differ by floating point noise only', () => {
    expect(getRelativeChange(0.1 + 0.2, 0.3)).toBeNull();
  });

  it('gives no change below 0.01 %', () => {
    expect(getRelativeChange(100000, 100001)).toBeNull();
    expect(getRelativeChange(100000, 99999)).toBeNull();
  });

  it('keeps changes of 0.01 % and above', () => {
    expect(getRelativeChange(1000, 1001)).toBeCloseTo(0.001);
    expect(getRelativeChange(1000, 999)).toBeCloseTo(-0.001);
  });

  it('gives no change without both values or from zero', () => {
    expect(getRelativeChange(null, 1)).toBeNull();
    expect(getRelativeChange(1, null)).toBeNull();
    expect(getRelativeChange(0, 1)).toBeNull();
  });
});
