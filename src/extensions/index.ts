/** Server-side access to the optional private extensions, see `types.ts`. */
import { cache } from 'react';

import extensions from '@private-extensions/server';

import type { ExtensionPage } from './types';

export type { ExtensionNavItem } from './types';

export const getExtensionNavItems = cache((plan: string, lang: string) =>
  extensions.getNavItems({ plan, lang })
);

/** Cached per request, so `generateMetadata` and the page share one lookup. */
export const getExtensionPage = cache(
  (plan: string, lang: string, path: string): Promise<ExtensionPage | null> =>
    extensions.getPage({ plan, lang, path })
);

export const getExtensionMessages = (locale: string) => extensions.getMessages(locale);
