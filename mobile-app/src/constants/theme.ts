import { useColorScheme } from 'react-native';

// Website palette: source/tailwind.config.js + source/src/styles.css.
export const Brand = { paper: '#f6f3ee', ink: '#1f2a24', green: '#2f5d50', gold: '#c8a46a', dusk: '#A3461E', moss: '#4E5C26', mist: '#E6DFD5' };

export const Colors = {
  light: {
    background: Brand.paper,
    card: '#ffffff',
    text: Brand.ink,
    secondary: '#5b665f',
    border: Brand.mist,
    tint: Brand.green,
    onTint: '#ffffff',
    accent: Brand.dusk,
    soft: '#e9efe9',
    chip: '#ece6dc',
  },
  dark: {
    background: '#13271f',
    card: '#1b3329',
    text: '#f6f3ee',
    secondary: '#b9cbbf',
    border: '#284b40',
    tint: Brand.gold,
    onTint: '#13271f',
    accent: '#e3a27f',
    soft: '#20392f',
    chip: '#24443a',
  },
};

export type Palette = typeof Colors.light;
export const useColors = (): Palette => Colors[useColorScheme() === 'dark' ? 'dark' : 'light'];
