import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Toast from '@ant-design/react-native/lib/toast';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { colors, font, spacing, type as t } from '../../../theme';
import { Screen } from '../../../components/Screen';
import { ScreenHeader } from '../../../components/ScreenHeader';
import { TextField } from '../../../components/TextField';
import { DateField } from '../../../components/PickerFields';
import { Button } from '../../../components/Button';
import { Chip, ChipRow } from '../../../components/Controls';
import { Icon } from '../../../components/Icon';
import { ConfirmSheet } from '../../../components/Sheet';
import { Skeleton } from '../../../components/Feedback';
import { getErrorMessage } from '../../../utils/apiError';
import { addDays, diffDays, fromDateKey, toDateKey } from '../../../utils/date';
import { useGetStreakQuery } from '../../streaks/streaksApi';
import { useCreateActionMutation, useCreateTrackMutation, useGetTrackQuery, useUpdateTrackMutation } from '../routinesApi';
import type { RootStackParamList } from '../../../navigation/RootNavigator';

type Nav = NativeStackNavigationProp<RootStackParamList>;

/** Quick starts for a new goal's name and length. */
const NAME_IDEAS = ['Fitness', 'Study', 'Reading', 'Meditation', 'Healthy eating'];
const LENGTHS = [7, 21, 30, 90];

/**
 * Create a goal in two numbered steps (name, then how long), or edit
 * a goal's name and dates.
 */
