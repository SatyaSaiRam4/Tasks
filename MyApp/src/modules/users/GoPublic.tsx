import React, { useState } from 'react';
import { Linking, StyleSheet, Text } from 'react-native';
import Toast from '@ant-design/react-native/lib/toast';
import { publicPage } from '../../api/servers';
import { colors, spacing, type as t } from '../../theme';
import { ConfirmSheet } from '../../components/Sheet';
import { getErrorMessage } from '../../utils/apiError';
import { useGetMeQuery, useUpdateSettingsMutation } from './usersApi';

/**
 * Turning the public profile on: the first time, the Community Guidelines
 * must be accepted (the server refuses otherwise). Returns the switch handler
 * and the sheet to render.
 */
export function useGoPublic() {
  const me = useGetMeQuery();
  const [updateSettings] = useUpdateSettingsMutation();
  const [asking, setAsking] = useState(false);

  const save = (body: Parameters<typeof updateSettings>[0]) =>
    updateSettings(body)
      .unwrap()
      .catch(err => Toast.fail(getErrorMessage(err), 3));

  const settings = me.data?.settings;
  /** Public, but hidden from others until the guidelines are accepted (profiles made public before they existed). */
  const needsAcceptance = Boolean(settings?.is_public_profile && !settings.guidelines_accepted_at);
  const askToAccept = () => setAsking(true);

  const setPublic = (on: boolean) => {
    if (on && !me.data?.settings.guidelines_accepted_at) setAsking(true);
    else save({ is_public_profile: on });
  };

  const sheet = (
    <ConfirmSheet
      visible={asking}
      icon="users"
      title="Community Guidelines"
      message="People who know your User ID will see your name, photo and streak. Keep them friendly: no offensive names or photos, no pretending to be someone else."
      confirmLabel="I agree"
      onConfirm={() => {
        setAsking(false);
        save({ is_public_profile: true, accept_guidelines: true });
      }}
      onCancel={() => setAsking(false)}
    >
      <Text
        style={styles.link}
        accessibilityRole="link"
        onPress={() => Linking.openURL(publicPage('/community-guidelines')).catch(() => undefined)}
      >
        Read the full guidelines
      </Text>
    </ConfirmSheet>
  );

  return { setPublic, sheet, needsAcceptance, askToAccept };
}

const styles = StyleSheet.create({
  link: {
    ...t.bodyStrong,
    color: colors.gold,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
});
