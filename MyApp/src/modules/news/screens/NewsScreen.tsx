import React, { useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors, font, radius, spacing, type as t } from '../../../theme';
import { Screen } from '../../../components/Screen';
import { ScreenHeader } from '../../../components/ScreenHeader';
import { Segmented } from '../../../components/Controls';
import { EmptyState, ErrorState, FadeIn, SkeletonList } from '../../../components/Feedback';
import { getErrorMessage } from '../../../utils/apiError';
import { formatDayMonth, toDateKey } from '../../../utils/date';
import { NEWS_LANG_STORAGE_KEY } from '../../../utils/storage';
import { useGetNewsQuery, type Headline, type NewsLang } from '../newsApi';

const LANGS: { value: NewsLang; label: string }[] = [
  { value: 'te', label: 'తెలుగు' },
  { value: 'en', label: 'English' },
  { value: 'all', label: 'Both' },
];

/** "5 min ago", "3 h ago", "Yesterday", or the date. */
function ago(iso: string | null): string {
  if (!iso) return '';
  const then = new Date(iso);
  const minutes = Math.round((Date.now() - then.getTime()) / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 24 * 60) return `${Math.round(minutes / 60)} h ago`;
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (toDateKey(then) === toDateKey(yesterday)) return 'Yesterday';
  return formatDayMonth(toDateKey(then));
}

/** Stories open on the publisher's own site, in the browser. */
function openStory(url: string) {
  if (!url.startsWith('https://')) return;
  Linking.openURL(url).catch(() => undefined);
}

/**
 * Today's headlines in Telugu and English, from publishers' public feeds
 * (BBC Telugu, Sakshi, NTV Telugu, The Hindu, BBC News). Opened from Melo's
 * corner on Home. The language choice is remembered on this phone.
 */
export function NewsScreen() {
  const [lang, setLang] = useState<NewsLang | null>(null);
  useEffect(() => {
    AsyncStorage.getItem(NEWS_LANG_STORAGE_KEY)
      .catch(() => null)
      .then(saved => setLang(saved === 'te' || saved === 'en' || saved === 'all' ? saved : 'all'));
  }, []);
  const choose = (next: NewsLang) => {
    setLang(next);
    AsyncStorage.setItem(NEWS_LANG_STORAGE_KEY, next).catch(() => undefined);
  };

  const { data, isLoading, isError, error, refetch, isFetching } = useGetNewsQuery(lang ?? 'all', { skip: !lang });
  const loading = !lang || isLoading || (isFetching && !data);

  return (
    <Screen onRefresh={refetch} refreshing={isFetching && !loading}>
      <ScreenHeader title="News" subtitle={data?.updated_at ? `Updated ${ago(data.updated_at).toLowerCase()}` : 'Today’s headlines'} />
      <Segmented options={LANGS} value={lang ?? 'all'} onChange={choose} style={styles.langs} />
      {loading ? (
        <SkeletonList count={6} height={74} />
      ) : isError || !data ? (
        <ErrorState message={getErrorMessage(error, 'Could not load the news.')} onRetry={refetch} />
      ) : !data.items.length ? (
        <EmptyState icon="info" title="No headlines right now" message="Pull down to try again in a little while." />
      ) : (
        <FadeIn>
          <View style={styles.list}>
            {data.items.map((h, i) => (
              <Story key={h.url} item={h} last={i === data.items.length - 1} />
            ))}
          </View>
          <Text style={[t.caption, styles.note]}>Headlines from the publishers’ public feeds. Tap one to read it on their site.</Text>
        </FadeIn>
      )}
    </Screen>
  );
}

function Story({ item, last }: { item: Headline; last: boolean }) {
  const when = ago(item.published_at);
  return (
    <Pressable
      onPress={() => openStory(item.url)}
      accessibilityRole="link"
      accessibilityLabel={`${item.title}. ${item.source}${when ? `, ${when}` : ''}. Opens in your browser.`}
      style={({ pressed }) => [styles.story, !last && styles.divider, pressed && styles.pressed]}
    >
      <Text style={styles.title} numberOfLines={4}>
        {item.title}
      </Text>
      <Text style={styles.meta} numberOfLines={1}>
        {item.source}
        {when ? ` · ${when}` : ''}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  langs: {
    marginBottom: spacing.lg,
  },
  list: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderStrong,
    paddingHorizontal: spacing.lg,
  },
  story: {
    paddingVertical: spacing.md + 2,
    gap: 4,
  },
  divider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.divider,
  },
  pressed: {
    opacity: 0.6,
  },
  title: {
    ...t.bodyStrong,
    lineHeight: 22,
  },
  meta: {
    ...font.semibold,
    fontSize: 11.5,
    letterSpacing: 0.3,
    color: colors.gold,
  },
  note: {
    textAlign: 'center',
    marginTop: spacing.lg,
    marginBottom: spacing.xl,
  },
});
