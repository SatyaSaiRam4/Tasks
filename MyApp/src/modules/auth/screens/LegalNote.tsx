import React from 'react';
import { Linking, StyleSheet, Text } from 'react-native';
import { publicPage } from '../../../api/servers';
import { colors, font, spacing } from '../../../theme';

const open = (path: string) => () => {
  Linking.openURL(publicPage(path)).catch(() => undefined);
};

/**
 * Under the sign-up and sign-in buttons (Google sign-in can create an account
 * from either screen): what creating an account means, including the 18+
 * age rule (Memo is for adults). A notice with links, not a checkbox, and no
 * birth date is asked for or stored.
 */
export function LegalNote({ action }: { action: string }) {
  return (
    <Text style={styles.note}>
      {action}, you confirm you are 18 or older, agree to Memo’s{' '}
      <Text style={styles.link} onPress={open('/terms')} accessibilityRole="link">
        Terms of Use
      </Text>{' '}
      and have read the{' '}
      <Text style={styles.link} onPress={open('/privacy')} accessibilityRole="link">
        Privacy Policy
      </Text>
      .
    </Text>
  );
}

const styles = StyleSheet.create({
  note: {
    ...font.medium,
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
    marginTop: spacing.lg,
  },
  link: {
    ...font.bold,
    color: colors.primary,
  },
});
