import type { ReactNode } from 'react';

import type { Metadata } from 'next';

/**
 * Contract between the app and the optional private extensions module in
 * `private/extensions`. The app imports the module as
 * `@private-extensions/server`; without the submodule that alias resolves to
 * `fallback-server.ts`, which adds nothing.
 *
 * Everything here runs on the server.
 */

export type ExtensionPlanContext = {
  /** Plan identifier */
  plan: string;
  /** Locale of the request */
  lang: string;
};

/** A main menu item for a section an extension serves. */
export type ExtensionNavItem = {
  id: string;
  /** Localized label */
  name: string;
  /** Path under the plan's root, starting with a slash, e.g. `/risks` */
  path: string;
};

/** A page an extension serves at a path under the plan's root. */
export type ExtensionPage = {
  metadata: Metadata;
  content: ReactNode;
};

export type ExtensionMessages = Record<string, unknown>;

export interface WatchExtensions {
  /** Items to append to the plan's main menu. */
  getNavItems(ctx: ExtensionPlanContext): Promise<ExtensionNavItem[]>;
  /**
   * The page at `path` (e.g. `/risks/flood`), or null when no extension
   * serves it. Returning a page shadows a CMS page at the same path.
   */
  getPage(ctx: ExtensionPlanContext & { path: string }): Promise<ExtensionPage | null>;
  /**
   * Messages for one locale, merged over the app's own for that locale. Called
   * once per locale in the fallback chain, so return only that locale's file.
   */
  getMessages(locale: string): Promise<ExtensionMessages>;
}
