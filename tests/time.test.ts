import { describe, expect, it } from 'vitest';
import { formatTime, getContrastColor } from '../utils/time';

describe('time and color utilities', () => {
  it('formats seconds as MM:SS and clamps negatives to 00:00', () => {
    expect(formatTime(0)).toBe('00:00');
    expect(formatTime(65)).toBe('01:05');
    expect(formatTime(1500)).toBe('25:00');
    expect(formatTime(-12)).toBe('00:00');
  });

  it('computes high-contrast text color for hex backgrounds', () => {
    expect(getContrastColor('#000000')).toBe('#ffffff');
    expect(getContrastColor('#ffffff')).toBe('#000000');
    expect(getContrastColor('#00ff41')).toBe('#000000');
    expect(getContrastColor('invalid')).toBe('#ffffff');
  });
});
