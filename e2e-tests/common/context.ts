import * as apolloModule from '@apollo/client';
import type { TypedDocumentNode } from '@apollo/client';
import { AxeBuilder } from '@axe-core/playwright';
import { type Page, expect } from '@playwright/test';

import type {
  PlaywrightGetPlanAvailabilityQuery,
  PlaywrightGetPlanAvailabilityQueryVariables,
  PlaywrightGetPlanBasicsQuery,
  PlaywrightGetPlanBasicsQueryVariables,
  PlaywrightGetPlanInfoQuery,
  PlaywrightGetPlanInfoQueryVariables,
} from '../__generated__/graphql.ts';

const { ApolloClient, InMemoryCache, HttpLink, gql } =
  'default' in apolloModule ? (apolloModule.default as typeof apolloModule) : apolloModule;

const GRAPHQL_API_URL = process.env.WATCH_BACKEND_URL
  ? `${process.env.WATCH_BACKEND_URL}/v1/graphql/`
  : 'https://api.watch.kausal.tech/v1/graphql/';
const BASE_URL = process.env.TEST_PAGE_BASE_URL || `http://{planId}.localhost:3000`;

const WILDCARD_DOMAINS = process.env.WILDCARD_DOMAINS || '';

export const apolloClient = new ApolloClient({
  cache: new InMemoryCache(),
  link: new HttpLink({
    uri: GRAPHQL_API_URL,
    headers: {
      'x-wildcard-domains': WILDCARD_DOMAINS,
    },
  }),
});

const GET_PLAN_BASICS: TypedDocumentNode<
  PlaywrightGetPlanBasicsQuery,
  PlaywrightGetPlanBasicsQueryVariables
> = gql`
  query PlaywrightGetPlanBasics($plan: ID!) {
    plan(id: $plan) {
      id
      identifier
      primaryLanguage
      otherLanguages
    }
  }
`;

// Asks what the UI's proxy asks before serving a hostname. Only interface fields, so the
// answer is the same for a full Plan and for a RestrictedPlanNode.
const GET_PLAN_AVAILABILITY: TypedDocumentNode<
  PlaywrightGetPlanAvailabilityQuery,
  PlaywrightGetPlanAvailabilityQueryVariables
> = gql`
  query PlaywrightGetPlanAvailability($hostname: String) {
    plansForHostname(hostname: $hostname) {
      __typename
      identifier
      domain {
        availability
      }
    }
  }
`;

// Declared on the concrete type, not on StreamFieldInterface. This query reads through
// the cache, and the client has no possibleTypes, so Apollo cannot tell which concrete
// types implement the interface and silently drops fields from interface fragments.
const REPORT_COMPARISON_PROBE_FRAGMENT = gql`
  fragment ReportComparisonProbe on ReportComparisonBlock {
    reportField
    reportType {
      name
    }
  }
`;

const GET_PLAN_INFO: TypedDocumentNode<
  PlaywrightGetPlanInfoQuery,
  PlaywrightGetPlanInfoQueryVariables
> = gql`
  ${REPORT_COMPARISON_PROBE_FRAGMENT}
  query PlaywrightGetPlanInfo($plan: ID!, $locale: String!, $clientURL: String!)
  @locale(lang: $locale) {
    planOrganizations(plan: $plan, forResponsibleParties: true, forContactPersons: true) {
      id
      name
    }
    plan(id: $plan) {
      id
      identifier
      name
      shortName
      primaryLanguage
      otherLanguages
      parent {
        identifier
        name
      }
      generalContent {
        id
        siteTitle
        siteDescription
      }
      features {
        indicatorsOpenInModal
        enableSearch
      }
      actionListPage {
        urlPath
        includeRelatedPlans
        detailsMainTop {
          __typename
          ...ReportComparisonProbe
          ... on ActionContentSectionBlock {
            blocks {
              __typename
              ...ReportComparisonProbe
            }
          }
        }
        detailsMainBottom {
          __typename
          ...ReportComparisonProbe
          ... on ActionContentSectionBlock {
            blocks {
              __typename
              ...ReportComparisonProbe
            }
          }
        }
      }
      actions(first: 30) {
        identifier
        name
        viewUrl(clientUrl: $clientURL)
      }
      mainMenu {
        items(withDescendants: true) {
          __typename
          ... on PageMenuItem {
            page {
              id
              title
              urlPath
              slug
              showInMenus
              live
            }
            parent {
              id
              page {
                title
                __typename
                showInMenus
                live
              }
            }
            children {
              id
              page {
                __typename
              }
            }
          }
          ... on ExternalLinkMenuItem {
            linkText
            url
          }
        }
      }
    }
    planIndicators(plan: $plan) {
      id
      name
    }
    relatedPlanActions(plan: $plan, first: 5) {
      identifier
      viewUrl(clientUrl: $clientURL)
      mergedWith {
        viewUrl(clientUrl: $clientURL)
      }
    }
  }
`;

