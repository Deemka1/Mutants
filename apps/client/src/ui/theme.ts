export const theme = {
  color: {
    bg: '#0E1220', bg2: '#141A2E', panel: '#1B2238', stroke: '#2C3555',
    text: '#EAF0FF', muted: '#93A0C4', primary: '#FFC93C', secondary: '#35A7FF',
    violet: '#8B5CF6', success: '#4CD964', danger: '#FF5D5D',
  },
  rarity: {
    Common: '#B0BEC5', Uncommon: '#66BB6A', Rare: '#42A5F5',
    Epic: '#AB47BC', Legendary: '#FFA726', Mythic: '#EF5350',
  },
  radius: { panel: 16, control: 12 },
  border: { panel: 3, control: 2 },
  shadow: { color: '#050812', alpha: 0.48, x: 0, y: 5, blur: 12 },
} as const;

export type MutantRarity = keyof typeof theme.rarity;
export type ButtonVariant = 'primary' | 'secondary' | 'violet' | 'ghost' | 'disabled';
