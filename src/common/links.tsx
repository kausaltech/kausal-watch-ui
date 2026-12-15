import type React from 'react';
import { type ComponentProps, type PropsWithChildren, type ReactNode, forwardRef } from 'react';
import NextLink, { type LinkProps } from 'next/link';

import { useLocale } from 'next-intl';

import { ACTIONS_PATH, INDICATORS_PATH, MODEL_NODES_PATH } from '@/constants/routes';
import { usePlan } from '@/context/plan';
import { isAbsoluteUrl, stripLocaleAndPlan, stripSlashes } from '@/utils/urls';
import type { PlanContextFragment } from './__generated__/graphql';
import { getCategoryString } from './categories';

export function usePrependPlanAndLocale(path: string, viewUrl: string | null = null) {
  const plan = usePlan();
  const locale = useLocale();
  // If cross plan link, use the viewUrl instead of the plan basePath
  if (viewUrl) {
    return `${viewUrl}${path}`;
  }

  return prependPlanAndLocale(plan, path, locale);
}

type LinkPropsWithoutHref = Omit<Parameters<typeof NextLink>[0], 'href'>;

export function disablePrefetch(linkProps: LinkPropsWithoutHref) {
  if (!('prefetch' in linkProps))
    return {
      ...linkProps,
      prefetch: false,
    };
  return linkProps;
}

export function prependPlanAndLocale(plan: PlanContextFragment, path: string, locale: string) {
  if (typeof path !== 'string' || isAbsoluteUrl(path)) {
    return path;
  }

  const basePath = plan.domain?.basePath ? stripSlashes(plan.domain.basePath) : undefined;
  const strippedPath = stripLocaleAndPlan(plan, locale, path);
  const shouldPrependBasePath = !!basePath;
  const shouldPrependLocale = locale !== plan.primaryLanguage;

  if (shouldPrependBasePath && shouldPrependLocale) {
    return `/${locale}/${basePath}/${strippedPath}`;
  }

  if (shouldPrependBasePath) {
    return `/${basePath}/${strippedPath}`;
  }

  if (shouldPrependLocale) {
    return `/${locale}/${strippedPath}`;
  }

  return path;
}

// Return root slug of the current path
export function getActiveBranch(pathname: string, locale: string) {
  const pathSegmentsExcludingLocale = stripSlashes(pathname)
    .split('/')
    .filter((segment) => segment !== locale);

  const currentRootPath = pathSegmentsExcludingLocale[0] ?? '';

  return currentRootPath;
}

export function getIndicatorLinkProps(id?: string | number) {
  return {
    href: id == null ? INDICATORS_PATH : `${INDICATORS_PATH}/${id}`,
  };
}

export function getActionLinkProps(id: string, planUrl?: string) {
  if (planUrl)
    return {
      href: `${planUrl}/actions/${id}`,
    };
  return {
    href: `/actions/${id}`,
    as: undefined,
  };
}

export const replaceHashWithoutScrolling = (hash?: string) =>
  window.history.replaceState(
    {}, // state, not used
    '', // title, not used
    hash ? `#${hash}` : `${window.location.pathname}${window.location.search}`
  );

export type IndicatorLinkProps = {
  id?: string | number;
  viewUrl?: string | null;
  children: ReactNode;
} & LinkPropsWithoutHref;

// Re-export the client component as IndicatorLink
// This allows server components to use IndicatorLink, which will be rendered as a client component
export { IndicatorLinkClient as IndicatorLink } from '@/components/indicators/IndicatorLinkClient';

/** A link to the page of a node of the plan's Paths model */
export function PathsNodeLink({
  id,
  children,
  ...other
}: { id: string; children: ReactNode } & LinkPropsWithoutHref) {
  const href = usePrependPlanAndLocale(`${MODEL_NODES_PATH}/${encodeURIComponent(id)}`);
  return (
    <NextLink href={href} {...disablePrefetch(other)}>
      {children}
    </NextLink>
  );
}

export type ActionLinkProps = LinkPropsWithoutHref & {
  action: {
    identifier: string;
    mergedWith?: {
      identifier: string;
    } | null;
  };
  planUrl?: string | null;
  viewUrl?: string;
  crossPlan?: boolean;
};

/** The path of an action's page, or of the action it was merged with. */
export function useActionHref(action: ActionLinkProps['action'], planUrl?: string | null) {
  // If this action is merged with another, replace all links with
  // a link to the master action.
  const targetIdentifier = action.mergedWith ? action.mergedWith.identifier : action.identifier;
  return usePrependPlanAndLocale(`${planUrl ?? ''}${ACTIONS_PATH}/${targetIdentifier}`);
}

/** NextLink without prefetching, for MUI's `LinkComponent` prop. */
export const UnprefetchedLink = forwardRef<HTMLAnchorElement, ComponentProps<typeof NextLink>>(
  function UnprefetchedLink({ href, ...other }, ref) {
    return <NextLink ref={ref} href={href} {...disablePrefetch(other)} />;
  }
);