type PlanInfo = NonNullable<PlaywrightGetPlanInfoQuery['plan']>;
type PlanIndicators = NonNullable<PlaywrightGetPlanInfoQuery['planIndicators']>;
type PlanOrganizations = NonNullable<PlaywrightGetPlanInfoQuery['planOrganizations']>;
type RelatedPlanActions = NonNullable<PlaywrightGetPlanInfoQuery['relatedPlanActions']>;
type ActionInfo = PlanInfo['actions'][0];

export type MainMenuItem = NonNullable<PlanInfo['mainMenu']>['items'][number];
export type PageMenuItem = Extract<MainMenuItem, { __typename: 'PageMenuItem' }>;
export type ActionListMenuItem = PageMenuItem & {
  page: {
    __typename: 'ActionListPage';
  };
};
export type CategoryMenuItem = PageMenuItem & {
  page: {
    __typename: 'CategoryPage';
  };
};
export type CategoryTypeMenuItem = PageMenuItem & {
  page: {
    __typename: 'CategoryTypePage';
  };
};
export type EmptyPageMenuItem = PageMenuItem & {
  page: {
    __typename: 'EmptyPage';
  };
};
export type StaticPageMenuItem = PageMenuItem & {
  page: {
    __typename: 'StaticPage';
  };
};
export type IndicatorListMenuItem = PageMenuItem & {
  page: {
    __typename: 'IndicatorListPage';
  };
};

export class PlanContext {
  plan: PlanInfo;
  planOrganizations: PlanOrganizations;
  planIndicators: PlanIndicators;
  relatedPlanActions: RelatedPlanActions;
  baseURL: string;
  failedAssetRequests: string[] = [];

  constructor(
    data: PlaywrightGetPlanInfoQuery,
    baseURL: string,
    planIndicators: PlanIndicators,
    relatedPlanActions: RelatedPlanActions
  ) {
    this.plan = data.plan!;
    this.planOrganizations = data.planOrganizations ?? [];
    this.baseURL = baseURL;
    this.planIndicators = planIndicators;
    this.relatedPlanActions = relatedPlanActions;
  }

  beforeEach(page: Page) {
    this.failedAssetRequests = [];

    // Network-level failures (CORS, DNS, connection errors)
    page.on('requestfailed', (request) => {
      const resourceType = request.resourceType();
      const errorText = request.failure()?.errorText ?? '';
      // ERR_ABORTED and friends are fired when navigation cancels in-flight requests;
      // HTTP-level errors (404, 500) are already caught by the response handler.
      if (
        errorText === 'net::ERR_ABORTED' || // chrome
        errorText === 'NS_BINDING_ABORTED' || // firefox
        errorText === 'Load request cancelled' // webkit
      ) {
        return;
      }
      this.failedAssetRequests.push(
        `${resourceType} failed to load: ${request.url()} (${errorText})`
      );
    });

    // HTTP-level failures (404, 500, etc.)
    page.on('response', (response) => {
      const request = response.request();
      const resourceType = request.resourceType();
      const status = response.status();
      if (status >= 200 && status < 400) {
        return;
      }
      this.failedAssetRequests.push(
        `${resourceType} returned HTTP ${String(status)}: ${request.url()}`
      );
    });

    // Unhandled exceptions
    page.on('pageerror', (exception) => {
      throw new Error(exception.toString());
    });

    page.on('console', (msg) => {
      const IGNORE_STARTSWITH = [
        'Public environment',
        '[Client Instrumentation Hook]',
        'Maximum update depth exceeded',
      ];
      const IGNORE_INCLUDES = [
        'Download the React DevTools',
        '[Fast Refresh]',
        'Failed to initialize WebGL',
        'Download the Apollo DevTools',
      ];
      const text = msg.text();
      if (
        IGNORE_STARTSWITH.some((startsWith) => text.startsWith(startsWith)) ||
        IGNORE_INCLUDES.some((includes) => text.includes(includes))
      )
        return;
      console.log(`Console message (${msg.type()}):\n`, msg);
    });
  }

