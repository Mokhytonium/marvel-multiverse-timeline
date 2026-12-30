import { describe, expect, it } from 'vitest';
import { decodeWatchedBitset, encodeWatchedBitset } from '../urlState';

describe('122-bit Base64URL checklist encoding', () => {
  const orderedIds = Array.from({ length: 122 }, (_, i) => `item-${i + 1}`);

  it('returns empty string for empty set', () => {
    expect(encodeWatchedBitset([], orderedIds)).toBe('');
  });

  it('round-trips a sparse subset compactly', () => {
    const sample = ['item-1', 'item-7', 'item-64', 'item-122'];
    const encoded = encodeWatchedBitset(sample, orderedIds);
    expect(encoded.length).toBeLessThanOrEqual(24);
    const decoded = decodeWatchedBitset(encoded, orderedIds);
    expect([...decoded].sort()).toEqual([...sample].sort());
  });

  it('round-trips all 122 titles', () => {
    const encoded = encodeWatchedBitset(orderedIds, orderedIds);
    const decoded = decodeWatchedBitset(encoded, orderedIds);
    expect(decoded.size).toBe(122);
  });

  it('handles malformed Base64 safely', () => {
    const decoded = decodeWatchedBitset('!!!invalid!!!', orderedIds);
    expect(decoded.size).toBe(0);
  });
});