export function ActionLink({
  action,
  planUrl,
  viewUrl,
  crossPlan,
  children,
  ...other
}: ActionLinkProps) {
  const actionLink = useActionHref(action, planUrl);

  if (crossPlan && viewUrl) {
    // nextjs NextLink doesn't properly handle links across plans in some cases,
    // specifically when we are in a plan without basepath and the link is to
    // a plan in the same hostname but with a basepath.
    return (
      <a href={viewUrl} {...other}>
        {children}
      </a>
    );
  }
  return (
    <NextLink {...disablePrefetch(other)} href={actionLink}>
      {children}
    </NextLink>
  );
}

export function OrganizationLink(
  props: { organizationId: string; children?: ReactNode } & OtherLinkProps
) {
  const { organizationId, ...other } = props;
  const href = usePrependPlanAndLocale(`/organizations/${organizationId}`);

  return <NextLink passHref {...disablePrefetch(other)} href={href} />;
}

type ActionListLinkProps = {
  categoryFilters?: {
    typeIdentifier: string;
    categoryId: string;
  }[];
  organizationFilter?: {
    id: string;
  };
};

type IndicatorListLinkProps = {
  categoryFilters?: {
    typeIdentifier: string;
    categoryId: string;
  }[];
  filterGroupLabel?: string;
  filterValueLabel?: string;
};

type OtherLinkProps = Omit<LinkProps, 'href' | 'as'>;

export function ActionListLink(props: PropsWithChildren<OtherLinkProps & ActionListLinkProps>) {
  const pathname = usePrependPlanAndLocale(ACTIONS_PATH);
  const { href, ...linkProps } = ActionListLink.getLinkProps(props);

  return <NextLink href={{ ...href, pathname }} passHref {...disablePrefetch(linkProps)} />;
}
ActionListLink.getLinkProps = (opts: ActionListLinkProps, rest?: OtherLinkProps) => {
  const { categoryFilters, organizationFilter, ...other } = opts;

  const query: Record<string, string> = {};
  if (categoryFilters) {
    categoryFilters.forEach((f) => (query[getCategoryString(f.typeIdentifier)] = f.categoryId));
  }
  if (organizationFilter) {
    query['responsible_party'] = organizationFilter.id;
  }
  const href = {
    query,
  };
  return { ...other, ...(rest ?? {}), href };
};

function getIndicatorListLinkProps(opts: IndicatorListLinkProps, rest?: OtherLinkProps) {
  const { categoryFilters, filterGroupLabel, filterValueLabel, ...other } = opts;
  const query: Record<string, string> = {};

  if (categoryFilters) {
    categoryFilters.forEach((f) => {
      query[getCategoryString(f.typeIdentifier)] = f.categoryId;
    });
  }

  if (filterGroupLabel) {
    query.filterGroupLabel = filterGroupLabel;
  }

  if (filterValueLabel) {
    query.filterValueLabel = filterValueLabel;
  }

  const href = { query };
  return { ...other, ...(rest ?? {}), href };
}

export function IndicatorListLink(
  props: PropsWithChildren<OtherLinkProps & IndicatorListLinkProps>
) {
  const pathname = usePrependPlanAndLocale(INDICATORS_PATH);
  const { href, ...linkProps } = getIndicatorListLinkProps(props);

  return <NextLink href={{ ...href, pathname }} passHref {...disablePrefetch(linkProps)} />;
}

type StaticPageLinkProps =
  | {
      slug: string;
      page?: undefined;
    }
  | {
      slug?: undefined;
      page: {
        urlPath: string;
      };
    };

export function StaticPageLink({
  slug,
  page,
  ...other
}: PropsWithChildren<OtherLinkProps & StaticPageLinkProps>) {
  const href = usePrependPlanAndLocale(slug ?? page.urlPath);

  return <NextLink href={href} {...disablePrefetch(other)} />;
}

/** The href of a navigation menu item: external URLs as they are, paths with plan and locale. */
export function getNavigationHref(plan: PlanContextFragment, slug: string, locale: string) {
  if (slug?.startsWith('http')) return slug;
  const normalizedSlug = (slug ?? '').trim() === '' ? '/' : slug;
  return prependPlanAndLocale(plan, normalizedSlug, locale);
}

type NavigationLinkProps = PropsWithChildren<OtherLinkProps & { slug: string }>;
export function NavigationLink({ slug, children, ...other }: NavigationLinkProps) {
  const plan = usePlan();
  const locale = useLocale();

  if (slug?.startsWith('http')) {
    return (
      <a href={slug} {...other}>
        {children}
      </a>
    );
  }

  return (
    <NextLink href={getNavigationHref(plan, slug, locale)} {...disablePrefetch(other)}>
      {children}
    </NextLink>
  );
}

type AllLinkProps = Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, keyof LinkProps> &
  LinkProps & {
    children?: ReactNode;
    href: string;
  };

/**
 * Wraps next/link and ensures the plan basePath is prepended to the href
 * if necessary. Note: This should *not* be used if linking to other
 * locales, as the locale is before plan in the pathname.
 */
export function Link({ href: rawHref, children, ...linkProps }: AllLinkProps) {
  const href = usePrependPlanAndLocale(rawHref);

  return (
    <NextLink href={href} {...disablePrefetch(linkProps)}>
      {children}
    </NextLink>
  );
}
