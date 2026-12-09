import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, font, spacing, type as t } from '../../theme';
import { Checkbox } from '../../components/Checkbox';
import { Icon } from '../../components/Icon';
import { categoryColor } from './components';
import { useCompletion } from './CompletionProvider';
import type { AgendaGroup } from './routinesApi';

/** One of today's habits, as the list needs it. */
export interface TodayHabit {
  actionId: string;
  title: string;
  done: boolean;
  /** A short grey line under the name, e.g. "until 12 Oct". */
  note?: string;
}

/**
 * One daily habit to tick today: a big circle and its name. Tapping the circle
 * ticks it (or asks first, in the standard mode); tapping the name opens it
 * when `onOpen` is given.
 */
export function HabitRow({ habit, onOpen, last }: { habit: TodayHabit; onOpen?: () => void; last?: boolean }) {
  const { request, pendingId } = useCompletion();
  const saving = pendingId === habit.actionId;
  const toggle = () => request({ actionId: habit.actionId, title: habit.title, isCompleted: habit.done });
  return (
    <View style={[styles.row, !last && styles.line]}>
      {saving ? (
        <View style={styles.spinner}>
          <ActivityIndicator size="small" color={colors.gold} />
        </View>
      ) : (
        <Checkbox checked={habit.done} onPress={toggle} accessibilityLabel={`${habit.title}. ${habit.done ? 'Done today' : 'Not done yet'}`} />
      )}
      <Pressable
        onPress={onOpen ?? toggle}
        style={({ pressed }) => [styles.flex, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel={onOpen ? `${habit.title}. Tap to rename or delete.` : habit.title}
      >
        <Text style={[styles.title, habit.done && styles.titleDone]} numberOfLines={2}>
          {habit.title}
        </Text>
        {habit.note ? <Text style={styles.note}>{habit.note}</Text> : null}
      </Pressable>
    </View>
  );
}

/** How many habit rows Home shows before "See all"; keeps Home short. */
const HOME_ROWS = 8;

/**
 * Home's "Today": every goal with something due today, and its habits to tick
 * right here. A goal already finished today shrinks to one line, so the list
 * shows what's left. Tap a goal's name to open it.
 */
export function TodayGoals({
  groups,
  onOpenGoal,
  onSeeAll,
}: {
  groups: AgendaGroup[];
  onOpenGoal: (trackId: string) => void;
  onSeeAll: () => void;
}) {
  let budget = HOME_ROWS;
  let hidden = 0;
  // Unfinished goals first, so the next thing to do is at the top.
  const ordered = [...groups].sort((a, b) => Number(a.completed >= a.required) - Number(b.completed >= b.required));
  return (
    <View style={styles.goals}>
      {ordered.map(group => {
        const done = group.required > 0 && group.completed >= group.required;
        const items = done ? [] : group.items.slice(0, Math.max(budget, 0));
        hidden += done ? 0 : group.items.length - items.length;
        budget -= items.length;
        const color = categoryColor(group.track.name, group.track.color);
        return (
          <View key={group.track.id} style={styles.goal}>
            <Pressable
              onPress={() => onOpenGoal(group.track.id)}
              style={({ pressed }) => [styles.goalHead, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={`Goal ${group.track.name}. ${done ? 'Done today' : `${group.completed} of ${group.required} done`}. Open goal.`}
            >
              <View style={[styles.dot, { backgroundColor: done ? colors.success : color }]} />
              <Text style={styles.goalName} numberOfLines={1}>
                {group.track.name}
              </Text>
              <Text style={[styles.goalMeta, done && { color: colors.success }]}>
                {done ? 'Done today ✓' : `${group.completed}/${group.required}`}
              </Text>
              <Icon name="chevron-right" size={14} color={colors.textTertiary} />
            </Pressable>
            {items.map((item, i) => (
              <HabitRow
                key={item.action.id}
                habit={{ actionId: item.action.id, title: item.action.title, done: item.is_completed }}
                last={i === items.length - 1}
              />
            ))}
          </View>
        );
      })}
      {hidden > 0 ? (
        <Pressable onPress={onSeeAll} style={({ pressed }) => [styles.more, pressed && styles.pressed]} accessibilityRole="button">
          <Text style={styles.moreText}>{hidden === 1 ? '1 more habit' : `${hidden} more habits`}</Text>
          <Icon name="arrow-right" size={14} color={colors.gold} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  pressed: {
    opacity: 0.6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 52,
    paddingVertical: spacing.sm,
  },
  line: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  spinner: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...t.body,
  },
  titleDone: {
    color: colors.textTertiary,
    textDecorationLine: 'line-through',
  },
  note: {
    ...t.caption,
    fontSize: 12,
    marginTop: 1,
  },
  goals: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  goal: {
    marginBottom: spacing.sm,
  },
  goalHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xs + 2,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  goalName: {
    ...font.semibold,
    fontSize: 13.5,
    color: colors.textSecondary,
    flex: 1,
  },
  goalMeta: {
    ...t.caption,
    fontSize: 12,
  },
  more: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    alignSelf: 'flex-start',
    paddingVertical: spacing.sm,
  },
  moreText: {
    ...font.semibold,
    fontSize: 13.5,
    color: colors.gold,
  },
});
