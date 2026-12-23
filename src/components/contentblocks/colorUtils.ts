import type { Theme } from '@kausal/themes/types';
import { getContrast, readableColor } from 'polished';

export const getReadableThemeTextColor = (
  backgroundColor?: string,
  darkColor?: string,
  lightColor?: string
) => {
  if (!backgroundColor) {
    return darkColor ?? '#000';
  }

  try {
    return readableColor(backgroundColor, darkColor ?? '#000', lightColor ?? '#fff');
  } catch {
    return darkColor ?? '#000';
  }
};

type SectionColorKey =
  'actionHighlights' | 'indicatorHighlights' | 'categoryList' | 'cardList' | 'indicatorGroup';

type SectionColors = {
  background?: string;
  color?: string;
  cardBackground?: string;
};

// Typed loosely: older themes lack these settings
export const getSectionColors = (theme: Theme, key: SectionColorKey): SectionColors =>
  (theme.section as unknown as Partial<Record<SectionColorKey, SectionColors>>)[key] ?? {};

// Without a card background the card keeps its default colors
export const getSectionCardTextColor = (theme: Theme, key: SectionColorKey, darkColor: string) => {
  const { cardBackground } = getSectionColors(theme, key);
  if (!cardBackground) return darkColor;
  return getReadableThemeTextColor(cardBackground, darkColor, theme.themeColors.white);
};

/**
 * True when two colors are so close in luminance that an element painted in
 * one is hard to distinguish from a surface painted in the other.
 * The threshold is a WCAG contrast ratio; 1 means identical luminance.
 */
export const hasLowContrast = (colorA: string, colorB: string, threshold = 1.05) => {
  try {
    return getContrast(colorA, colorB) < threshold;
  } catch {
    return false;
  }
};
