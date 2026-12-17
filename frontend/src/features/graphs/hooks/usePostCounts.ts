import { baseApi } from '@/api/baseApi';
import type { PostCountsResponse } from '../lib/postCounts';

const postCountsApi = baseApi.injectEndpoints({
  endpoints: builder => ({
    getPostCounts: builder.query<PostCountsResponse, string>({
      query: symbol => ({
        url: 'core/post-counts/',
        method: 'GET',
        params: { symbol },
      }),
    }),
  }),
});

export const { useGetPostCountsQuery } = postCountsApi;

// Server has no usable key: nothing to show, not even a message.
const HIDDEN_REASONS = new Set(['not_configured', 'invalid_key']);

export type PostCountsState =
  | { status: 'hidden' }
  | { status: 'no-data' }
  | { status: 'ready'; data: PostCountsResponse };

/**
 * Loads daily post counts for a symbol.
 *
 * The indicator stays hidden while loading, on request errors and when the
 * server has no usable key. It shows "no data" when the server could not return
 * counts for this symbol.
 */
export function usePostCounts(
  symbol: string | undefined,
  enabled: boolean
): PostCountsState {
  const { data } = useGetPostCountsQuery(symbol ?? '', {
    skip: !enabled || !symbol,
  });

  if (!enabled || !data) return { status: 'hidden' };
  if (!data.available) {
    return HIDDEN_REASONS.has(data.reason)
      ? { status: 'hidden' }
      : { status: 'no-data' };
  }
  return { status: 'ready', data };
}
