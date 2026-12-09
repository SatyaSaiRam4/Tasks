import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Toast from '@ant-design/react-native/lib/toast';
import { useAppSelector } from '../../app/hooks';
import { colors, spacing, type as t } from '../../theme';
import { Sheet } from '../../components/Sheet';
import { Button } from '../../components/Button';
import { Icon } from '../../components/Icon';
import { RealIcon } from '../../components/RealIcon';
import { useCelebration } from '../../components/Celebration';
import { getErrorMessage } from '../../utils/apiError';
import { queueForHome } from '../streaks/homeQueue';
import { useCompleteActionMutation, useUncompleteActionMutation } from './routinesApi';

interface Target {
  actionId: string;
  title: string;
  isCompleted: boolean;
}

interface CompletionApi {
  /** Opens the confirmation for a task due today. */
  request: (target: Target) => void;
  /** The task being saved right now, so its box can show a spinner. */
  pendingId: string | null;
}

const CompletionContext = createContext<CompletionApi>({ request: () => undefined, pendingId: null });

export function useCompletion() {
  return useContext(CompletionContext);
}

/**
 * Owns the one place tasks get completed. In the standard mode a tap asks
 * "Did you do it today?" first; in Quick mode (Settings) it ticks directly.
 */
export function CompletionProvider({ children }: { children: React.ReactNode }) {
  const mode = useAppSelector(s => s.preferences.confirmationMode);
  const { celebrate } = useCelebration();
  const [target, setTarget] = useState<Target | null>(null);
  const [complete, { isLoading: completing }] = useCompleteActionMutation();
  const [uncomplete, { isLoading: undoing }] = useUncompleteActionMutation();

  const [pendingId, setPendingId] = useState<string | null>(null);
  const close = useCallback(() => setTarget(null), []);

  const confirm = async (current: Target | null = target) => {
    if (!current) return;
    setPendingId(current.actionId);
    try {
      const result = await complete({ id: current.actionId, method: mode }).unwrap();
      close();
      // A badge reached by this tick isn't mentioned here: it's revealed the
      // next time Home is on screen (see useBadges).
      if (result.day_just_secured) {
        celebrate({
          icon: 'flame',
          tone: 'streak',
          eyebrow: 'Day complete',
          title: result.plan_just_finished ? 'Congrats! +1 streak' : `Streak ${result.current_streak}`,
          subtitle:
            result.current_streak > 1
              ? 'All of today’s goals are done. Brilliant!'
              : 'All of today’s goals are done. Each goal you finish in a day adds 1 to your streak. Come back tomorrow to keep it going.',
          stats: [
            { label: 'Current', value: String(result.current_streak) },
            { label: 'Best', value: String(result.best_streak) },
          ],
        });
      } else if (result.plan_just_finished) {
        // One goal done for today: that's a streak point, so celebrate it.
        const left = (result.plans_due ?? 0) - (result.plans_done ?? 0);
        celebrate({
          icon: 'flame',
          tone: 'streak',
          eyebrow: 'Goal done for today',
          title: 'Congrats! +1 streak',
          // Early on, say how the streak works: it's the first time they see it.
          subtitle: [
            result.plan_name ? `“${result.plan_name}” is done for today.` : '',
            result.best_streak < 7 ? 'Each goal you finish in a day adds 1 to your streak.' : '',
            left > 0 ? `${left} more goal${left === 1 ? '' : 's'} to go today.` : '',
          ]
            .filter(Boolean)
            .join(' '),
          stats: [
            { label: 'Current', value: String(result.current_streak) },
            { label: 'Best', value: String(result.best_streak) },
          ],
        });
      } else if (!result.already_completed) {
        const left = result.today_required - result.today_completed;
        Toast.success(left > 0 ? `Done. ${left} left today.` : 'Done.', 1.2);
      }
      // Achievements earned with this tick are congratulated on Home, like badges.
      for (const a of result.new_achievements ?? []) {
        queueForHome({ icon: 'award', tone: 'primary', eyebrow: 'New achievement', title: a.title, subtitle: a.description });
      }
    } catch (err) {
      Toast.fail(getErrorMessage(err, 'Could not save this.'), 2);
    } finally {
      setPendingId(null);
    }
  };

  const undo = async () => {
    if (!target) return;
    setPendingId(target.actionId);
    try {
      await uncomplete(target.actionId).unwrap();
      close();
      Toast.info('Marked as not done.', 1.2);
    } catch (err) {
      Toast.fail(getErrorMessage(err, 'Could not save this.'), 2);
    } finally {
      setPendingId(null);
    }
  };

  // Quick mode ticks straight away; the standard mode asks first.
  const confirmRef = useRef(confirm);
  confirmRef.current = confirm;
  const value = useMemo(
    () => ({
      request: (next: Target) => (mode === 'QUICK' && !next.isCompleted ? confirmRef.current(next) : setTarget(next)),
      pendingId,
    }),
    [mode, pendingId],
  );

  return (
    <CompletionContext.Provider value={value}>
      {children}
      <Sheet visible={Boolean(target)} onClose={close}>
        {target ? (
          target.isCompleted ? (
            <View>
              <View style={[styles.badge, styles.badgeMuted]}>
                <Icon name="refresh" size={26} color={colors.textSecondary} strokeWidth={1.6} />
              </View>
              <Text style={[t.heading, styles.center]}>Mark “{target.title}” as not done?</Text>
              <View style={styles.actions}>
                <Button label="Mark as not done" variant="secondary" size="lg" onPress={undo} loading={undoing} />
                <Button label="Cancel" variant="ghost" onPress={close} />
              </View>
            </View>
          ) : (
            <View>
              <View style={styles.badge}>
                <RealIcon name="check" size={56} />
              </View>
              <Text style={styles.eyebrow}>An honest check</Text>
              <Text style={[t.heading, styles.center]}>Did you do “{target.title}” today?</Text>
              <View style={styles.actions}>
                <Button label="Yes, done" variant="success" size="lg" icon="check" onPress={() => confirm()} loading={completing} />
                <Button label="Not yet" variant="ghost" onPress={close} />
              </View>
            </View>
          )
        ) : null}
      </Sheet>
    </CompletionContext.Provider>
  );
}

const styles = StyleSheet.create({
  center: {
    textAlign: 'center',
    fontSize: 28,
    lineHeight: 32,
  },
  badge: {
    alignSelf: 'center',
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
    backgroundColor: colors.successSoft,
    borderWidth: 1,
    borderColor: colors.successSoft,
  },
  badgeMuted: {
    backgroundColor: colors.glassStrong,
    borderColor: colors.borderStrong,
  },
  eyebrow: {
    ...t.micro,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  actions: {
    marginTop: spacing.xl,
    gap: spacing.sm,
  },
});
