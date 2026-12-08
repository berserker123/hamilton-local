import { useColorScheme } from 'react-native';
// Website source/tailwind.config.js + source/src/styles.css.
export const Brand = { paper: '#f6f3ee', ink: '#1f2a24', green: '#2f5d50', gold: '#c8a46a', dusk: '#A3461E', moss: '#4E5C26', mist: '#E6DFD5', charcoal: '#2E2A27' };
export const Colors = {
    light: { background: Brand.paper, text: Brand.ink, secondary: '#4E5C26', border: Brand.mist, tint: Brand.green },
    dark: { background: '#13271f', text: '#f6f3ee', secondary: '#c2d8cb', border: '#284b40', tint: Brand.gold },
};
export const useColors = () => Colors[useColorScheme() === 'dark' ? 'dark' : 'light'];
