import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Toast from '@ant-design/react-native/lib/toast';
import DatePicker from '@ant-design/react-native/lib/date-picker';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { colors, spacing, type as t } from '../../../theme';
import { useLayout } from '../../../hooks/useLayout';
import { Screen } from '../../../components/Screen';
import { ScreenHeader } from '../../../components/ScreenHeader';
import { TextField } from '../../../components/TextField';
import { TimeField } from '../../../components/PickerFields';
import { DateStrip } from '../../../components/DateStrip';
import { Chip, ChipRow, IconButton, Toggle } from '../../../components/Controls';
import { ListGroup, ListRow } from '../../../components/ListRow';
import { Button } from '../../../components/Button';
import { ConfirmSheet } from '../../../components/Sheet';
import { Skeleton } from '../../../components/Feedback';
import { errorCode, getErrorMessage } from '../../../utils/apiError';
import { formatClock, formatFullDate, fromDateKey, MONTH_LONG, toDateKey, WEEKDAY_LONG } from '../../../utils/date';
import { REPEAT_OPTIONS, type Repeat } from '../repeat';
import {
  canShowFullScreenAlarms,
  cancelReminderNotification,
  hasExactAlarmPermission,
  hasNotificationPermission,
  openExactAlarmSettings,
  openFullScreenAlarmSettings,
  openNotificationSettings,
  scheduleReminder,
} from '../../../notifications';

/** One plain line saying when a repeating reminder rings, e.g. "Rings on the 5th of every month at 9:00 AM". */
function repeatHint(repeat: Repeat, day: string, time: string | null): string {
  const d = fromDateKey(day);
  const [hh, mm] = (time || '09:00').split(':').map(Number);
  d.setHours(hh, mm, 0, 0);
  const at = time ? ` at ${formatClock(d)}` : '';
  const n = d.getDate();
  const nth = `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`;
  switch (repeat) {
    case 'DAILY':
      return `Rings every day${at}.`;
    case 'WEEKLY':
      return `Rings every ${WEEKDAY_LONG[d.getDay()]}${at}.`;
    case 'MONTHLY':
      return `Rings on the ${nth} of every month${at}${n > 28 ? ' (the last day in shorter months)' : ''}.`;
    case 'YEARLY':
      return `Rings every year on ${n} ${MONTH_LONG[d.getMonth()]}${at}.`;
    default:
      return '';
  }
}

/** What to ask after saving, if anything: at most one prompt, most important first. */
type Prompt = 'notifications' | 'exact' | 'fullscreen';
const PROMPTS: Record<Prompt, { title: string; message: string; open: () => Promise<void> }> = {
  notifications: {
    title: 'Turn on notifications',
    message: 'Notifications are off for Memo, so this reminder can’t appear or ring. Turn them on in settings.',
    open: openNotificationSettings,
  },
  exact: {
    title: 'For on-time reminders',
    message: 'Allow “Alarms & reminders” so Android doesn’t deliver your reminders late.',
    open: openExactAlarmSettings,
  },
  fullscreen: {
    title: 'Show alarms on the lock screen',
    message:
      'To fill the screen when it rings, like a clock alarm, allow “Full-screen notifications” for Memo. If you don’t, the alarm still rings, as a normal notification.',
    open: openFullScreenAlarmSettings,
  },
};
import {
  useCreateReminderMutation,
  useDeleteReminderMutation,
  useGetReminderQuery,
  useUpdateReminderMutation,
} from '../remindersApi';
import type { RootStackParamList } from '../../../navigation/RootNavigator';
import { WhatsAppVerify } from '../WhatsAppVerify';
import type { ContactStatus } from '../whatsappApi';
import { allowanceLine, useGetWhatsAppPlanQuery } from '../../subscriptions/subscriptionsApi';
import { PLAN_PURCHASE_ENABLED, WHATSAPP_REMINDERS_ENABLED } from '../../../config/env';

