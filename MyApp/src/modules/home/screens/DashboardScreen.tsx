import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MAX_FONT_SCALE } from '../../../app/react-native';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { CompositeNavigationProp } from '@react-navigation/native';
import { brand, colors, font, gradients, radius, spacing, type as t, withAlpha } from '../../../theme';
import { Screen } from '../../../components/Screen';
import { Card } from '../../../components/Card';
import { RealIcon } from '../../../components/RealIcon';
import { ErrorState, FadeIn, Skeleton } from '../../../components/Feedback';
import { Glow, Sheen } from '../../../components/Gradient';
import { Icon } from '../../../components/Icon';
import { AnimatedNumber, ProgressRing } from '../../../components/Progress';
import { useMotion } from '../../../hooks/useMotion';
import { TopBar } from '../../../components/ScreenHeader';
import { useLoop } from '../../../animations';
import { useCelebration } from '../../../components/Celebration';
import { getErrorMessage } from '../../../utils/apiError';
import { formatDateTime } from '../../../utils/date';
import { useGetDashboardQuery, useGetTrackCompletionsQuery } from '../../streaks/streaksApi';
import { useListTracksQuery, type Track } from '../../routines/routinesApi';
import { categoryColor } from '../../routines/components';
import { BadgeStrip, useBadges } from '../../streaks/Tiers';
import { hasQueuedForHome, subscribeHomeQueue, takeQueuedForHome } from '../../streaks/homeQueue';
import { MELO_MAX_HEIGHT, MELO_MIN_HEIGHT, MeloCorner } from '../../satya/MeloCorner';
import { NewsTicker } from '../../news/NewsTicker';
import { meloMood, satyaMessage } from '../../satya/messages';
import { useAppSelector } from '../../../app/hooks';
import { selectIsNewUser } from '../../auth/authSlice';
import type { MainTabParamList, RootStackParamList } from '../../../navigation/RootNavigator';
import { REWARDS_ENABLED } from '../../../config/env';

type Nav = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'HomeTab'>,
  NativeStackNavigationProp<RootStackParamList>
>;
const SEEN_COMPLETIONS_KEY = '@rememberly/seen_track_completions';

/**
 * Home, as simple as it gets: the streak in the middle, then two cards —
 * the user's goals (tap one to open it) and the next reminder. Each card's
 * arrow opens its full tab. Melo lives in his corner at the bottom.
 */
