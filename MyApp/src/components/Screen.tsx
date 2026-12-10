import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Animated, Keyboard, RefreshControl, ScrollView, StyleSheet, TextInput, View, type ScrollViewProps, type ViewStyle } from 'react-native';
import { SafeAreaView, useSafeAreaInsets, type Edge } from 'react-native-safe-area-context';
import { colors, CONTENT_MAX_WIDTH, spacing, TAB_BAR_HEIGHT, WIDE_CONTENT_MAX_WIDTH } from '../theme';
import { useLayout } from '../hooks/useLayout';
import { Backdrop } from '../layouts/Backdrop';
import { OfflineBanner } from './OfflineBanner';
import { riseStyle, useFocusEntrance } from '../animations';

interface ScreenProps {
  children: React.ReactNode;
  scroll?: boolean;
  padded?: boolean;
  contentStyle?: ViewStyle;
  refreshing?: boolean;
  onRefresh?: () => void;
  edges?: Edge[];
  /** Tints the main pool of ambient light, e.g. the Vault uses the accent. */
  glowColor?: string;
  /** Dashboard-style screens get a wider column on tablets and desktops. */
  wide?: boolean;
  keyboardShouldPersistTaps?: ScrollViewProps['keyboardShouldPersistTaps'];
  footer?: React.ReactNode;
  /** The screen's scroll view, e.g. to bring something at the top into view. */
  scrollRef?: React.RefObject<React.ComponentRef<typeof ScrollView> | null>;
}

/** Lets a text field ask its screen to scroll it above the keyboard. */
const KeyboardRevealContext = createContext<(() => void) | null>(null);

export function useRevealAboveKeyboard() {
  return useContext(KeyboardRevealContext);
}

/** Space kept between a focused field and the top of the keyboard. */
const KEYBOARD_GAP = 28;

/**
 * Keeps the focused field visible above the keyboard. Android draws the app
 * edge to edge, so the window doesn't shrink when the keyboard opens: the
 * scroll view gets extra room at the bottom and scrolls the field up.
 */
function useKeyboardReveal(scroll: React.RefObject<React.ComponentRef<typeof ScrollView> | null>) {
  const [keyboard, setKeyboard] = useState(0);
  const keyboardTop = useRef<number | null>(null);
  const offset = useRef(0);
  // Only a field on this screen (not one in a sheet over it) moves the screen.
  const wanted = useRef(false);

  const reveal = useCallback(() => {
    const top = keyboardTop.current;
    const input = TextInput.State.currentlyFocusedInput?.() as unknown as
      | { measureInWindow?: (cb: (x: number, y: number, w: number, h: number) => void) => void }
      | null;
    if (top === null || !wanted.current || !input?.measureInWindow) return;
    input.measureInWindow((_x, y, _w, h) => {
      // A field's label sits above it and a hint or error below: keep some room.
      const overlap = y + h + KEYBOARD_GAP - top;
      if (overlap > 0) scroll.current?.scrollTo({ y: offset.current + overlap, animated: true });
    });
  }, [scroll]);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', e => {
      keyboardTop.current = e.endCoordinates.screenY;
      setKeyboard(e.endCoordinates.height);
      // After the extra room is laid out.
      setTimeout(reveal, 60);
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => {
      keyboardTop.current = null;
      wanted.current = false;
      setKeyboard(0);
    });
    return () => {
      show.remove();
      hide.remove();
    };
  }, [reveal]);

  // Called by a field when it gains focus while the keyboard is already open.
  const onFieldFocus = useCallback(() => {
    wanted.current = true;
    setTimeout(reveal, 120);
  }, [reveal]);

  const onScroll = useCallback((e: { nativeEvent: { contentOffset: { y: number } } }) => {
    offset.current = e.nativeEvent.contentOffset.y;
  }, []);

  return { keyboard, onFieldFocus, onScroll };
}

/**
 * Shared screen chrome: the cinematic backdrop, safe areas, an offline
 * banner, an entrance as the screen comes into view, and an optional scroll
 * container with pull-to-refresh. Content is
 * centered in a capped column on large screens.
 */
export function Screen({
  children,
  scroll = true,
  padded = true,
  contentStyle,
  refreshing = false,
  onRefresh,
  edges = ['top'],
  glowColor,
  wide = false,
  keyboardShouldPersistTaps = 'handled',
  footer,
  scrollRef,
}: ScreenProps) {
  const { gutter, hasRail } = useLayout();
  const insets = useSafeAreaInsets();
  // Room under the content for the floating tab bar (its height, the space
  // under it and a small gap), so a screen that fits doesn't scroll. It used
  // to be a flat 150, which made short screens scroll on every phone.
  const bottomRoom = hasRail ? spacing.xl : TAB_BAR_HEIGHT + Math.max(insets.bottom, spacing.md) + spacing.md - (edges.includes('bottom') ? insets.bottom : 0);
  const ownRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);
  const scroller = scrollRef ?? ownRef;
  const { keyboard, onFieldFocus, onScroll } = useKeyboardReveal(scroller);
  // Content rises in from below whenever the screen comes into view.
  const enter = useFocusEntrance();
  const body = <Animated.View style={[styles.fill, riseStyle(enter, 28)]}>{children}</Animated.View>;
  const frame: ViewStyle = {
    width: '100%',
    maxWidth: (wide ? WIDE_CONTENT_MAX_WIDTH : CONTENT_MAX_WIDTH) + gutter * 2,
    alignSelf: 'center',
  };
  const inner = [frame, padded && { paddingHorizontal: gutter }, hasRail && styles.railContent, contentStyle];

  // Only show the spinner for a refresh the user pulled for. `refreshing` is
  // usually a query's isFetching, which also flips on background refetches,
  // and on Android a spinner toggled that way can get stuck on screen.
  const [pulled, setPulled] = useState(false);
  useEffect(() => {
    if (!pulled || refreshing) return;
    // A short grace period lets the refetch start before we decide it's done.
    const timer = setTimeout(() => setPulled(false), 400);
    return () => clearTimeout(timer);
  }, [pulled, refreshing]);
  const handleRefresh = onRefresh
    ? () => {
        setPulled(true);
        onRefresh();
      }
    : undefined;
  return (
    <SafeAreaView style={styles.root} edges={edges}>
      <Backdrop tint={glowColor} />
      <OfflineBanner />
      {scroll ? (
        <KeyboardRevealContext.Provider value={onFieldFocus}>
        <ScrollView
          ref={scroller}
          style={styles.fill}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomRoom }, ...inner, keyboard > 0 && { paddingBottom: 150 + keyboard }]}
          onScroll={onScroll}
          scrollEventThrottle={32}
          keyboardShouldPersistTaps={keyboardShouldPersistTaps}
          showsVerticalScrollIndicator={false}
          refreshControl={
            handleRefresh ? (
              <RefreshControl
                refreshing={pulled}
                onRefresh={handleRefresh}
                tintColor={colors.gold}
                colors={[colors.gold]}
                progressBackgroundColor={colors.surfaceAlt}
              />
            ) : undefined
          }
        >
          {body}
        </ScrollView>
        </KeyboardRevealContext.Provider>
      ) : (
        <View style={[styles.fill, ...inner]}>{body}</View>
      )}
      {footer}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  fill: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  railContent: {
    paddingTop: spacing.lg,
    paddingBottom: spacing.huge * 2,
  },
});
