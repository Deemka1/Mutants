import { describe, expect, it } from 'vitest';
import { clanBossAttacksRemaining, formatCountdown, questClaimableCount, shopAvailableCount } from './ux-indicators';

describe('server-backed UX indicator derivation', () => {
  it('shows only the unclaimed onboarding reward as claimable', () => {
    expect(questClaimableCount({ questStep: 5 })).toBe(0);
    expect(questClaimableCount({ questStep: 6 })).toBe(1);
    expect(questClaimableCount({ questStep: 6, claimedQuests: ['onboarding_complete'] })).toBe(0);
  });
  it('counts only shop products affordable with current essence', () => {
    expect(shopAvailableCount(0)).toBe(0);
    expect(shopAvailableCount(12)).toBe(1);
    expect(shopAvailableCount(18)).toBe(3);
  });
  it('does not invent clan boss attacks when no active cycle exists', () => {
    expect(clanBossAttacksRemaining(null)).toBeNull();
    expect(clanBossAttacksRemaining({ cycle: { id: 'cycle' }, attacks_remaining: 2 })).toBe(2);
    expect(clanBossAttacksRemaining({ cycle: { id: 'cycle' }, attacks_remaining: 0 })).toBe(0);
  });
  it('formats the real server end timestamp in both locales', () => {
    const now = Date.UTC(2026, 0, 1, 0, 0, 0);
    const ends = new Date(now + 2 * 86_400_000 + 3 * 3_600_000).toISOString();
    expect(formatCountdown(ends, 'ru', now)).toBe('2д 3ч');
    expect(formatCountdown(ends, 'en', now)).toBe('2d 3h');
    expect(formatCountdown(null, 'ru', now)).toBe('Нет данных');
  });
});
