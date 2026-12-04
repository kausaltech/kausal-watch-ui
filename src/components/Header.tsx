'use client';

import { createElement, useMemo } from 'react';

import { usePathname } from 'next/navigation';

import { useTheme } from '@emotion/react';

import { useSession } from 'next-auth/react';
import { useLocale } from 'next-intl';

import { getDeploymentType } from '@common/env';

import type { PlanContextFragment } from '@/common/__generated__/graphql';
import { getActiveBranch } from '@/common/links';
import GoogleAnalytics from '@/components/GoogleAnalytics';
import ApplicationStateBanner from '@/components/common/ApplicationStateBanner';
import type { GlobalNavProps } from '@/components/common/GlobalNav';
import GlobalNav from '@/components/common/GlobalNav';
import SkipToContent from '@/components/common/SkipToContent';
import { usePlan } from '@/context/plan';
import type { ExtensionNavItem } from '@/extensions/types';
import { getMetaTitles } from '@/utils/metadata';
import { stripSlashes } from '@/utils/urls';

import TopToolBar from './common/TopToolBar';
import { useCustomComponent } from './paths/custom';

type MenuItem = NonNullable<PlanContextFragment['mainMenu']>['items'][number];
type PageMenuItem = Extract<MenuItem, { __typename: 'PageMenuItem' }>;

export type NavItem = {
  id: string;
  name: string;
  slug: string;
  urlPath: string;
  active: boolean;
  children: NavItem[] | null;
};

export type NavItems = NavItem[] | null;

const isPageMenuItem = (item: MenuItem): item is PageMenuItem => item.__typename === 'PageMenuItem';

const getMenuStructure = (pages: PageMenuItem[], rootId: string): NavItems => {
  const menuLevelItems: NavItems = [];
  pages.forEach((page) => {
    if (page.parent?.id === rootId) {
      menuLevelItems.push({
        id: `${page.id}`,
        name: page.page.title,
        slug: page.page.slug,
        urlPath: page.page.urlPath,
        active: false,
        children: getMenuStructure(pages, page.id),
      });
    }
  });
  return menuLevelItems.length > 0 ? menuLevelItems : null;
};

// Set active page per pathname and active branch
const setActivePages = (
  navLinks: NonNullable<NavItems>,
  pathname: string,
  activeBranch: string
) => {
  let hasActivePage = false;
  navLinks.forEach((page) => {
    let childHasActivePage = false;
    if (page.children) {
      const activeChild = setActivePages(page.children, pathname, activeBranch);
      if (activeChild) childHasActivePage = true;
    }
    page.active =
      activeBranch === page.slug || decodeURI(pathname) === page.urlPath || childHasActivePage;
    if (page.active) hasActivePage = true;
  });
  return hasActivePage;
};

function createLocalizeMenuItem(currentLocale: string, primaryLocale: string) {
  return function (menuItem: PageMenuItem): PageMenuItem {
    if (currentLocale === primaryLocale) {
      return menuItem;
    }

    return {
      ...menuItem,
      page: {
        ...menuItem.page,
        urlPath: `/${currentLocale}${menuItem.page.urlPath}`,
      },
    };
  };
}

type HeaderProps = {
  /** Menu items for sections served by private extensions, which have no backend page. */
  extensionNavItems?: ExtensionNavItem[];
};

const NO_EXTENSION_NAV_ITEMS: ExtensionNavItem[] = [];

function Header({ extensionNavItems = NO_EXTENSION_NAV_ITEMS }: HeaderProps) {
  const pathname = usePathname();
  const locale = useLocale();
  const plan = usePlan();
  const theme = useTheme();
  const activeBranch = getActiveBranch(pathname, locale);

  const { status } = useSession();
  const isAuthenticated = status === 'authenticated';
  const isPledgeEnabled = !!plan.features?.enableCommunityEngagement;
  const { navigationTitle: siteTitle } = getMetaTitles(plan);

  const navLinks: NavItems = useMemo(() => {
    let links: NonNullable<NavItems> = [];

    const mainMenu = plan.mainMenu;
    if (!mainMenu) return links;
    const pageMenuItems = mainMenu.items
      .filter(isPageMenuItem)
      .map(createLocalizeMenuItem(locale, plan.primaryLanguage));

    if (!!pageMenuItems && pageMenuItems.length > 0) {
      // find one menu item with root as parent to access the id of the rootPage
      const rootItemIndex = pageMenuItems.findIndex(
        (page) => page.parent?.page.__typename === 'PlanRootPage'
      );
      const staticPages = getMenuStructure(pageMenuItems, pageMenuItems[rootItemIndex].parent!.id);
      if (staticPages) links = links.concat(staticPages);
    }
    for (const item of extensionNavItems) {
      links.push({
        id: item.id,
        name: item.name,
        slug: stripSlashes(item.path),
        urlPath: locale === plan.primaryLanguage ? item.path : `/${locale}${item.path}`,
        active: false,
        children: null,
      });
    }
    return links;
  }, [locale, plan.mainMenu, plan.primaryLanguage, extensionNavItems]);

  setActivePages(navLinks, pathname, activeBranch);

  const externalLinks = useMemo(() => {
    return (plan.mainMenu?.items ?? [])
      .filter((item) => item.__typename == 'ExternalLinkMenuItem')
      .map((item) => ({
        name: item.linkText,
        url: item.url,
      }));
  }, [plan.mainMenu]);

  const NavComponent = useCustomComponent('GlobalNav', GlobalNav);

  const googleAnalyticsId = theme.settings?.googleAnalyticsId;
  const customToolbarItems = (theme.settings.customNavbarTools ??
    []) as GlobalNavProps['customToolbarItems'];
  const navigation = createElement(NavComponent, {
    activeBranch,
    activePath: pathname,
    siteTitle,
    ownerName: plan.generalContent ? plan.generalContent.ownerName : plan.name,
    navItems: navLinks,
    externalItems: externalLinks,
    customToolbarItems,
    sticky: theme.settings.stickyNavigation,
    logoLink: theme.navLogoLink,
    showPledgeUser: isPledgeEnabled,
  });

  return (
    <header style={{ position: 'relative' }}>
      <SkipToContent />
      <ApplicationStateBanner deploymentType={getDeploymentType()} />
      {isAuthenticated && <TopToolBar />}
      {navigation}
      {googleAnalyticsId && <GoogleAnalytics trackingId={googleAnalyticsId} />}
    </header>
  );
}

export default Header;
