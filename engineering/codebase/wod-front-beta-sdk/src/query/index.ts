// @wod-beta/ui/query — data layer over TanStack Query v5. A thin, opinionated wrapper: house
// QueryClient defaults + a configurable retry policy (from `foundation/resilience`), raw→domain
// query / mutation / batch / paginated / lazy / infinite / suspense hooks that coerce failures to the
// SDK `ApiError`, an imperative cache accessor, intent-based prefetch, opt-in localStorage persistence,
// a dev-only devtools mount, and a `QueryProgressBridge` that drives the router's manual heartbeat
// while requests are in flight. Mutations are passive by default (`useAppMutation` — server-confirmed
// reconcile only); `useOptimisticMutation` opts into the canonical cancel → snapshot → patch →
// rollback-on-error → invalidate-on-settle flow, patching one or more cached targets per mutation.
//
// `@tanstack/react-query` is an OPTIONAL peer — this subpath carries it so every other entry stays
// RQ-free (mirrors how `/router` isolates react-router-dom). Apps declare their own per-resource
// endpoint factories over `defineEndpoint` (key + fetcher typed once — the data-layer parallel to the
// router's `paths`/`definePath`); the factories and their `queryKeys` hierarchies stay app-local and
// are NOT exported here. Test helpers live at `@wod-beta/ui/query/testing` (kept out of this
// runtime barrel).

// Foundation
export {
  createQueryClient,
  type CreateQueryClientOptions,
  type AppQueryMeta,
  type QueryErrorContext,
} from './CreateQueryClient';
export { QueryProvider } from './QueryProvider';
export { toApiError } from './ToApiError';
export { defineEndpoint, type Endpoint, type EndpointFn } from './Endpoints';

// Core hooks
export { useAppQuery, type UseAppQueryOptions } from './UseAppQuery';
export { useAppInfiniteQuery, type UseAppInfiniteQueryOptions } from './UseAppInfiniteQuery';
export { useAppMutation, type UseAppMutationOptions } from './UseAppMutation';
export {
  useOptimisticMutation,
  type UseOptimisticMutationOptions,
  type OptimisticTarget,
} from './UseOptimisticMutation';
export { useAppQueries, type UseAppQueriesOptions, type AppQueriesEntry, type AppQueryResult } from './UseAppQueries';
export { useAppPaginatedQuery, type UseAppPaginatedQueryOptions } from './UseAppPaginatedQuery';
export { byPageToken, pageItems } from './PageHelpers';
export { useAppLazyQuery, type UseAppLazyQueryOptions } from './UseAppLazyQuery';
export { useQueryCache, type QueryCacheApi, type QueryCachePrefetch } from './UseQueryCache';
export { useRefresh, type UseRefreshOptions, type UseRefreshResult } from './UseRefresh';

// Prefetch + suspense
export { usePrefetchQuery, prefetchProps, type PrefetchTarget, type PrefetchProps } from './UsePrefetchQuery';
export { useAppSuspenseQuery, type AppSuspenseQueryOptions } from './UseAppSuspenseQuery';

// Integrations
export { QueryProgressBridge } from './QueryProgressBridge';
export { QueryDevtools } from './Devtools';
export { setupQueryPersistence, type SetupQueryPersistenceOptions, type QueryPersistenceHandle } from './Persistence';
