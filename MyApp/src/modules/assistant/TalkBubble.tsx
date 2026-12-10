import React, { useEffect, useRef, useState } from 'react';
import { Animated, PanResponder, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { brand, colors, spacing, TAB_BAR_HEIGHT } from '../../theme';
import { Icon } from '../../components/Icon';

const SIZE = 48;
const MARGIN = 10;
const POSITION_KEY = 'memo.talkBubble';

/**
 * Talk to Melo's floating button: a small mic that floats over the main tabs,
 * starting at the right edge. Drag it anywhere; when let go it settles
 * against the nearer side, and stays where it was put (remembered on the
 * phone). A tap opens Talk to Melo.
 */
export function TalkBubble({ onPress }: { onPress: () => void }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // Where it may go: below the status bar, above the floating tab bar.
  const minY = insets.top + spacing.md;
  const maxY = height - (TAB_BAR_HEIGHT + Math.max(insets.bottom, spacing.md) + spacing.md) - SIZE - MARGIN;
  const leftX = MARGIN;
  const rightX = width - SIZE - MARGIN;
  const clampY = (y: number) => Math.min(maxY, Math.max(minY, y));

  // Saved as a side and a fraction of the height, so it survives rotation and other phones.
  const [spot, setSpot] = useState<{ right: boolean; f: number }>({ right: true, f: 0.62 });
  const pos = useRef(new Animated.ValueXY({ x: rightX, y: clampY(minY + (maxY - minY) * 0.62) })).current;
  const dragging = useRef(false);
  const start = useRef({ x: 0, y: 0 });
  const bounds = useRef({ minY, maxY, leftX, rightX });
  bounds.current = { minY, maxY, leftX, rightX };

  useEffect(() => {
    AsyncStorage.getItem(POSITION_KEY)
      .then(raw => {
        const saved = raw ? JSON.parse(raw) : null;
        if (saved && typeof saved.f === 'number') setSpot({ right: Boolean(saved.right), f: Math.min(1, Math.max(0, saved.f)) });
      })
      .catch(() => undefined);
  }, []);

  // Place it from the saved spot (again whenever the screen size changes).
  useEffect(() => {
    pos.setValue({ x: spot.right ? rightX : leftX, y: clampY(minY + (maxY - minY) * spot.f) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spot, width, height, minY, maxY]);

  const pan = useRef(
    PanResponder.create({
      // A tap stays a tap; a real drag takes over from the button (capture phase).
      onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > 4 || Math.abs(g.dy) > 4,
      onPanResponderGrant: () => {
        dragging.current = true;
        pos.stopAnimation(v => (start.current = v));
      },
      onPanResponderMove: (_, g) => {
        const b = bounds.current;
        pos.setValue({
          x: Math.min(b.rightX, Math.max(b.leftX, start.current.x + g.dx)),
          y: Math.min(b.maxY, Math.max(b.minY, start.current.y + g.dy)),
        });
      },
      onPanResponderRelease: (_, g) => {
        const b = bounds.current;
        const x = start.current.x + g.dx;
        const y = Math.min(b.maxY, Math.max(b.minY, start.current.y + g.dy));
        const right = x + SIZE / 2 > (b.leftX + b.rightX + SIZE) / 2;
        Animated.spring(pos, { toValue: { x: right ? b.rightX : b.leftX, y }, useNativeDriver: false, friction: 7, tension: 60 }).start(() => {
          dragging.current = false;
        });
        const next = { right, f: b.maxY > b.minY ? (y - b.minY) / (b.maxY - b.minY) : 0.5 };
        AsyncStorage.setItem(POSITION_KEY, JSON.stringify(next)).catch(() => undefined);
      },
      onPanResponderTerminate: () => {
        dragging.current = false;
      },
    }),
  ).current;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <Animated.View style={[styles.bubble, { transform: pos.getTranslateTransform() }]} {...pan.panHandlers}>
        <Pressable
          onPress={() => {
            if (!dragging.current) onPress();
          }}
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel="Talk to Melo"
          accessibilityHint="Add a goal or a reminder by voice. You can drag this button."
        >
          <Icon name="mic" size={20} color={brand.champagneLight} />
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: SIZE,
    height: SIZE,
  },
  button: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: brand.midnight,
    borderWidth: 1,
    borderColor: colors.heroGoldLine,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.94 }],
  },
});
