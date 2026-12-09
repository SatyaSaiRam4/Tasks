import React, { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors, font, radius, spacing, type as t } from '../../../theme';
import { Screen } from '../../../components/Screen';
import { ScreenHeader } from '../../../components/ScreenHeader';
import { Segmented } from '../../../components/Controls';
import { EmptyState, ErrorState, FadeIn, SkeletonList } from '../../../components/Feedback';
import { getErrorMessage } from '../../../utils/apiError';
import { formatDayMonth, toDateKey } from '../../../utils/date';
import { NEWS_LANG_STORAGE_KEY } from '../../../utils/storage';
import type { RootStackParamList } from '../../../navigation/RootNavigator';
import { useGetNewsQuery, type Headline, type NewsLang } from '../newsApi';

type Nav = NativeStackNavigationProp<RootStackParamList>;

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

/**
 * Today's headlines in Telugu and English, from publishers' public feeds
 * (BBC Telugu, Sakshi, NTV Telugu, The Hindu, BBC News), each with the
 * publisher's own summary and picture. Tapping one reads the full story
 * inside Memo (NewsArticleScreen). Opened from Melo's corner on Home. The
 * language choice is remembered on this phone.
 */
export function NewsScreen() {
  const navigation = useNavigation<Nav>();
  const read = (h: Headline) => {
    if (h.url.startsWith('https://')) navigation.navigate('NewsArticle', { url: h.url, source: h.source });
  };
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
          <Lead item={data.items[0]} onPress={() => read(data.items[0])} />
          {data.items.length > 1 ? (
            <View style={styles.list}>
              {data.items.slice(1).map((h, i, rest) => (
                <Story key={h.url} item={h} last={i === rest.length - 1} onPress={() => read(h)} />
              ))}
            </View>
          ) : null}
          <Text style={[t.caption, styles.note]}>From the publishers’ public feeds. Stories open as the publisher shows them.</Text>
        </FadeIn>
      )}
    </Screen>
  );
}

function Meta({ item }: { item: Headline }) {
  const when = ago(item.published_at);
  return (
    <Text style={styles.meta} numberOfLines={1}>
      {item.source}
      {when ? ` · ${when}` : ''}
    </Text>
  );
}

/** A picture that quietly disappears if it fails to load. */
function Picture({ uri, style }: { uri: string | null; style: object }) {
  const [broken, setBroken] = useState(false);
  if (!uri || broken) return null;
  return <Image source={{ uri }} style={style} resizeMode="cover" onError={() => setBroken(true)} accessibilityIgnoresInvertColors />;
}

/** The newest story, large, with its picture on top. */
function Lead({ item, onPress }: { item: Headline; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${item.title}. ${item.source}. Read the story.`}
      style={({ pressed }) => [styles.lead, pressed && styles.pressed]}
    >
      <Picture uri={item.image} style={styles.leadImage} />
      <View style={styles.leadBody}>
        <Meta item={item} />
        <Text style={styles.leadTitle} numberOfLines={4}>
          {item.title}
        </Text>
        {item.summary ? (
          <Text style={styles.summary} numberOfLines={3}>
            {item.summary}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

function Story({ item, last, onPress }: { item: Headline; last: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${item.title}. ${item.source}. Read the story.`}
      style={({ pressed }) => [styles.story, !last && styles.divider, pressed && styles.pressed]}
    >
      <View style={styles.storyText}>
        <Text style={styles.title} numberOfLines={3}>
          {item.title}
        </Text>
        {item.summary ? (
          <Text style={styles.summary} numberOfLines={2}>
            {item.summary}
          </Text>
        ) : null}
        <Meta item={item} />
      </View>
      <Picture uri={item.image} style={styles.thumb} />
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
  lead: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.goldLine,
    overflow: 'hidden',
    marginBottom: spacing.lg,
  },
  leadImage: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: colors.surfaceAlt,
  },
  leadBody: {
    padding: spacing.lg,
    gap: 6,
  },
  leadTitle: {
    ...font.serif,
    fontSize: 22,
    lineHeight: 28,
    color: colors.text,
  },
  summary: {
    ...t.caption,
    lineHeight: 19,
  },
  story: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    paddingVertical: spacing.md + 2,
  },
  storyText: {
    flex: 1,
    gap: 4,
  },
  thumb: {
    width: 84,
    height: 84,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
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