  getActionListMenuItem(): ActionListMenuItem | null {
    function isActionList(item: MainMenuItem): item is ActionListMenuItem {
      if (item.__typename !== 'PageMenuItem') return false;
      if (item.page.__typename !== 'ActionListPage') return false;
      if (!item.page.showInMenus) return false;
      return true;
    }
    const item = (this.plan.mainMenu?.items ?? []).find(isActionList) ?? null;
    return item;
  }

  getActionURL(action: ActionInfo) {
    return action.viewUrl;
  }

  getCategoryTypeMenuItem(): CategoryTypeMenuItem | null {
    function isCategoryType(item: MainMenuItem): item is CategoryTypeMenuItem {
      if (item.__typename !== 'PageMenuItem') return false;
      if (item.page.__typename !== 'CategoryTypePage') return false;
      return true;
    }
    const item = (this.plan.mainMenu?.items ?? []).find(isCategoryType) ?? null;
    return item;
  }

  getCategoryMenuItems(parentId: string | null | undefined): CategoryMenuItem[] {
    if (!parentId) return [];

    function isCategoryItem(item: MainMenuItem): item is CategoryMenuItem {
      if (item.__typename !== 'PageMenuItem') return false;
      if (item.page.__typename !== 'CategoryPage') return false;
      if (item.parent?.id !== parentId) return false;
      return true;
    }
    const items = (this.plan.mainMenu?.items ?? []).filter(isCategoryItem);
    return items;
  }

  getEmptyPageMenuItem(): EmptyPageMenuItem | null {
    function isEmptyPageType(item: MainMenuItem): item is EmptyPageMenuItem {
      if (item.__typename !== 'PageMenuItem') return false;
      if (item.page.__typename !== 'EmptyPage') return false;
      return true;
    }
    const item = (this.plan.mainMenu?.items ?? []).find(isEmptyPageType) ?? null;
    return item;
  }

  getEmptyPageChildrenItems(
    parentId: string | null | undefined
  ): (CategoryMenuItem | StaticPageMenuItem)[] {
    if (!parentId) return [];

    function isEmptyPageChildItem(
      item: MainMenuItem
    ): item is CategoryMenuItem | StaticPageMenuItem {
      if (item.__typename !== 'PageMenuItem') return false;
      if (item.parent?.id !== parentId) return false;
      return item.page.__typename === 'CategoryPage' || item.page.__typename === 'StaticPage';
    }

    const items = (this.plan.mainMenu?.items ?? []).filter(isEmptyPageChildItem);
    return items;
  }

  getStaticPageMenuItems(): StaticPageMenuItem[] {
    function isStaticPageItem(item: MainMenuItem): item is StaticPageMenuItem {
      if (item.__typename !== 'PageMenuItem') return false;
      if (item.page.__typename !== 'StaticPage') return false;
      if (item.children?.length) return false;
      if (!item.page.showInMenus || !item.page.live) return false;
      if (item.parent?.page && (!item.parent.page.showInMenus || !item.parent.page.live))
        return false;
      //if (item.parent.page.__typename !== 'PlanRootPage') return false;
      return true;
    }
    const items = (this.plan.mainMenu?.items ?? []).filter(isStaticPageItem);
    return items;
  }

  getIndicatorListMenuItem(): IndicatorListMenuItem | null {
    function isIndicatorList(item: MainMenuItem): item is IndicatorListMenuItem {
      if (item.__typename !== 'PageMenuItem') return false;
      if (item.page.__typename !== 'IndicatorListPage') return false;
      return true;
    }
    const item = (this.plan.mainMenu?.items ?? []).find(isIndicatorList) ?? null;
    return item;
  }