export function DashboardScreen() {
  const navigation = useNavigation<Nav>();
  const { data, isLoading, isError, error, refetch, isFetching } = useGetDashboardQuery();
  const completions = useGetTrackCompletionsQuery();
  const tracks = useListTracksQuery();
  // Two goal tiles side by side need about 360dp at normal text size; on
  // narrower phones, or with the system font turned up, each gets its own row.
  const { width, height, fontScale } = useWindowDimensions();
  const oneColumn = width / Math.min(Math.max(fontScale, 1), MAX_FONT_SCALE) < 360;
  // Home should fit the screen without scrolling. On shorter phones (or with
  // big system text) the streak card tightens up, and Melo takes only the
  // room that's left under the cards, or stays out if there isn't enough.
  const compact = height / Math.min(Math.max(fontScale, 1), MAX_FONT_SCALE) < 820;
  const [meloRoom, setMeloRoom] = useState(0);
  const meloHeight = Math.min(MELO_MAX_HEIGHT, meloRoom - spacing.md);
  const { celebrate } = useCelebration();
  const best = data?.streak.best_streak;
  const meloOnHome = useAppSelector(s => s.preferences.satyaEnabled);
  // A new user's first welcome story and tour run over Home: Melo's corner
  // (his animation and the weather) waits until they're done, then he
  // arrives. A tour replayed from Settings leaves him playing.
  const isNewUser = useAppSelector(selectIsNewUser);
  const tourReplay = useAppSelector(s => s.preferences.tourReplay);
  const firstTour = isNewUser && !tourReplay;

  // A new badge is revealed here, the first time Home is on screen after it
  // was earned: in its place in the streak card the locked (stone) badge
  // shakes, cracks and breaks open, chips flying, into the gold medal; then
  // its congratulations card opens. Until then it looks locked everywhere.
  const badges = useBadges(best ?? 0);
  const focused = useIsFocused();
  // Never behind another card (e.g. "+1 streak" right after a tick on Home).
  const { active: celebrating } = useCelebration();
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [reveal, setReveal] = useState(-1);
  const pending = best === undefined ? -1 : badges.pending;
  useEffect(() => {
    if (!focused) {
      setReveal(-1); // left Home mid-reveal: it plays again next time
      return;
    }
    if (pending < 0 || celebrating || reveal >= 0) return;
    // Bring the streak card into view, let any closing card fade away, then begin.
    scroller.current?.scrollTo({ y: 0, animated: true });
    const id = setTimeout(() => setReveal(pending), 1000);
    return () => clearTimeout(id);
  }, [focused, pending, celebrating, reveal]);
  // Achievements earned elsewhere wait for Home too, after any badge reveal.
  const [queued, setQueued] = useState(hasQueuedForHome());
  useEffect(() => subscribeHomeQueue(() => setQueued(hasQueuedForHome())), []);
  useEffect(() => {
    if (!focused || !queued || celebrating || reveal >= 0 || pending >= 0) return;
    const id = setTimeout(() => {
      takeQueuedForHome().forEach(spec => celebrate(spec));
      setQueued(false);
    }, 900);
    return () => clearTimeout(id);
  }, [focused, queued, celebrating, reveal, pending, celebrate]);

  const onRevealed = useCallback(
    (index: number) => {
      setReveal(-1);
      badges.congratulate(index);
    },
    [badges],
  );
  const celebrated = useRef(false);

  // Celebrate finished categories the user hasn't seen yet (after any badge
  // reveal, so nothing ever covers it).
  useEffect(() => {
    if (!completions.data?.length || celebrated.current || reveal >= 0 || pending >= 0) return;
    celebrated.current = true;
    AsyncStorage.getItem(SEEN_COMPLETIONS_KEY)
      .then(raw => {
        const seen = new Set<string>(raw ? JSON.parse(raw) : []);
        for (const c of completions.data!.filter(x => !seen.has(x.id) && x.required_total > 0)) {
          celebrate({
            icon: 'trophy',
            tone: c.is_perfect ? 'streak' : 'success',
            eyebrow: 'Goal reached',
            title: c.track_name,
            subtitle: c.is_perfect
              ? `${c.duration_days} days, every habit done. Amazing!`
              : `You did ${Math.round((100 * c.completed_total) / c.required_total)}% of your daily habits.`,
            stats: c.bonus_points ? [{ label: 'Bonus', value: `+${c.bonus_points}` }] : undefined,
          });
        }
        completions.data!.forEach(c => seen.add(c.id));
        return AsyncStorage.setItem(SEEN_COMPLETIONS_KEY, JSON.stringify([...seen]));
      })
      .catch(() => undefined);
  }, [completions.data, celebrate, reveal, pending]);

  if (isLoading) {
    return (
      <Screen>
        <TopBar />
        <Skeleton height={220} rounded={radius.xl} style={styles.skelTop} />
        <Skeleton height={160} rounded={radius.lg} />
      </Screen>
    );
  }

  if (isError || !data) {
    return (
      <Screen>
        <TopBar />
        <ErrorState message={getErrorMessage(error, 'Could not load your home screen.')} onRetry={refetch} />
      </Screen>
    );
  }

  const { streak } = data;
  // Pull to refresh brings in goals made on another phone too.
  const refresh = () => {
    refetch();
    tracks.refetch();
  };
  const nextReminder = data.upcoming_reminders[0];
  const goals = (tracks.data ?? []).filter(tr => tr.status === 'ACTIVE' || tr.status === 'UPCOMING');
  // At most six tiles keep Home on one screen; the last one opens the rest.
  const shown = goals.length > MAX_TILES ? goals.slice(0, MAX_TILES - 1) : goals;
  const hidden = goals.length - shown.length;

  return (
    <Screen onRefresh={refresh} refreshing={isFetching && !isLoading} scrollRef={scroller}>
      <TopBar />

      <FadeIn>
        <NewsTicker onOpen={() => navigation.navigate('News')} />
      </FadeIn>

      <FadeIn>
        <StreakHero
          compact={compact}
          count={streak.current_streak}
          best={streak.best_streak}
          today={streak.today.plans_done}
          lit={streak.today.plans_done > 0}
          hint={tracks.isLoading ? null : streakHint(streak.best_streak, goals.length, streak.today.plans_due, streak.today.plans_done)}
          onPress={() => navigation.navigate('Consistency')}
          onWallet={() => navigation.navigate('Wallet')}
          reveal={reveal}
          onRevealed={onRevealed}
        />
      </FadeIn>

      <FadeIn index={1}>
        <HomeCard icon="target" title="My goals" meta={goals.length ? `${goals.length} / 10` : undefined} onOpen={() => navigation.navigate('RoutinesTab')}>
          <View style={styles.tiles}>
            {shown.map(tr => (
              <GoalTile key={tr.id} track={tr} wide={oneColumn} onPress={() => navigation.navigate('TrackDetail', { trackId: tr.id })} />
            ))}
            {hidden > 0 ? <MoreTile count={hidden} wide={oneColumn} onPress={() => navigation.navigate('RoutinesTab')} /> : null}
            {!goals.length ? <MoreTile label="Create your first goal" wide={oneColumn} onPress={() => navigation.navigate('TrackEditor')} add /> : null}
          </View>
        </HomeCard>
      </FadeIn>

      <FadeIn index={2}>
        <HomeCard icon="bell" title="Next reminder" onOpen={() => navigation.navigate('RemindersTab')}>
          <Pressable
            onPress={() => (nextReminder ? navigation.navigate('ReminderEditor', { reminderId: nextReminder.id }) : navigation.navigate('ReminderEditor'))}
            style={({ pressed }) => [styles.reminder, pressed && styles.pressed]}
            accessibilityRole="button"
          >
            <View style={styles.flex}>
              <Text style={t.bodyStrong} numberOfLines={1}>
                {nextReminder ? nextReminder.title : 'No reminders yet'}
              </Text>
              <Text style={[t.caption, styles.rowSub]}>{nextReminder ? formatDateTime(nextReminder.remind_at) : 'Tap to add one'}</Text>
            </View>
            {nextReminder?.alarm_enabled ? <Icon name="bell" size={16} color={colors.danger} /> : null}
            {!nextReminder ? <Icon name="plus" size={18} color={colors.gold} /> : null}
          </Pressable>
        </HomeCard>
      </FadeIn>

      {/* Melo's corner: he lives at the bottom of Home (off in Settings → Melo on Home). */}
      {meloOnHome && !firstTour ? (
        <FadeIn index={3} style={styles.meloRoom}>
          <View style={styles.meloRoom} onLayout={e => setMeloRoom(Math.floor(e.nativeEvent.layout.height))}>
            {meloHeight >= MELO_MIN_HEIGHT ? <MeloCorner tip={satyaMessage(data)} mood={meloMood(data)} height={meloHeight} /> : null}
          </View>
        </FadeIn>
      ) : null}
    </Screen>
  );
}

