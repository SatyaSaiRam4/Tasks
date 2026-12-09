import { baseApi } from '../../api/baseApi';

export type NewsLang = 'te' | 'en' | 'all';

/** One headline: the story itself stays on the publisher's site. */
export interface Headline {
  title: string;
  url: string;
  source: string;
  lang: 'te' | 'en';
  published_at: string | null;
  /** The publisher's own short summary from its feed, when it gives one. */
  summary: string | null;
  /** The story's picture (https), when the feed has one. */
  image: string | null;
}

export interface News {
  items: Headline[];
  updated_at: string | null;
}

export const newsApi = baseApi.injectEndpoints({
  endpoints: builder => ({
    // The server refreshes headlines every 30 minutes; keep them a while here too.
    getNews: builder.query<News, NewsLang>({
      query: lang => ({ url: '/news', params: { lang } }),
      keepUnusedDataFor: 600,
    }),
  }),
});

export const { useGetNewsQuery } = newsApi;