  getPlanIndicators(): PlanIndicators {
    return this.planIndicators;
  }

  async checkMeta(page: Page) {
    const siteName = page.locator('meta[property="og:site_name"]');
    await expect(siteName).toBeAttached();
    if (this.plan.parent?.name) {
      await expect(siteName).toHaveAttribute('content', this.plan.parent.name);
    } else {
      const expected = this.plan.generalContent.siteTitle || this.plan.name;
      await expect(siteName).toHaveAttribute('content', expected);
    }
  }

  static getBaseURL(planId: string) {
    return getPageBaseUrlToTest(planId);
  }

  static async fromPlanId(planId: string) {
    const langRes = await apolloClient.query({
      query: GET_PLAN_BASICS,
      errorPolicy: 'none',
      variables: { plan: planId },
    });
    const primaryLanguage = langRes.data.plan!.primaryLanguage;
    const baseURL = getPageBaseUrlToTest(planId);
    const res = await apolloClient.query({
      query: GET_PLAN_INFO,
      errorPolicy: 'none',
      variables: { plan: planId, locale: primaryLanguage, clientURL: baseURL },
    });
    const data = res.data;
    const planIndicators = res.data.planIndicators!;
    const relatedPlanActions = res.data.relatedPlanActions!;
    return new PlanContext(data, baseURL, planIndicators, relatedPlanActions);
  }

  async waitForLoadingFinished(page: Page) {
    await expect(page.locator('*[aria-busy=true]')).toHaveCount(0, { timeout: 30000 });
    await page.waitForLoadState('networkidle');
    expect(this.failedAssetRequests, 'No assets failed to load').toEqual([]);
  }

  async checkAccessibility(page: Page) {
    await page.waitForLoadState('networkidle');
    const results = await new AxeBuilder({ page }).analyze();
    const violationsToIgnore = ['frame-title'];
    const criticalAndSeriousViolations = results.violations.filter(
      (violation) =>
        (violation.impact === 'critical' || violation.impact === 'serious') &&
        !violationsToIgnore.includes(violation.id)
    );

    if (criticalAndSeriousViolations.length > 0) {
      console.error('Critical and serious accessibility violations:', criticalAndSeriousViolations);
    }
    //expect(criticalAndSeriousViolations).toEqual([]);
  }
}

export function getIdentifiersToTest(): string[] {
  const val = process.env.TEST_PLAN_IDENTIFIERS || '';
  return val
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export type PlanAvailability = 'AVAILABLE' | 'SIGN_IN_REQUIRED' | 'UNAVAILABLE' | 'NOT_FOUND';

/**
 * What the site at the plan's test URL serves an anonymous visitor, as the backend reports it.
 *
 * Mirrors getDomainAvailability in src/utils/middleware.utils.ts: without an availability from
 * the backend, a full Plan counts as available and a restricted one as needing sign-in.
 */
export async function getPlanAvailability(planId: string): Promise<PlanAvailability> {
  const hostname = new URL(getPageBaseUrlToTest(planId)).hostname;
  const res = await apolloClient.query({
    query: GET_PLAN_AVAILABILITY,
    errorPolicy: 'none',
    variables: { hostname },
    fetchPolicy: 'no-cache',
  });
  const plan = res.data.plansForHostname?.find((p) => p.identifier === planId);
  if (!plan) return 'NOT_FOUND';
  if (plan.domain?.availability) return plan.domain.availability;
  return plan.__typename === 'Plan' ? 'AVAILABLE' : 'SIGN_IN_REQUIRED';
}

export function getPageBaseUrlToTest(planId: string): string {
  let baseUrl = BASE_URL;
  baseUrl = baseUrl.replace('{planId}', planId);
  // strip tailing slash
  baseUrl = baseUrl.replace(/\/$/, '');
  return baseUrl;
}

export function displayConfiguration() {
  const p = (s: string) => (s + ':').padEnd(22);

  console.log(p('GraphQL URL'), GRAPHQL_API_URL);
  console.log(p('Instances to test'), getIdentifiersToTest().join(', '));
  console.log(p('Base URL'), BASE_URL);
  console.log(p('  URL for Sunnydale'), getPageBaseUrlToTest('sunnydale'));
}