const MAX_TILES = 6;

/**
 * One plain line under the streak, for people still learning how it works
 * (until the first badge, a best streak of 7): what to do today to earn it.
 */
function streakHint(best: number, goals: number, due: number, done: number): string | null {
  if (best >= 7) return null;
  if (due) return done < due ? 'Tick all of a goal’s habits today to get +1 streak' : 'All done today! Come back tomorrow for more';
  return goals ? 'Add daily habits to a goal to earn streaks' : 'Create a goal to start your streak';
}

/** The streak card: today's points, the animated flame with the total, the best; then the wallet hint (while rewards are on). */
function StreakHero({
  compact,
  count,
  best,
  today,
  lit,
  hint,
  onPress,
  onWallet,
  reveal,
  onRevealed,
}: {
  compact: boolean;
  count: number;
  best: number;
  today: number;
  lit: boolean;
  hint: string | null;
  onPress: () => void;
  onWallet: () => void;
  reveal: number;
  onRevealed: (index: number) => void;
}) {
  return (
    <Card tone="hero" onPress={onPress} contentStyle={[styles.streak, compact && styles.streakCompact]} accessibilityLabel={`Streak ${count}. Today plus ${today}. Best ${best}.${hint ? ` ${hint}.` : ''} Open streak history.`}>
      <Glow color={brand.ember} size={280} intensity={0.18} style={styles.streakGlow} />
      <View style={styles.streakRow}>
        <Stat label="Today" value={`+${today}`} compact={compact} />
        <View style={styles.streakCenter}>
          <Flame lit={lit} small={compact} />
          <AnimatedNumber value={count} style={[styles.count, compact && styles.countCompact]} />
          <Text style={styles.streakLabel}>Streak</Text>
        </View>
        <Stat label="Best" value={String(best)} compact={compact} />
      </View>
      {hint ? (
        <Text style={styles.hint} maxFontSizeMultiplier={1.15}>
          {hint}
        </Text>
      ) : null}
      <View style={styles.badges}>
        <BadgeStrip best={best} size={28} labels={compact ? undefined : 'hero'} reveal={reveal} onRevealed={onRevealed} />
      </View>
      {REWARDS_ENABLED ? (
        <Pressable onPress={onWallet} style={({ pressed }) => [styles.quote, pressed && styles.pressed]} accessibilityRole="button" accessibilityLabel="Earn money with streaks. Open Wallet.">
          <RealIcon name="coin" size={20} />
          <Text style={styles.quoteText}>Earn money with streaks</Text>
          <Icon name="chevron-right" size={14} color={colors.heroTextTertiary} />
        </Pressable>
      ) : null}
    </Card>
  );
}

