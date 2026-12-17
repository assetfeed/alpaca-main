import { describe, expect, it } from 'vitest';
import type { Time } from 'lightweight-charts';
import { formatDate } from '@/lib/functions';
import {
  alignPostCounts,
  buildCandleDateMap,
  hasBars,
  isPostCountsEnabled,
} from '../postCounts';

// Daily candles are stored at 00:00 UTC. The chart shows them shifted to
// US Eastern, so the chart time is on the evening of the previous day.
const candle = (isoDay: string) => ({ timestamp: `${isoDay}T00:00:00+00:00` });
const chartTime = (isoDay: string) => formatDate(`${isoDay}T00:00:00+00:00`);

describe('buildCandleDateMap', () => {
  it('maps chart time to the UTC date of the candle', () => {
    const map = buildCandleDateMap([
      candle('2026-01-12'),
      candle('2026-07-13'),
    ]);
    expect(map.get(chartTime('2026-01-12'))).toBe('2026-01-12');
    expect(map.get(chartTime('2026-07-13'))).toBe('2026-07-13');
  });

  it('skips candles with an invalid timestamp', () => {
    expect(buildCandleDateMap([{ timestamp: 'nope' }]).size).toBe(0);
  });
});

describe('alignPostCounts', () => {
  const days = ['2026-01-12', '2026-01-13', '2026-01-14'];
  const times = days.map(chartTime) as Time[];
  const dates = buildCandleDateMap(days.map(candle));

  it('gives every candle a point and matches counts by UTC date', () => {
    const data = alignPostCounts(times, dates, [
      { date: '2026-01-12', value: 20 },
      { date: '2026-01-14', value: 40 },
    ]);
    expect(data).toEqual([
      { time: times[0], value: 20 },
      { time: times[1] },
      { time: times[2], value: 40 },
    ]);
  });

  it('keeps null as an empty point, not as a zero bar', () => {
    const data = alignPostCounts(times, dates, [
      { date: '2026-01-12', value: null },
      { date: '2026-01-13', value: 0 },
    ]);
    expect(data).toEqual([
      { time: times[0] },
      { time: times[1], value: 0 },
      { time: times[2] },
    ]);
  });

  it('skips counts for days without a candle', () => {
    // 2026-01-17 has a count but no candle (for example a weekend)
    const data = alignPostCounts(times, dates, [
      { date: '2026-01-17', value: 99 },
    ]);
    expect(hasBars(data)).toBe(false);
  });

  it('handles empty input', () => {
    expect(alignPostCounts([], new Map(), [])).toEqual([]);
  });
});

describe('isPostCountsEnabled', () => {
  it('is on only for daily stock charts', () => {
    expect(isPostCountsEnabled(1440, 'us_equity', 'AAPL')).toBe(true);
    expect(isPostCountsEnabled(60, 'us_equity', 'AAPL')).toBe(false);
    expect(isPostCountsEnabled(1, 'us_equity', 'AAPL')).toBe(false);
    expect(isPostCountsEnabled(1440, 'crypto', 'BTC/USD')).toBe(false);
    expect(isPostCountsEnabled(1440, 'us_equity', undefined)).toBe(false);
  });
});
