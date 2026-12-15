/* istanbul ignore file */
import { NextResponse } from 'next/server';

import * as Sentry from '@sentry/nextjs';
import type { NextAuthRequest } from 'next-auth';
import createIntlMiddleware from 'next-intl/middleware';
import type { Bindings } from 'pino';

import { HEALTH_CHECK_PUBLIC_PATH } from '@common/constants/routes.mjs';
import { getSpotlightUrl, isLocalDev } from '@common/env';
import { generateCorrelationID, getLogger } from '@common/logging';
import { LOGGER_SPAN_ID, LOGGER_TRACE_ID } from '@common/logging/init';
import { LOGGER_CORRELATION_ID } from '@common/logging/logger';

import { auth } from './config/auth';
import {
  ACCESS_APPROVED_PARAM,
  ACCESS_APPROVED_PATH,
  SIGN_IN_REQUIRED_PATH,
  UNPUBLISHED_PATH,
} from './constants/routes';
import { hasUnauthenticatedErrors } from './utils/auth-errors';
import {
  applyWatchSecurityHeaders,
  clearHostnameCache,
  convertPathnameFromInvalidLocaleCasing,
  convertPathnameFromLegacy,
  getAccessGatePlan,
  getDomainAvailability,
  getLocaleAndPlan,
  getPlansForHostname,
  getSearchParamsString,
  getStatusMessage,
  isAuthenticated,
  isLegacyPathStructure,
  isPlanAvailable,
  rewriteUrl,
  setMatomoAnalyticsUrl,
  usesAccessGate,
} from './utils/middleware.utils';
import { stripLocaleAndPlan } from './utils/urls';

export const config = {
  matcher: [
    /*
     * Match all paths except for:
     * 1. /api routes
     * 2. /_next (Next.js internals)
     * 3. /_static (inside /public)
     * 4. all root files inside /public
     */
    '/((?!api/|_next/|_static/|static/|[\\w-]+\\.\\w+).*)',
  ],
};

function clearSessionCookies(response: NextResponse) {
  response.cookies.delete('authjs.session-token');
  response.cookies.delete('__Secure-authjs.session-token');
}

function getMiddlewareLogger(request: NextAuthRequest, host: string, pathname: string) {
  const reqId = request.headers.get('X-Correlation-ID') || generateCorrelationID();
  const span = Sentry.getActiveSpan();
  const spanBindings: Bindings = {};
  if (span) {
    spanBindings[LOGGER_TRACE_ID] = span.spanContext().traceId;
    spanBindings[LOGGER_SPAN_ID] = span.spanContext().spanId;
    spanBindings['sampled'] = span.isRecording();
  }
  if (request.auth) {
    const user = request.auth.user;
    Sentry.setUser({
      id: user.id,
      email: user.email ?? undefined,
    });
    if (user.id) {
      spanBindings['user.id'] = user.id;
    }
    if (user.email) {
      spanBindings['user.email'] = user.email;
    }
  }
  const logger = getLogger({
    name: 'middleware',
    bindings: {
      ...spanBindings,
      [LOGGER_CORRELATION_ID]: reqId,
      host,
      path: pathname,
    },
    request,
  });
  // If spotlight is enabled, we enrich the span with the request headers
  // for nicer debug experience.
  if (span && getSpotlightUrl()) {
    request.headers.forEach((headerValue, headerName) => {
      const key = `http.request.header.${headerName}`;
      span.setAttribute(key, headerValue);
    });
  }
  return logger;
}