function Stat({ label, value, compact }: { label: string; value: string; compact: boolean }) {
  return (
    <View style={[styles.stat, compact && styles.statCompact]}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

/**
 * A living flame: it flickers and sways, its glow breathes, and embers drift
 * up from it. Brighter once a goal is done for today.
 */
function Flame({ lit, small }: { lit: boolean; small?: boolean }) {
  const flicker = useLoop(700);
  const sway = useLoop(2300);
  const breathe = useLoop(3200);
  const scaleY = flicker.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1.07] });
  const scaleX = flicker.interpolate({ inputRange: [0, 1], outputRange: [1.03, 0.97] });
  const rotate = sway.interpolate({ inputRange: [0, 1], outputRange: ['-4deg', '4deg'] });
  const glow = breathe.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1.2] });
  return (
    <View style={[styles.flame, small && styles.flameSmall]}>
      <Animated.View style={[styles.flameGlow, { transform: [{ scale: glow }] }]}>
        <Glow color={brand.ember} size={130} intensity={lit ? 0.75 : 0.4} />
      </Animated.View>
      <Ember delay={0} x={-14} />
      <Ember delay={700} x={10} />
      <Ember delay={1400} x={-2} />
      <Animated.View style={{ transform: [{ translateY: 6 }, { rotate }, { scaleX }, { scaleY }, { translateY: -6 }] }}>
        <RealIcon name="flame" size={70} />
      </Animated.View>
    </View>
  );
}

