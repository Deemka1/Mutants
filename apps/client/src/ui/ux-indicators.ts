export type UiLanguage = 'ru' | 'en';

export function questClaimableCount(state: { questStep?: number; claimedQuests?: string[] } | null | undefined): number {
  const claims = Array.isArray(state?.claimedQuests) ? state.claimedQuests : [];
  return Number(state?.questStep ?? 0) >= 6 && !claims.includes('onboarding_complete') ? 1 : 0;
}

export function shopAvailableCount(essence: number, prices: readonly number[] = [12, 14, 18, 20]): number {
  return prices.filter(price => Number.isFinite(price) && Number(essence) >= price).length;
}

export function clanBossAttacksRemaining(data: { attacks_remaining?: number; cycle?: unknown } | null | undefined): number | null {
  if (!data?.cycle) return null;
  return Math.max(0, Number(data.attacks_remaining ?? 0));
}

export function formatCountdown(endsAt: string | null | undefined, lang: UiLanguage, now = Date.now()): string {
  if (!endsAt) return lang === 'ru' ? 'Нет данных' : 'No data';
  const remaining = Date.parse(endsAt) - now;
  if (!Number.isFinite(remaining)) return '—';
  if (remaining <= 0) return lang === 'ru' ? 'Завершён' : 'Ended';
  const days = Math.floor(remaining / 86_400_000);
  const hours = Math.floor((remaining % 86_400_000) / 3_600_000);
  const minutes = Math.floor((remaining % 3_600_000) / 60_000);
  if (days > 0) return lang === 'ru' ? `${days}д ${hours}ч` : `${days}d ${hours}h`;
  if (hours > 0) return lang === 'ru' ? `${hours}ч ${minutes}м` : `${hours}h ${minutes}m`;
  return lang === 'ru' ? `${Math.max(1, minutes)}м` : `${Math.max(1, minutes)}m`;
}