/** A bare 10-digit number is almost always an Indian mobile number typed without +91. */
function normalizeWhatsapp(raw: string): string {
  const compact = raw.replace(/[\s-]/g, '');
  return /^\d{10}$/.test(compact) ? `+91${compact}` : compact;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** The next whole minute from now, as "HH:MM:00". */
function defaultTime(): string {
  const d = new Date(Date.now() + 60 * 1000);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:00`;
}

/** Add or edit a reminder: what, which day, what time, and optional alarm and WhatsApp. */
export function ReminderEditorScreen() {
  const navigation = useNavigation();
  const { gutter } = useLayout();
  const padStyle = { paddingHorizontal: gutter };
  const params = useRoute<RouteProp<RootStackParamList, 'ReminderEditor'>>().params;
  const reminderId = params?.reminderId;
  const editing = Boolean(reminderId);
  const existing = useGetReminderQuery(reminderId ?? '', { skip: !reminderId });
  const [create, { isLoading: creating }] = useCreateReminderMutation();
  const [update, { isLoading: updating }] = useUpdateReminderMutation();
  const [remove, { isLoading: deleting }] = useDeleteReminderMutation();

  const todayKey = toDateKey(new Date());
  const [title, setTitle] = useState(params?.title ?? '');
  const [note, setNote] = useState('');
  const [day, setDay] = useState(params?.date && params.date >= todayKey ? params.date : todayKey);
  const [time, setTime] = useState<string | null>(params?.time ?? (params?.date && params.date > todayKey ? '09:00:00' : defaultTime()));
  const [whatsapp, setWhatsapp] = useState(false);
  // Shown when WhatsApp is offered, or when this reminder already has a number.
  const [hadWhatsapp, setHadWhatsapp] = useState(false);
  const [waStatus, setWaStatus] = useState<ContactStatus>('NONE');
  const [alarm, setAlarm] = useState(false);
  const [repeat, setRepeat] = useState<Repeat>(params?.repeat ?? 'NONE');
  const [number, setNumber] = useState('');
  const [alarmPrompt, setAlarmPrompt] = useState<Prompt | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The account's WhatsApp allowance (3 free, then the plan), while WhatsApp is on.
  const plan = useGetWhatsAppPlanQuery(undefined, { skip: !whatsapp, refetchOnMountOrArgChange: true });
  const [needsPlan, setNeedsPlan] = useState(false);

  useEffect(() => {
    const r = existing.data;
    if (!r) return;
    const when = new Date(r.remind_at);
    setTitle(r.title);
    setNote(r.note ?? '');
    setDay(toDateKey(when));
    setTime(`${pad(when.getHours())}:${pad(when.getMinutes())}:00`);
    setWhatsapp(Boolean(r.whatsapp_number));
    setHadWhatsapp(Boolean(r.whatsapp_number));
    setAlarm(r.alarm_enabled);
    setRepeat(r.repeat ?? 'NONE');
    setNumber(r.whatsapp_number ?? '');
  }, [existing.data]);

  const save = async () => {
    setError(null);
    setNeedsPlan(false);
    if (!title.trim()) return setError('What should we remind you about?');
    if (!time) return setError('Pick a time.');
    const [hh, mm] = time.split(':').map(Number);
    const at = fromDateKey(day);
    at.setHours(hh, mm, 0, 0);
    // An already-sent reminder can be edited without moving its time.
    const sameTime = Boolean(existing.data && new Date(existing.data.remind_at).getTime() === at.getTime());
    if (at.getTime() <= Date.now() && !sameTime) return setError('That time has already passed. Pick a later time.');
    const phone = whatsapp ? normalizeWhatsapp(number) : '';
    if (whatsapp && !/^\+\d{8,15}$/.test(phone)) return setError('Enter a WhatsApp number, e.g. 9876543210.');
    const unchanged = editing && existing.data?.whatsapp_number === phone;
    // Saved while waiting for their YES (nothing is sent until they reply).
    if (whatsapp && waStatus !== 'VERIFIED' && waStatus !== 'PENDING' && !unchanged) {
      return setError(
        waStatus === 'STOPPED'
            ? 'This number replied STOP, so Memo can’t message it.'
            : 'Ask this number first (“Ask on WhatsApp”); they reply YES to allow.',
      );
    }

    const payload = { title: title.trim(), note: note.trim() || null, remind_at: at.toISOString(), whatsapp_number: whatsapp ? phone : undefined, alarm_enabled: alarm, repeat };
    try {
      const saved = editing
        ? await update({ id: reminderId!, ...payload, clear_whatsapp_number: !whatsapp }).unwrap()
        : await create(payload).unwrap();
      if (new Date(saved.remind_at).getTime() > Date.now()) {
        await scheduleReminder(saved);
      }
      Toast.success(editing ? 'Saved.' : 'Reminder set.', 1.2);
      const ask: Prompt | null = !(await hasNotificationPermission())
        ? 'notifications'
        : !(await hasExactAlarmPermission())
          ? 'exact'
          : saved.alarm_enabled && !(await canShowFullScreenAlarms())
            ? 'fullscreen'
            : null;
      if (ask) setAlarmPrompt(ask);
      else navigation.goBack();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save this reminder.'));
      if (errorCode(err) === 'SUBSCRIPTIONREQUIRED') {
        // The server names the plan's price; a build that can't sell it says so instead.
        if (!PLAN_PURCHASE_ENABLED) setError('Your 3 free WhatsApp reminders are used. Turn off "Also send on WhatsApp" to save this reminder; more WhatsApp reminders are coming soon.');
        setNeedsPlan(true);
        plan.refetch();
      }
    }
  };

  const doDelete = async () => {
    try {
      await remove(reminderId!).unwrap();
      await cancelReminderNotification(reminderId!);
      setConfirmDelete(false);
      navigation.goBack();
    } catch (err) {
      Toast.fail(getErrorMessage(err), 2);
    }
  };

  if (editing && existing.isLoading) {
    return (
      <Screen edges={['top', 'bottom']}>
        <ScreenHeader title="Edit reminder" subtitle="Reminder" close />
        <Skeleton height={56} rounded={14} style={styles.mtLg} />
        <Skeleton height={72} rounded={14} style={styles.mtLg} />
        <Skeleton height={56} rounded={14} style={styles.mtLg} />
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'bottom']} padded={false}>
      <View style={padStyle}>
        <ScreenHeader title={editing ? 'Edit reminder' : 'New reminder'} subtitle="Reminder" close />
        <TextField label="Remind me to" value={title} onChangeText={setTitle} placeholder="e.g. Call mom" maxLength={200} autoFocus={!editing} />
        <TextField label="Note (optional)" value={note} onChangeText={setNote} placeholder="Any details" maxLength={2000} multiline />

        <View style={styles.dayHead}>
          <Text style={styles.label}>Day · {formatFullDate(day)}</Text>
          <DatePicker
            value={fromDateKey(day)}
            precision="day"
            minDate={fromDateKey(todayKey)}
            maxDate={new Date(2035, 11, 31)}
            onChange={(d: Date) => setDay(toDateKey(d))}
            title="Pick a day"
          >
            <CalendarButton />
          </DatePicker>
        </View>
      </View>
      <DateStrip selected={day} today={todayKey} onSelect={setDay} daysBack={0} daysForward={30} />

      <View style={padStyle}>
        <View style={styles.mtLg}>
          <TimeField label="Time" value={time} onChange={setTime} placeholder="Pick a time" />
        </View>

        <View style={styles.repeat}>
          <Text style={[styles.label, styles.section]}>Repeat</Text>
          <ChipRow>
            {REPEAT_OPTIONS.map(o => (
              <Chip key={o.value} label={o.value === 'NONE' ? 'Only once' : o.label} selected={repeat === o.value} onPress={() => setRepeat(o.value)} />
            ))}
          </ChipRow>
          {repeat !== 'NONE' ? <Text style={styles.repeatHint}>{repeatHint(repeat, day, time)}</Text> : null}
        </View>

        <Text style={[styles.label, styles.section]}>Delivery</Text>
        <ListGroup>
          <ListRow
            icon="bell"
            iconColor={colors.danger}
            title="Ring like an alarm"
            subtitle="Rings loudly until you press Stop, for up to the length set in Settings."
            right={<Toggle value={alarm} onChange={setAlarm} accessibilityLabel="Ring like an alarm" />}
            last={!(WHATSAPP_REMINDERS_ENABLED || hadWhatsapp)}
          />
          {WHATSAPP_REMINDERS_ENABLED || hadWhatsapp ? (
          <ListRow
            icon="message"
            subtitle="In addition to the notification on this device"
            iconColor={colors.success}
            title="Also send on WhatsApp"
            right={<Toggle value={whatsapp} onChange={setWhatsapp} accessibilityLabel="Also send on WhatsApp" />}
            last
          />
          ) : null}
        </ListGroup>
        {whatsapp ? (
          <View style={styles.mtLg}>
            <TextField label="WhatsApp number" value={number} onChangeText={setNumber} placeholder="9876543210" keyboardType="phone-pad" />
            {/^\+\d{8,15}$/.test(normalizeWhatsapp(number)) ? <WhatsAppVerify phone={normalizeWhatsapp(number)} onStatus={setWaStatus} /> : null}
            {plan.data && !plan.data.unlimited ? (
              <Text style={[styles.allowance, plan.data.purchase_required && { color: colors.warning }]}>{allowanceLine(plan.data)}</Text>
            ) : null}
            {(plan.data?.purchase_required || needsPlan) && !plan.data?.unlimited ? (
              <Button
                label="See the WhatsApp plan"
                icon="message"
                variant="secondary"
                onPress={() => navigation.navigate('WhatsAppPlan' as never)}
                style={styles.mtSm}
              />
            ) : null}
          </View>
        ) : null}

        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Button label={editing ? 'Save' : 'Set reminder'} onPress={save} loading={creating || updating} size="lg" style={styles.mtLg} />
        {editing ? <Button label="Delete reminder" icon="trash" variant="dangerGhost" onPress={() => setConfirmDelete(true)} style={styles.mtSm} /> : null}
      </View>

      <ConfirmSheet
        visible={Boolean(alarmPrompt)}
        icon={alarmPrompt === 'notifications' ? 'bell' : 'clock'}
        title={alarmPrompt ? PROMPTS[alarmPrompt].title : ''}
        message={alarmPrompt ? PROMPTS[alarmPrompt].message : undefined}
        confirmLabel="Open settings"
        cancelLabel="Not now"
        onConfirm={() => {
          const open = alarmPrompt ? PROMPTS[alarmPrompt].open : null;
          setAlarmPrompt(null);
          (open ? open() : Promise.resolve()).catch(() => undefined).finally(() => navigation.goBack());
        }}
        onCancel={() => {
          setAlarmPrompt(null);
          navigation.goBack();
        }}
      />
      <ConfirmSheet
        visible={confirmDelete}
        icon="trash"
        destructive
        title="Delete this reminder?"
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={doDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </Screen>
  );
}

/** The calendar button that opens the date picker (the picker injects onPress). */
function CalendarButton({ onPress }: { onPress?: () => void }) {
  return <IconButton icon="calendar" accessibilityLabel="Pick another day from the calendar" onPress={() => onPress?.()} />;
}

const styles = StyleSheet.create({
  section: {
    marginBottom: spacing.sm,
    marginLeft: 2,
  },
  label: {
    ...t.micro,
  },
  dayHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  mtLg: {
    marginTop: spacing.lg,
  },
  mtSm: {
    marginTop: spacing.sm,
  },
  allowance: {
    ...t.caption,
    marginTop: spacing.sm,
  },
  repeat: {
    marginTop: spacing.lg,
    marginBottom: spacing.lg,
  },
  repeatHint: {
    ...t.caption,
    marginTop: spacing.xs,
  },
  error: {
    ...t.caption,
    color: colors.danger,
    marginTop: spacing.md,
  },
});