/** A spark that rises from the flame and fades out, over and over. */
function Ember({ delay, x }: { delay: number; x: number }) {
  const { reduced } = useMotion();
  const rise = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(rise, { toValue: 1, duration: 2100, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(rise, { toValue: 0, duration: 0, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [delay, reduced, rise]);
  if (reduced) return null;
  return (
    <Animated.View
      style={[
        styles.ember,
        {
          opacity: rise.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 1, 0] }),
          transform: [
            { translateX: rise.interpolate({ inputRange: [0, 1], outputRange: [x, x * 1.6] }) },
            { translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [0, -46] }) },
            { scale: rise.interpolate({ inputRange: [0, 1], outputRange: [1, 0.4] }) },
          ],
        },
      ]}
    />
  );
}

/** A Home card: icon, title, optional count and an arrow that opens the full tab. */
function HomeCard({
  icon,
  title,
  meta,
  onOpen,
  children,
}: {
  icon: 'target' | 'bell';
  title: string;
  meta?: string;
  onOpen: () => void;
  children: React.ReactNode;
}) {
  return (
    <Card padded={false} style={styles.homeCard}>
      <Pressable onPress={onOpen} style={({ pressed }) => [styles.cardHead, pressed && styles.pressed]} accessibilityRole="button" accessibilityLabel={`Open ${title}`}>
        <RealIcon name={icon} size={28} />
        <Text style={styles.cardTitle}>{title}</Text>
        {meta ? <Text style={styles.cardMeta}>{meta}</Text> : null}
        <View style={styles.openButton}>
          <Icon name="arrow-right" size={16} color={colors.gold} />
        </View>
      </Pressable>
      {children}
    </Card>
  );
}

/**
 * One goal as a jewel-like tile: a fine ring that fills as today's habits are
 * ticked, the goal's initial in serif inside it (a gold tick once today is
 * done), its name, and one quiet line (today's count, "Done today" or when it
 * starts) and "Day 3 of 30" in small gold capitals. Tap to open the goal.
 */