const handleRequest = auth(async (request: NextAuthRequest) => {
  const url = request.nextUrl;
  const { pathname } = request.nextUrl;

  const host =
    request.headers.get('x-forwarded-host') || request.headers.get('host') || request.nextUrl.host;
  const hostname = host.split(':')[0];
  const protocol = request.headers.get('x-forwarded-proto');
  const hostUrl = new URL(`${protocol}://${host}`);

  const requestScope = Sentry.getIsolationScope();
  const activeSpan = Sentry.getActiveSpan();
  const requestSpan = activeSpan && Sentry.getRootSpan(activeSpan);

  if (request.nextUrl.pathname === HEALTH_CHECK_PUBLIC_PATH) {
    return NextResponse.json({ status: 'OK' });
  }
  if (
    request.nextUrl.pathname === '/__nextjs_original-stack-frame' ||
    request.nextUrl.pathname.startsWith('/_next/static/')
  ) {
    return NextResponse.next();
  }

  const logger = getMiddlewareLogger(request, host, pathname);
  logger.info({ method: request.method }, `${request.method} ${request.nextUrl.pathname}`);

  if (isLocalDev && pathname === '/.well-known/appspecific/com.chrome.devtools.json') {
    return NextResponse.json({
      root: process.env.PWD,
      uuid: 'b03cc551-04f7-4eb3-bb80-89b81607eafe',
    });
  }

  // Redirect the root application locally to `sunnydale` tenant
  if (hostname === 'localhost') {
    return NextResponse.redirect(new URL(`http://sunnydale.${host}`));
  }

  requestScope.setTag('plan.hostname', hostname);
  requestSpan?.setAttribute('plan.hostname', hostname);

  if (pathname === '/_invalidate-middleware-cache') {
    clearHostnameCache();
    return NextResponse.json({
      message: 'Middleware cache cleared',
    });
  }

  if (!isAuthenticated(request, hostname)) {
    url.pathname = '/api/auth';

    return NextResponse.rewrite(url);
  }

  // Normally the JWT callback strips expired tokens before this point, so
  // UNAUTHENTICATED errors should be rare here (only a tight race condition).
  // Session clearing primarily happens client-side via TopToolBar.
  let shouldClearSession = false;
  let { plans, error } = await getPlansForHostname(request, logger, hostname);
  if (error) {
    if (hasUnauthenticatedErrors(error)) {
      logger.warn('Token expired or invalid, retrying without auth');
      const retryResult = await getPlansForHostname(request, logger, hostname, true);
      plans = retryResult.plans;
      error = retryResult.error;
      shouldClearSession = true;
    }
  }
  if (!plans || plans.length === 0) {
    logger.info('No plans for hostname');
    return NextResponse.rewrite(new URL('/404', request.url));
  }

  const { parsedLocale, parsedPlan, isLocaleCaseInvalid } = getLocaleAndPlan(pathname, plans);

  if (!parsedPlan) {
    logger.info(`Plan not found for path ${pathname} (${plans.length} possible plans)`);
    return NextResponse.rewrite(new URL('/404', request.url));
  }

  // A restricted plan exposes no identifier. Nothing downstream may substitute
  // a placeholder for it, because the RSC Apollo client turns the identifier
  // into a cache header that the backend rejects unless it names a real plan.
  const planIdentifier = parsedPlan.__typename === 'Plan' ? parsedPlan.identifier : undefined;
  const otherLanguages = 'otherLanguages' in parsedPlan ? parsedPlan.otherLanguages : [];

  requestScope.setTag('plan.identifier', planIdentifier ?? 'restricted');
  requestSpan?.setAttribute('plan.identifier', planIdentifier ?? 'restricted');
  requestScope.setTag('locale', parsedLocale);

  if (isLegacyPathStructure(pathname, parsedLocale, parsedPlan)) {
    const newPathname = convertPathnameFromLegacy(pathname, parsedLocale, parsedPlan);

    return NextResponse.redirect(new URL(newPathname, request.url));
  }

  if (isLocaleCaseInvalid) {
    const newPathname = convertPathnameFromInvalidLocaleCasing(pathname, parsedLocale);

    return NextResponse.redirect(new URL(newPathname, request.url));
  }

  const handleI18nRouting = createIntlMiddleware({
    locales: [parsedPlan.primaryLanguage, ...otherLanguages],
    defaultLocale: parsedPlan.primaryLanguage,
    localePrefix: 'as-needed',
    localeDetection: false,
  });

  if (parsedPlan.domain?.redirectToHostname) {
    const url = new URL(request.url);
    url.hostname = parsedPlan.domain.redirectToHostname;
    url.port = '';
    logger.info(`Redirecting to hostname: ${parsedPlan.domain.redirectToHostname}`);
    return NextResponse.redirect(url, { status: 301 });
  }

  const response = handleI18nRouting(request);

  if (shouldClearSession) {
    clearSessionCookies(response);
  }

  const availability = getDomainAvailability(parsedPlan);

  if (usesAccessGate(parsedPlan)) {
    // Served at the requested URL, so signing in returns the visitor to the page they asked for.
    const {
      planIdentifier: gatePlanIdentifier,
      planName,
      themeIdentifier,
      homePath,
      eligibilityText,
    } = getAccessGatePlan(parsedPlan);
    const params = new URLSearchParams({ plan: gatePlanIdentifier, planName, homePath });
    if (themeIdentifier) {
      params.set('theme', themeIdentifier);
    }
    if (eligibilityText) {
      params.set('eligibility', eligibilityText);
    }
    if (`/${stripLocaleAndPlan(parsedPlan, parsedLocale, pathname)}` === ACCESS_APPROVED_PATH) {
      params.set(ACCESS_APPROVED_PARAM, 'true');
    }
    const rewrittenUrl = new URL(
      `/root/${hostname}/${parsedLocale}${SIGN_IN_REQUIRED_PATH}?${params.toString()}`,
      request.url
    );

    return rewriteUrl(request, response, hostUrl, rewrittenUrl, planIdentifier);
  }

  if (!isPlanAvailable(parsedPlan)) {
    // The backend names the page to render; the message is optional and usually absent.
    const params = new URLSearchParams({ status: availability });
    const message = getStatusMessage(parsedPlan);

    if (message) {
      params.set('message', message);
    }

    const rewrittenUrl = new URL(
      `/root/${hostname}/${parsedLocale}${UNPUBLISHED_PATH}?${params.toString()}`,
      request.url
    );

    return rewriteUrl(request, response, hostUrl, rewrittenUrl, planIdentifier);
  }

  const searchParams = getSearchParamsString(request);
  const strippedPath = stripLocaleAndPlan(parsedPlan, parsedLocale, pathname);
  const rewrittenUrl = new URL(
    `/root/${hostname}/${parsedLocale}/${parsedPlan.id}/${strippedPath}${searchParams}`,
    request.url
  );

  return setMatomoAnalyticsUrl(
    rewriteUrl(request, response, hostUrl, rewrittenUrl, planIdentifier),
    parsedPlan
  );
});

async function proxy(...args: Parameters<typeof handleRequest>) {
  return applyWatchSecurityHeaders(await handleRequest(...args), args[0]);
}

export default proxy;
