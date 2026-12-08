import { Platform, useColorScheme } from 'react-native';

// Palette from Frank's app design (hamilton_local_mobile_app_ui.html, 2026-12-08).
export const Colors = {
  light: {
    background: '#F8F5EE',
    linen: '#EFEAE0',
    card: '#FFFFFF',
    text: '#1C2420',
    secondary: '#5C6862',
    border: 'rgba(26,60,46,0.10)',
    tint: '#1A3C2E',
    tintMid: '#275340',
    onTint: '#FFFFFF',
    soft: '#E5EFE9',
    kowhai: '#D9822B',
    kowhaiSoft: '#FDF3E7',
    accent: '#C85A32',
    accentSoft: '#FBEDE6',
    blue: '#2F6FB0',
    blueSoft: '#E8F0F9',
    chip: '#EFEAE0',
    tabBar: 'rgba(255,255,255,0.96)',
    shadow: '#1A3C2E',
  },
  dark: {
    background: '#131B17',
    linen: '#1B2621',
    card: '#1F2D27',
    text: '#F2EFE9',
    secondary: '#A4B2AB',
    border: 'rgba(242,239,233,0.10)',
    tint: '#8FD3B4',
    tintMid: '#68B894',
    onTint: '#10201A',
    soft: 'rgba(143,211,180,0.14)',
    kowhai: '#F0A352',
    kowhaiSoft: 'rgba(240,163,82,0.14)',
    accent: '#E87B54',
    accentSoft: 'rgba(232,123,84,0.14)',
    blue: '#8DB8E8',
    blueSoft: 'rgba(141,184,232,0.14)',
    chip: '#1B2621',
    tabBar: 'rgba(31,45,39,0.97)',
    shadow: '#000000',
  },
};

export type Palette = typeof Colors.light;
export const useColors = (): Palette => Colors[useColorScheme() === 'dark' ? 'dark' : 'light'];

/** Editorial serif for headings (system fonts: no download needed). */
export const Serif = Platform.select({ ios: 'Songti SC', android: 'serif', default: "'Noto Serif SC', 'Songti SC', Georgia, serif" });

export const shadow = (c: Palette, strength = 1) => ({
  shadowColor: c.shadow,
  shadowOpacity: 0.08 * strength,
  shadowRadius: 14 * strength,
  shadowOffset: { width: 0, height: 6 * strength },
  elevation: 3 * strength,
});