function GoalTile({ track, wide, onPress }: { track: Track; wide: boolean; onPress: () => void }) {
  const required = track.today_required;
  const completed = Math.min(track.today_completed, required);
  const upcoming = track.status === 'UPCOMING';
  const done = required > 0 && completed >= required;
  const color = categoryColor(track.name, track.color);
  const line = upcoming
    ? 'Starts soon'
    : !track.action_count
      ? 'Add habits'
      : !required
        ? 'Nothing today'
        : done
          ? 'Done today'
          : `${completed} of ${required} today`;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.tile, wide && styles.tileWide, done && styles.tileDone, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={`${track.name}. ${line}. Open goal.`}
    >
      <Sheen />
      <ProgressRing
        progress={required ? completed / required : 0}
        size={44}
        stroke={3}
        colorsPair={done ? gradients.success : upcoming ? [withAlpha(color, 0.5), color] : gradients.gold}
        trackColor={withAlpha(colors.gold, 0.12)}
      >
        {done ? <RealIcon name="check" size={20} /> : <Text style={[styles.tileInitial, { color }]}>{track.name.trim().charAt(0).toUpperCase() || '•'}</Text>}
      </ProgressRing>
      <View style={styles.flex}>
        <Text style={styles.tileName} numberOfLines={1}>
          {track.name}
        </Text>
        <Text style={[styles.tileMeta, done && { color: colors.success }]} numberOfLines={1}>
          {line}
        </Text>
        {!upcoming && track.day_number && track.total_days ? (
          <Text style={styles.tileDay} numberOfLines={1}>
            Day {track.day_number} of {track.total_days}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

function MoreTile({ count, label, add, wide, onPress }: { count?: number; label?: string; add?: boolean; wide: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.tile, wide && styles.tileWide, styles.moreTile, pressed && styles.pressed]} accessibilityRole="button">
      <Icon name={add ? 'plus' : 'arrow-right'} size={16} color={colors.gold} />
      <Text style={styles.moreText} numberOfLines={2}>
        {label ?? `${count} more`}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  pressed: {
    opacity: 0.6,
  },
  skelTop: {
    marginTop: spacing.lg,
    marginBottom: spacing.lg,
  },
  streak: {
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  // Shorter phones: the same card, about 60 dp shorter (badge names are left
  // out too; tapping a badge still shows its name).
  streakCompact: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
  },
  statCompact: {
    marginTop: spacing.sm,
  },
  countCompact: {
    fontSize: 42,
    lineHeight: 46,
  },
  flameSmall: {
    transform: [{ scale: 0.62 }],
    marginVertical: -16,
  },
  meloRoom: {
    flex: 1,
  },
  streakGlow: {
    position: 'absolute',
    alignSelf: 'center',
    top: -70,
  },
  streakRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  streakCenter: {
    flex: 1.3,
    alignItems: 'center',
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    marginTop: spacing.xl,
  },
  statValue: {
    ...font.serif,
    fontSize: 28,
    lineHeight: 32,
    color: colors.heroText,
  },
  statLabel: {
    ...t.micro,
    color: colors.heroTextSecondary,
    marginTop: 2,
  },
  flame: {
    width: 86,
    height: 86,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flameGlow: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ember: {
    position: 'absolute',
    bottom: 26,
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: brand.champagneLight,
  },
  count: {
    ...font.heavy,
    fontSize: 52,
    lineHeight: 58,
    color: brand.champagneLight,
    textAlign: 'center',
  },
  streakLabel: {
    ...t.micro,
    color: colors.heroTextSecondary,
  },
  hint: {
    ...font.medium,
    fontSize: 12.5,
    lineHeight: 17,
    color: colors.heroTextSecondary,
    textAlign: 'center',
    marginTop: spacing.xs,
    paddingHorizontal: spacing.md,
  },
  badges: {
    marginTop: spacing.sm,
    paddingHorizontal: spacing.sm,
  },
  quote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    alignSelf: 'center',
    marginTop: spacing.sm + 2,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.heroLine,
    backgroundColor: 'rgba(243, 220, 166, 0.08)',
  },
  quoteText: {
    ...font.medium,
    fontSize: 12.5,
    color: colors.heroTextSecondary,
  },
  homeCard: {
    marginTop: spacing.md,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
  },
  cardTitle: {
    ...t.subtitle,
    flex: 1,
  },
  cardMeta: {
    ...t.caption,
  },
  openButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.goldLine,
    backgroundColor: colors.goldSoft,
  },
  tiles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
  },
  // One tile per row on narrow phones or with big system text (see oneColumn).
  tileWide: {
    flexBasis: '100%',
  },
  tile: {
    flexGrow: 1,
    flexBasis: '45%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md - 2,
    paddingHorizontal: spacing.md - 2,
    paddingVertical: spacing.md - 2,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceAlt,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.goldLine,
    overflow: 'hidden',
  },
  tileDone: {
    borderColor: withAlpha(colors.success, 0.5),
  },
  tileInitial: {
    ...font.serif,
    fontSize: 19,
    lineHeight: 23,
    includeFontPadding: false,
  },
  tileName: {
    ...font.serif,
    fontSize: 16.5,
    lineHeight: 21,
    color: colors.text,
  },
  tileMeta: {
    ...t.caption,
    fontSize: 12,
    marginTop: 2,
  },
  tileDay: {
    ...t.micro,
    fontSize: 9,
    lineHeight: 12,
    letterSpacing: 1.4,
    marginTop: 3,
  },
  moreTile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderStyle: 'dashed',
    borderColor: colors.goldLine,
    backgroundColor: 'transparent',
    minHeight: 58,
  },
  moreText: {
    ...font.semibold,
    fontSize: 13.5,
    color: colors.gold,
    flex: 1,
  },
  reminder: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: 2,
    paddingBottom: spacing.md,
  },
  rowSub: {
    marginTop: 2,
  },
});
