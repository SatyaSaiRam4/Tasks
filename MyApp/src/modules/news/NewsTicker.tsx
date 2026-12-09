import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { colors, font, radius, spacing } from '../../theme';
import { Icon } from '../../components/Icon';
import { useMotion } from '../../hooks/useMotion';
import { useGetNewsQuery, type Headline } from './newsApi';
import { useNewsLang } from './useNewsLang';

/** How fast the headlines glide, in dp per second. */
const SPEED = 38;
const MAX_ITEMS = 8;
/** Pictures fetched ahead, so the News screen opens with them ready. */
const PREFETCH = 6;
/** Room for one pass of headlines to lay out on a single line. */
const RUN_WIDTH = 24000;
const FIT = { numberOfLines: 1, maxFontSizeMultiplier: 1.15 } as const;

/**
 * Home's news strip: today's headlines glide right to left, like a TV news
 * ticker. Tap it to open News. It pauses while Home isn't on screen and
 * stands still (first headline only) with reduced motion. It also loads the
 * first pictures in the background, so News opens with them ready.
 */
export function NewsTicker({ onOpen }: { onOpen: () => void }) {
  const [lang] = useNewsLang();
  const { data } = useGetNewsQuery(lang ?? 'all', { skip: !lang });
  const items = data?.items.slice(0, MAX_ITEMS) ?? [];
  const focused = useIsFocused();
  const { reduced } = useMotion();
  const x = useRef(new Animated.Value(0)).current;
  const [width, setWidth] = useState(0);

  useEffect(() => {
    for (const h of data?.items.slice(0, PREFETCH) ?? []) {
      if (h.image) Image.prefetch(h.image).catch(() => undefined);
    }
  }, [data]);

  // Glide one pass of headlines (a second copy follows right behind it, so
  // the strip is never empty), then start over. Picks up where it stopped.
  useEffect(() => {
    if (!width || reduced || !focused) return;
    let current: Animated.CompositeAnimation | null = null;
    let stopped = false;
    const run = (from: number) => {
      if (stopped) return;
      x.setValue(from);
      current = Animated.timing(x, {
        toValue: -width,
        duration: ((width + from) / SPEED) * 1000,
        easing: Easing.linear,
        useNativeDriver: true,
      });
      current.start(({ finished }) => finished && run(0));
    };
    x.stopAnimation(v => run(v < 0 && v > -width ? v : 0));
    return () => {
      stopped = true;
      current?.stop();
    };
  }, [width, reduced, focused, x]);

  const first = items[0];
  return (
    <Pressable
      onPress={onOpen}
      accessibilityRole="button"
      accessibilityLabel={first ? `Today's news. ${first.title}. Open news.` : "Today's news. Open news."}
      style={({ pressed }) => [styles.ticker, pressed && styles.pressed]}
    >
      <View style={styles.label}>
        <View style={styles.dot} />
        <Text style={styles.labelText} {...FIT}>
          NEWS
        </Text>
      </View>
      {/* The gliding text never takes the tap itself: the whole strip opens News. */}
      <View style={styles.track} pointerEvents="none">
        {!first ? (
          <Text style={styles.headline} {...FIT}>
            Today’s headlines in Telugu and English
          </Text>
        ) : reduced ? (
          <Text style={styles.headline} {...FIT}>
            {first.title}
          </Text>
        ) : (
          <Animated.View style={[styles.run, { transform: [{ translateX: x }] }]}>
            <Pass items={items} onWidth={setWidth} />
            <Pass items={items} />
          </Animated.View>
        )}
      </View>
      <Icon name="chevron-right" size={14} color={colors.gold} />
    </Pressable>
  );
}

/** One pass of headlines on a single line, each followed by a gold dot. */
function Pass({ items, onWidth }: { items: Headline[]; onWidth?: (width: number) => void }) {
  return (
    <View style={styles.pass} onLayout={onWidth ? e => onWidth(Math.round(e.nativeEvent.layout.width)) : undefined}>
      {items.map(h => (
        <React.Fragment key={h.url}>
          <Text style={styles.headline} {...FIT}>
            {h.title}
          </Text>
          <Text style={styles.sep} {...FIT}>
            {'   •   '}
          </Text>
        </React.Fragment>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  ticker: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 40,
    marginBottom: spacing.md,
    paddingLeft: spacing.md,
    paddingRight: spacing.sm + 2,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.goldLine,
    overflow: 'hidden',
  },
  pressed: {
    opacity: 0.7,
  },
  label: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingRight: spacing.sm + 2,
    marginRight: spacing.sm + 2,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderRightColor: colors.goldLine,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.danger,
  },
  labelText: {
    ...font.bold,
    fontSize: 11,
    letterSpacing: 1.4,
    color: colors.gold,
  },
  track: {
    flex: 1,
    height: '100%',
    justifyContent: 'center',
    overflow: 'hidden',
    marginRight: spacing.xs,
  },
  run: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: RUN_WIDTH,
    flexDirection: 'row',
    alignItems: 'center',
  },
  pass: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headline: {
    ...font.semibold,
    fontSize: 13.5,
    color: colors.text,
  },
  sep: {
    ...font.bold,
    fontSize: 13.5,
    color: colors.gold,
  },
});
