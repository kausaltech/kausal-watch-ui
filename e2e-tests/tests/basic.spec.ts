import { type Locator, type Page, expect } from '@playwright/test';

import { PlanContext, getIdentifiersToTest } from '../common/context.ts';
import { test as coverageTest } from '../common/coverage.ts';

const test = coverageTest.extend<{ ctx: PlanContext }>({});

/** A navigation link: top-level items are links, submenu items are links with the menuitem role. */
const navLink = (nav: Locator, name: string) =>
  nav.getByRole('link', { name, exact: true }).or(nav.getByRole('menuitem', { name, exact: true }));

async function navigateAndCheckLayout(page: Page, url: string, ctx: PlanContext) {
  await page.goto(url);
  await ctx.checkMeta(page);
  await expect(page.locator('nav#branding-navigation-bar')).toBeVisible();
  await expect(page.locator('nav#global-navigation-bar')).toBeVisible();
  await expect(page.locator('main#main')).toBeVisible();
  await expect(page.locator('*[aria-busy=true]')).toHaveCount(0, { timeout: 30000 });
  await page.waitForLoadState('networkidle');
  // temporarily skip accessibility check
  //await ctx.checkAccessibility(page);
}

const testPlan = (planId: string) => {
  const annotatations = [
    {
      type: 'plan',
      description: planId,
    },
    {
      type: 'url',
      description: PlanContext.getBaseURL(planId),
    },
  ];
  test.describe(planId, { annotation: annotatations }, () => {
    test.describe.configure({ mode: 'serial' });

    test.use({
      // Playwright fixture definitions require an object pattern here.
      // eslint-disable-next-line no-empty-pattern
      ctx: async ({}, use) => {
        const planInfo = await PlanContext.fromPlanId(planId);
        await use(planInfo);
      },
    });

    test.beforeEach(async ({ page, ctx }) => {
      ctx.beforeEach(page);
      await navigateAndCheckLayout(page, ctx.baseURL, ctx);
      const modalLocator = page.getByTestId('intro-modal');
      const hasModal = (await modalLocator.count()) > 0;
      if (hasModal) {
        await modalLocator.getByTestId('intro-modal-no-show').click();
        await modalLocator.getByRole('button').click();
        await expect(modalLocator).toBeHidden({ timeout: 1000 });
      }
    });

    test('homepage', async ({ page }) => {
      const navBar = page.locator('nav#global-navigation-bar');
      await expect(navBar).toBeVisible();
      await expect(page.getByTestId('root-layout')).toBeVisible();
    });

    test('action list page', async ({ page, ctx }) => {
      const listItem = ctx.getActionListMenuItem();
      test.skip(!listItem, 'No action list page for plan');
      if (!listItem) return;

      const nav = page.locator('nav#global-navigation-bar');
      const parentPage = listItem.parent?.page;
      if (parentPage?.showInMenus && parentPage.__typename !== 'PlanRootPage') {
        // The action list page link is inside a collapsiple submenu,
        // click to open the submenu first.
        const parentLink = nav.getByRole('button', {
          name: parentPage.title,
          exact: true,
        });
        await parentLink.click();
      }
      const link = navLink(nav, listItem.page.title);

      // Test SPA navigation
      await link.click();
      await ctx.checkMeta(page);

      await expect(page.getByRole('tabpanel').first()).toBeVisible({ timeout: 20000 });
      await ctx.waitForLoadingFinished(page);

      // Test direct URL navigation
      await page.goto(`${ctx.baseURL}${listItem.page.urlPath}`);
      await ctx.checkMeta(page);
      await expect(page.getByRole('tabpanel').first()).toBeVisible({ timeout: 20000 });
    });

    test('umbrella action links use URLs customized for the current environment', async ({
      page,
      ctx,
    }) => {
      const listItem = ctx.getActionListMenuItem();
      test.skip(!listItem, 'No action list page for plan');
      test.skip(
        !ctx.plan.actionListPage?.includeRelatedPlans,
        'Action list does not include related plans'
      );
      test.skip(ctx.relatedPlanActions.length === 0, 'No related plan actions defined for plan');
      if (!listItem) return;

      await page.goto(`${ctx.baseURL}${listItem.page.urlPath}`, {
        waitUntil: 'domcontentloaded',
      });
      await ctx.waitForLoadingFinished(page);

      const actionHrefs = await page
        .locator('main#main a[href*="/actions/"]')
        .evaluateAll((links) => links.map((link) => (link as HTMLAnchorElement).href));
      const expectedHrefs = ctx.relatedPlanActions.map(
        (action) => action.mergedWith?.viewUrl ?? action.viewUrl
      );

      expect(actionHrefs).toEqual(expect.arrayContaining(expectedHrefs));
    });

    test('action details page', async ({ page, ctx }) => {
      const listItem = ctx.getActionListMenuItem();
      test.skip(!listItem, 'No action list page for plan');
      if (ctx.plan.actionListPage?.includeRelatedPlans) {
        test.skip(ctx.relatedPlanActions.length === 0, 'No actions defined for plan');
      } else {
        test.skip(ctx.plan.actions.length === 0, 'No actions defined for plan');
      }
      if (listItem == null) {
        return;
      }
      await page.goto(`${ctx.baseURL}${listItem.page.urlPath}`, { waitUntil: 'domcontentloaded' });
      await ctx.waitForLoadingFinished(page);

      const firstActionLink = page.locator('a[href*="/actions/"]').first();
      await firstActionLink.waitFor({ state: 'visible' });
      const href = await firstActionLink.getAttribute('href');
      if (href === null) throw new Error('First action link has no href');
      await page.goto(href.startsWith('http') ? href : `${ctx.baseURL}${href}`);
      await ctx.waitForLoadingFinished(page);

      await expect(page.locator('main#main')).toBeVisible();
    });

    test('category page', async ({ page, ctx }) => {
      const categoryTypeItem = ctx.getCategoryTypeMenuItem();
      test.skip(!categoryTypeItem, 'No category type for plan');
      if (!categoryTypeItem) return;

      const items = ctx.getCategoryMenuItems(categoryTypeItem.page.id);
      test.skip(items.length === 0, 'No category pages for plan');

      const nav = page.locator('nav#global-navigation-bar');
      const categoryTypeLink = nav.getByRole('button', {
        name: categoryTypeItem.page.title,
        exact: true,
      });
      await categoryTypeLink.click();

      const firstItemLink = navLink(nav, items[0].page.title);
      await firstItemLink.click();
      await expect(page.locator('main#main')).toBeVisible();
    });

    test('empty page', async ({ page, ctx }) => {
      const EmptyPageMenuItem = ctx.getEmptyPageMenuItem();
      test.skip(!EmptyPageMenuItem, 'No empty pages for plan');
      if (!EmptyPageMenuItem) return;

      const items = ctx.getEmptyPageChildrenItems(EmptyPageMenuItem.page.id);
      test.skip(items.length === 0, 'No children category or content pages for plan');
      const nav = page.locator('nav#global-navigation-bar');
      const emptyPageMenuLink = nav.getByRole('button', {
        name: EmptyPageMenuItem.page.title,
        exact: true,
      });
      await emptyPageMenuLink.click();

      const firstItemLink = navLink(nav, items[0].page.title);
      await firstItemLink.click();

      await expect(page.locator('main#main')).toBeVisible();

      const h1 = page.locator('h1');
      await expect(h1).toContainText(items[0].page.title);
    });

    test('static pages', async ({ page, ctx }) => {
      const staticPageItems = ctx.getStaticPageMenuItems();

      test.skip(staticPageItems.length === 0, 'No static pages for plan');
      for (const staticPageItem of staticPageItems) {
        const nav = page.locator('nav#global-navigation-bar');

        const parent = staticPageItem.parent;
        if (parent && parent.page.__typename !== 'PlanRootPage') {
          const parentButton = nav.getByRole('button', {
            name: parent.page.title,
            exact: true,
          });
          await parentButton.click();
        }

        const staticPageLink = navLink(nav, staticPageItem.page.title);

        await staticPageLink.click();

        await expect(page.locator('main#main article')).toBeVisible();
      }
    });

    test('indicator list page', async ({ page, ctx }) => {
      const IndicatorListItem = ctx.getIndicatorListMenuItem();
      test.skip(!IndicatorListItem, 'No indicator list for plan');
      if (!IndicatorListItem) return;

      const nav = page.locator('nav#global-navigation-bar');
      const indicatorListLink = nav.getByRole('link', {
        name: IndicatorListItem.page.title,
        exact: true,
      });

      await indicatorListLink.click();
      const main = page.locator('main#main');
      await expect(main).toBeVisible();
    });

    test('indicator page', async ({ page, ctx }) => {
      const indicatorListItem = ctx.getIndicatorListMenuItem();
      test.skip(!indicatorListItem, 'No indicator list for plan');
      if (!indicatorListItem) return;
      const nav = page.locator('nav#global-navigation-bar');
      await nav.getByRole('link', { name: indicatorListItem.page.title, exact: true }).click();
      await page.waitForURL(/.*\/indicators/);
      await ctx.waitForLoadingFinished(page);
      const main = page.locator('main#main');
      await expect(main).toBeVisible();

      // Try flat list first
      let indicatorLink = main.locator('a[href*="/indicators/"]').first();
      if (!(await indicatorLink.count())) {
        // handle hierarchical case
        for (let i = 0; ; i++) {
          const sectionButtons = main.getByRole('button');
          const btnCount = await sectionButtons.count();
          if (i >= btnCount) break;
          await sectionButtons.nth(i).click();
          indicatorLink = main.locator('a[href*="/indicators/"]').first();
          if (await indicatorLink.count()) break;
        }
      }

      test.skip(!(await indicatorLink.count()), 'No indicator links found on indicator list');

      const indicatorLabel = (await indicatorLink.textContent())?.trim() ?? '';
      // check if indicator details in a modal or page
      await indicatorLink.click();

      const modal = page.getByRole('dialog').first();
      let openedModal = false;
      try {
        await expect(modal).toBeVisible({ timeout: 2000 });
        openedModal = true;
      } catch {
        openedModal = false;
      }

      if (openedModal) {
        if (indicatorLabel) {
          await expect(modal).toContainText(indicatorLabel);
        }
      } else {
        await ctx.waitForLoadingFinished(page);

        const detailsMain = page.locator('main#main');
        await expect(detailsMain).toBeVisible();
        const heading = page.locator('h1').first();
        await expect(heading).toBeVisible();
      }
    });

    test('organization page', async ({ page, ctx }) => {
      const organization = ctx.planOrganizations[0];
      test.skip(!organization, 'No organization for plan');
      await page.goto(`${ctx.baseURL}/organizations/${organization.id}`);
      await expect(page.locator('main#main')).toBeVisible();
      const h1 = page.locator('h1');
      await expect(h1).toContainText(organization.name);
      await expect(page.getByTestId('org-actions-container')).toBeVisible();
    });

    test('search', async ({ page, ctx }) => {
      test.skip(!ctx.plan.features.enableSearch, 'Search is disabled for the plan');
      const searchButton = page.getByTestId('nav-search-btn');
      await expect(searchButton).toBeVisible();

      const searchForm = page.locator('form').filter({ has: searchButton });
      const searchInput = searchForm.getByRole('searchbox');
      await expect(searchInput).toBeHidden();
      await searchButton.click();
      await expect(searchInput).toBeVisible();

      await searchInput.fill('test');
      await expect(page.locator('*[aria-busy=true]')).toHaveCount(0);
      const searchLink = page.getByTestId('search-advanced');
      await searchLink.click();
      await ctx.waitForLoadingFinished(page);
      await page.waitForURL('**/search');
      await expect(page.getByTestId('search-form')).toBeVisible();
    });
  });
};

getIdentifiersToTest().forEach((plan) => {
  testPlan(plan);
});
