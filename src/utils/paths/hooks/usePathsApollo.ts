import { use, useCallback } from 'react';

import {
  type DocumentNode,
  NetworkStatus,
  type OperationVariables,
  type TypedDocumentNode,
} from '@apollo/client';
import {
  type SkipToken,
  skipToken,
  useMutation,
  useQuery,
  useReactiveVar,
} from '@apollo/client/react';

import { usePathsApolloClient } from '@/components/providers/PathsApolloProvider';
import { usePathsPreload } from '@/components/providers/PathsPreloadProvider';
import { pathsSessionVersionVar } from '@/utils/paths/paths-session';
import { getPreloadKey } from '@/utils/paths/preload-key';

/**
 * Like `useQuery` without `returnPartialData`, data is either complete,
 * streaming or empty.
 */
type PathsQueryResult<TData, TVariables extends OperationVariables> = useQuery.Result<
  TData,
  TVariables,
  'empty' | 'complete' | 'streaming'
>;

/*
 * Apollo's own hook signatures resolve options and variables through
 * conditional types that TypeScript cannot evaluate for a generic wrapper.
 * These aliases give the hooks a plain signature for forwarding; the wrappers
 * below keep the strict signatures for their callers.
 */
const useQueryWithOptions = useQuery as unknown as <TData, TVariables extends OperationVariables>(
  query: DocumentNode | TypedDocumentNode<TData, TVariables>,
  options: useQuery.Options<NoInfer<TData>, NoInfer<TVariables>> | SkipToken
) => PathsQueryResult<TData, TVariables>;

const useMutationWithOptions = useMutation as unknown as <
  TData,
  TVariables extends OperationVariables,
>(
  mutation: DocumentNode | TypedDocumentNode<TData, TVariables>,
  options: useMutation.Options<NoInfer<TData>, NoInfer<TVariables>>
) => useMutation.ResultTuple<TData, TVariables>;

type PathsQueryOptions<TData, TVariables extends OperationVariables> = Omit<
  useQuery.Options<NoInfer<TData>, NoInfer<TVariables>>,
  'client' | 'skip'
>;

type PathsMutationOptions<TData, TVariables extends OperationVariables> = Omit<
  useMutation.Options<NoInfer<TData>, NoInfer<TVariables>>,
  'client'
>;

/**
 * `useQuery` against the Paths API client from `PathsApolloProvider`.
 *
 * Without a Paths instance the query is skipped and stays in its initial
 * state.
 */
export function usePathsQuery<
  TData = unknown,
  TVariables extends OperationVariables = OperationVariables,
>(
  query: DocumentNode | TypedDocumentNode<TData, TVariables>,
  // Like `useQuery`, options are required when the query has required variables
  ...[options]: Record<string, never> extends TVariables
    ? [options?: PathsQueryOptions<TData, TVariables> | SkipToken]
    : [options: PathsQueryOptions<TData, TVariables> | SkipToken]
): PathsQueryResult<TData, TVariables> {
  const client = usePathsApolloClient();
  // A bare skipToken selects the default Watch client, whose Next.js integration
  // adds React hooks. Keep the same Paths client and hook order when resuming.
  const queryOptions = options === skipToken ? { fetchPolicy: 'standby' } : options;
  return useQueryWithOptions<TData, TVariables>(
    query,
    client ? ({ ...queryOptions, client } as useQuery.Options<TData, TVariables>) : skipToken
  );
}

/**
 * `useMutation` against the Paths API client from `PathsApolloProvider`.
 *
 * Without a Paths instance, running the mutation rejects instead of sending
 * it to the Watch API.
 */
export function usePathsMutation<
  TData = unknown,
  TVariables extends OperationVariables = OperationVariables,
>(
  mutation: DocumentNode | TypedDocumentNode<TData, TVariables>,
  options: PathsMutationOptions<TData, TVariables> = {}
): useMutation.ResultTuple<TData, TVariables> {
  const client = usePathsApolloClient();
  const [execute, result] = useMutationWithOptions<TData, TVariables>(mutation, {
    ...options,
    client: client ?? undefined,
  });

  const executeOnPaths = useCallback(
    (...args: Parameters<typeof execute>) => {
      if (!client) {
        return Promise.reject(new Error('No Paths instance for this plan'));
      }
      // Rejects on failure, so the session changed only when this resolves
      return execute(...args).then((executed) => {
        pathsSessionVersionVar(pathsSessionVersionVar() + 1);
        return executed;
      });
    },
    [client, execute]
  ) as typeof execute;

  return [executeOnPaths, result];
}

/**
 * The page's preloaded data for this query and variables, if any. Suspends
 * until it has arrived.
 */
function usePreloadedPathsData<TData>(
  query: DocumentNode,
  variables: OperationVariables | undefined
) {
  const preload = usePathsPreload();
  if (!preload || !variables) return null;
  const queries = use(preload.queries);
  const pending = queries[getPreloadKey(query, variables)];
  if (pending === undefined) return null;
  const data = use(pending) as TData | null;
  return data !== null ? { data, sessionVersion: preload.sessionVersion } : null;
}

/**
 * `usePathsQuery` for a block whose data the page can preload on the server
 * (see `preloadPathsQueries`). Wrap the block in `Suspense`: it suspends
 * until the preloaded data for its variables has arrived.
 *
 * While the variables match and the Paths session is unchanged, the
 * preloaded data is the result and nothing is fetched; nothing is written to
 * the cache either, so this works with any fetch policy. Once a Paths
 * mutation changes the session, the query runs as usual, with the preloaded
 * data shown as refetching meanwhile.
 */
export function usePreloadedPathsQuery<
  TData = unknown,
  TVariables extends OperationVariables = OperationVariables,
>(
  query: DocumentNode | TypedDocumentNode<TData, TVariables>,
  options: (PathsQueryOptions<TData, TVariables> & { variables: TVariables }) | SkipToken
): PathsQueryResult<TData, TVariables> {
  const preloaded = usePreloadedPathsData<TData>(
    query,
    options === skipToken ? undefined : options.variables
  );
  const sessionVersion = useReactiveVar(pathsSessionVersionVar);
  const preloadIsCurrent = preloaded !== null && preloaded.sessionVersion === sessionVersion;

  // Keep the variables available for refetch while the server data is current.
  const result = usePathsQuery<TData, TVariables>(
    query,
    preloadIsCurrent && options !== skipToken
      ? {
          ...options,
          initialFetchPolicy: options.initialFetchPolicy ?? options.fetchPolicy,
          fetchPolicy: 'standby',
        }
      : options
  );

  if (!preloaded) return result;
  if (preloadIsCurrent) {
    return {
      ...result,
      data: preloaded.data,
      dataState: 'complete',
      loading: false,
      networkStatus: NetworkStatus.ready,
    };
  }
  if (result.data === undefined && result.loading) {
    return {
      ...result,
      data: preloaded.data,
      previousData: preloaded.data,
      dataState: 'complete',
      networkStatus: NetworkStatus.refetch,
    };
  }
  return result;
}
