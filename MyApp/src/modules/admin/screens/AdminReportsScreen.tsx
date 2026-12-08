import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Toast from '@ant-design/react-native/lib/toast';
import { colors, spacing, type as t } from '../../../theme';
import { Screen } from '../../../components/Screen';
import { ScreenHeader } from '../../../components/ScreenHeader';
import { Card } from '../../../components/Card';
import { Avatar, Pill, Segmented } from '../../../components/Controls';
import { Button } from '../../../components/Button';
import { SelectSheet } from '../../../components/Sheet';
import { EmptyState, ErrorState, SkeletonList } from '../../../components/Feedback';
import { getErrorMessage } from '../../../utils/apiError';
import { formatFullDate } from '../../../utils/date';
import {
  useListAdminReportsQuery,
  useResolveAdminReportMutation,
  useSetAdminRestrictionsMutation,
  type AdminReport,
  type ModerationAction,
} from '../adminApi';

const REASON: Record<AdminReport['reason'], string> = {
  NAME: 'Name or ID',
  PHOTO: 'Photo',
  SPAM: 'Spam',
  OTHER: 'Something else',
};

const ACTIONS: { value: ModerationAction; label: string; description: string; color?: string }[] = [
  { value: 'DISMISS', label: 'Nothing wrong', description: 'Close the reports' },
  { value: 'HIDE_PHOTO', label: 'Hide photo', description: 'Others never see their photo' },
  { value: 'RESET_NAME', label: 'Reset name', description: 'Name becomes “Memo user”, new User ID' },
  { value: 'MAKE_PRIVATE', label: 'Make private', description: 'They can turn it on again' },
  { value: 'LOCK_PUBLIC', label: 'Lock profile', description: 'Private, and can’t be made public' },
  { value: 'DISABLE_ACCOUNT', label: 'Disable account', description: 'They can’t sign in', color: colors.danger },
];

/** Reports about public profiles: review the name/photo and act on the user. */
export function AdminReportsScreen() {
  const [tab, setTab] = useState<'OPEN' | 'ACTIONED' | 'DISMISSED'>('OPEN');
  const { data, isLoading, isError, error, refetch, isFetching } = useListAdminReportsQuery({ status: tab });
  const [resolve] = useResolveAdminReportMutation();
  const [restrict] = useSetAdminRestrictionsMutation();
  const [acting, setActing] = useState<AdminReport | null>(null);

  const act = (action: ModerationAction) => {
    const report = acting;
    setActing(null);
    if (!report) return;
    resolve({ id: report.id, action })
      .unwrap()
      .then(() => Toast.success('Done', 1.5))
      .catch(err => Toast.fail(getErrorMessage(err), 2));
  };

  const lift = (r: AdminReport) =>
    restrict({ userId: r.user_id, photo_hidden: false, public_locked: false })
      .unwrap()
      .then(() => Toast.success('Restrictions lifted', 1.5))
      .catch(err => Toast.fail(getErrorMessage(err), 2));

  return (
    <Screen onRefresh={refetch} refreshing={isFetching && !isLoading}>
      <ScreenHeader title="Reports" subtitle="Public profiles" />
      <Segmented
        options={[
          { value: 'OPEN', label: 'Open' },
          { value: 'ACTIONED', label: 'Acted on' },
          { value: 'DISMISSED', label: 'Dismissed' },
        ]}
        value={tab}
        onChange={setTab}
        style={styles.tabs}
      />
      {isLoading ? (
        <SkeletonList count={4} height={140} />
      ) : isError ? (
        <ErrorState message={getErrorMessage(error)} onRetry={refetch} />
      ) : !data?.length ? (
        <EmptyState icon="flag" title={tab === 'OPEN' ? 'No open reports' : 'Nothing here'} />
      ) : (
        data.map(r => (
          <Card key={r.id} style={styles.card}>
            <View style={styles.row}>
              <Avatar name={r.user_display_name ?? r.reported_name} emoji={r.user_avatar} photo={r.user_photo_url} size={52} />
              <View style={styles.flex}>
                <Text style={styles.name}>{r.user_display_name ?? 'Deleted account'}</Text>
                <Text style={t.caption}>
                  {r.user_public_id} · {r.user_email}
                </Text>
                {r.reported_name !== r.user_display_name ? <Text style={t.caption}>Reported as “{r.reported_name}”</Text> : null}
              </View>
            </View>
            <Text style={[t.bodyStrong, styles.reason]}>
              {REASON[r.reason]}
              {r.open_reports > 1 && r.status === 'OPEN' ? ` · ${r.open_reports} open reports` : ''}
            </Text>
            {r.note ? <Text style={t.body}>“{r.note}”</Text> : null}
            <Text style={t.caption}>
              {formatFullDate(r.created_at)} · by {r.reporter_public_id ?? 'deleted account'}
              {r.action ? ` · ${ACTIONS.find(a => a.value === r.action)?.label}` : ''}
            </Text>
            <View style={styles.pills}>
              {!r.user_is_active ? <Pill label="Disabled" color={colors.danger} background={colors.dangerSoft} /> : null}
              {r.photo_hidden ? <Pill label="Photo hidden" color={colors.warning} background={colors.warningSoft} /> : null}
              {r.public_locked ? <Pill label="Locked" color={colors.warning} background={colors.warningSoft} /> : null}
            </View>
            <View style={styles.actions}>
              {r.status === 'OPEN' ? <Button size="sm" label="Decide" onPress={() => setActing(r)} style={styles.flex} /> : null}
              {r.photo_hidden || r.public_locked ? (
                <Button size="sm" variant="secondary" label="Lift limits" onPress={() => lift(r)} style={styles.flex} />
              ) : null}
            </View>
          </Card>
        ))
      )}
      <SelectSheet<ModerationAction>
        visible={Boolean(acting)}
        title={acting?.user_display_name ?? ''}
        options={ACTIONS}
        value={null}
        onSelect={act}
        onClose={() => setActing(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  tabs: {
    marginBottom: spacing.lg,
  },
  card: {
    marginBottom: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  name: {
    ...t.heading,
    fontSize: 20,
    lineHeight: 24,
  },
  reason: {
    marginTop: spacing.md,
  },
  pills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
});