export function TrackEditorScreen() {
  const navigation = useNavigation<Nav>();
  const params = useRoute<RouteProp<RootStackParamList, 'TrackEditor'>>().params;
  const trackId = params?.trackId;
  // Daily habits Melo heard; they're added with the goal.
  const habits = trackId ? [] : (params?.habits ?? []);
  const editing = Boolean(trackId);
  const existing = useGetTrackQuery(trackId ?? '', { skip: !trackId });
  const streak = useGetStreakQuery();
  const today = streak.data?.today.date ?? toDateKey(new Date());
  const [create, { isLoading: creating }] = useCreateTrackMutation();
  const [update, { isLoading: updating }] = useUpdateTrackMutation();
  const [createAction, { isLoading: addingHabits }] = useCreateActionMutation();

  const [name, setName] = useState(params?.name ?? '');
  const [start, setStart] = useState<string>(params?.start ?? today);
  const [end, setEnd] = useState<string>(params?.end ?? toDateKey(addDays(fromDateKey(params?.start ?? today), 29)));
  const [error, setError] = useState<string | null>(null);
  const [confirmDates, setConfirmDates] = useState(false);

  useEffect(() => {
    const tr = existing.data;
    if (!tr) return;
    setName(tr.name);
    setStart(tr.start_date);
    setEnd(tr.end_date ?? toDateKey(addDays(fromDateKey(tr.start_date), 29)));
  }, [existing.data]);

  const days = diffDays(end, start) + 1;
  const datesChanged = editing && existing.data && (existing.data.start_date !== start || existing.data.end_date !== end);
  const hasHistory = Boolean(existing.data && existing.data.start_date < today);

  const save = async () => {
    setError(null);
    if (!name.trim()) return setError('Give your goal a name.');
    if (end < start) return setError('The end date must be on or after the start date.');
    if (datesChanged && hasHistory && !confirmDates) return setConfirmDates(true);
    setConfirmDates(false);
    const body = { name: name.trim(), start_date: start, end_date: end };
    try {
      if (editing) {
        await update({ id: trackId!, ...body }).unwrap();
        Toast.success('Saved.', 1);
        navigation.goBack();
      } else {
        const tr = await create(body).unwrap();
        for (const habit of habits) {
          await createAction({ trackId: tr.id, title: habit, repeat_type: 'DAILY', end_date: end }).unwrap();
        }
        // Step 2 happens on the goal itself: it opens ready to add habits.
        navigation.replace('TrackDetail', { trackId: tr.id, created: habits.length === 0 });
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save this goal.'));
    }
  };

  if (editing && existing.isLoading) {
    return (
      <Screen edges={['top', 'bottom']}>
        <ScreenHeader title="Edit goal" subtitle="Goal" close />
        <Skeleton height={56} rounded={14} style={styles.skelGap} />
        <Skeleton height={56} rounded={14} style={styles.skelGap} />
        <Skeleton height={56} rounded={28} style={styles.skelGap} />
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title={editing ? 'Edit goal' : 'New goal'} subtitle="Goal" close />
      <Text style={styles.intro}>{editing ? 'Change the name or the dates of this goal.' : 'Something you want to achieve by a date, like “Get fit in 30 days”. Next you add the small habits you’ll do every day to get there.'}</Text>

      <Step number={1} title="What’s your goal?" />
      <TextField value={name} onChangeText={setName} placeholder="e.g. Get fit in 30 days" maxLength={80} autoFocus={!editing} />
      {editing ? null : (
        <ChipRow style={styles.chips}>
          {NAME_IDEAS.map(idea => (
            <Chip key={idea} label={idea} selected={name === idea} onPress={() => setName(idea)} />
          ))}
        </ChipRow>
      )}

      <Step number={2} title="How long?" />
      <ChipRow style={styles.chips}>
        {LENGTHS.map(n => (
          <Chip key={n} label={`${n} days`} selected={days === n} onPress={() => setEnd(toDateKey(addDays(fromDateKey(start), n - 1)))} />
        ))}
      </ChipRow>
      <View style={styles.dates}>
        <View style={styles.flex}>
          <DateField label="From" value={start} onChange={v => v && setStart(v)} />
        </View>
        <View style={styles.flex}>
          <DateField label="To" value={end} onChange={v => v && setEnd(v)} minDate={start} />
        </View>
      </View>
      {days > 0 ? <Text style={styles.duration}>{days === 1 ? '1 day' : `${days} days`}</Text> : null}

      {editing ? null : habits.length ? (
        <View style={styles.next}>
          <Icon name="list" size={16} color={colors.gold} />
          <Text style={[t.caption, styles.flex]}>Daily habits added with it: {habits.join(', ')}</Text>
        </View>
      ) : (
        <View style={styles.next}>
          <Icon name="list" size={16} color={colors.gold} />
          <Text style={[t.caption, styles.flex]}>Next, you’ll add the daily habits for this goal.</Text>
        </View>
      )}

      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Button label={editing ? 'Save changes' : 'Create goal · next: habits'} onPress={save} loading={creating || updating || addingHabits} size="lg" />

      <ConfirmSheet
        visible={confirmDates}
        icon="calendar"
        title="Change the dates?"
        message="Days you've already finished stay as they are."
        confirmLabel="Change dates"
        onConfirm={save}
        onCancel={() => setConfirmDates(false)}
      />
    </Screen>
  );
}

/** A numbered step heading: "1  What’s your goal?". */
function Step({ number, title, hint }: { number: number; title: string; hint?: string }) {
  return (
    <View style={styles.step}>
      <View style={styles.stepHead}>
        <View style={styles.stepNumber}>
          <Text style={styles.stepNumberText}>{number}</Text>
        </View>
        <Text style={t.subtitle}>{title}</Text>
      </View>
      {hint ? <Text style={[t.caption, styles.stepHint]}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  step: {
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  stepHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
  },
  stepNumber: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.goldLine,
    backgroundColor: colors.goldSoft,
  },
  stepNumberText: {
    ...font.bold,
    fontSize: 13,
    color: colors.gold,
    includeFontPadding: false,
  },
  stepHint: {
    marginTop: spacing.xs,
    marginLeft: 36,
  },
  chips: {
    paddingBottom: spacing.md,
  },
  skelGap: {
    marginTop: spacing.md,
    marginBottom: spacing.lg,
  },
  flex: {
    flex: 1,
  },
  dates: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  intro: {
    ...t.aside,
    marginBottom: spacing.xxl,
  },
  duration: {
    ...t.caption,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  next: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  error: {
    ...font.medium,
    color: colors.danger,
    marginBottom: spacing.md,
  },
});
