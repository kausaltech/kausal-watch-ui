import type { ComponentProps, ComponentType } from 'react';
import dynamic from 'next/dynamic';

import { useTheme } from '@emotion/react';

import type { GlobalNavProps } from '@/components/common/GlobalNav';
import type SiteFooter from '@/components/common/SiteFooter';

type CustomComponents = {
  GlobalNav: ComponentType<GlobalNavProps>;
  Footer: ComponentType<ComponentProps<typeof SiteFooter>>;
};

export const CUSTOM_COMPONENTS: Record<string, Partial<CustomComponents>> = {
  zurich: {
    GlobalNav: dynamic(() => import('@/components/paths/custom/zurich/GlobalNav')),
    Footer: dynamic(() => import('@/components/paths/custom/zurich/Footer')),
  },
};

export function useCustomComponent<K extends keyof CustomComponents>(
  componentName: K,
  FallbackComponent: CustomComponents[K]
): CustomComponents[K] {
  const theme = useTheme();

  return CUSTOM_COMPONENTS[theme.name]?.[componentName] ?? FallbackComponent;
}
