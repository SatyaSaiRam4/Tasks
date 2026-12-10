import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { MAX_FONT_SCALE } from '../../app/react-native';
import { colors, font, spacing, type as t } from '../../theme';
import { PinPad } from '../../components/PinPad';
import { RealIcon } from '../../components/RealIcon';
import { FadeIn } from '../../components/Feedback';
import { getErrorMessage } from '../../utils/apiError';
import { ForgotPin } from './ForgotPin';
import { useSetupVaultMutation, useUnlockVaultMutation, type VaultStatus } from './vaultApi';

const PIN_LENGTH = 4;

/** The lock screen: first-time PIN setup (with confirmation), or unlock. */
export function VaultLock({ status, onLockedRefresh }: { status: VaultStatus; onLockedRefresh: () => void }) {
  const [setup, { isLoading: settingUp }] = useSetupVaultMutation();
  const [unlock, { isLoading: unlocking }] = useUnlockVaultMutation();
  const [pin, setPin] = useState('');
  const [first, setFirst] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [errorKey, setErrorKey] = useState(0);
  const [forgot, setForgot] = useState(false);
  const lockedUntil = status.locked_until ? new Date(status.locked_until).getTime() : 0;
  const [now, setNow] = useState(Date.now());
  const lockedOut = lockedUntil > now;
  // The whole lock (picture, words, keypad) should fit above the tab bar
  // without scrolling; on shorter phones everything tightens up a little.
  const { height, fontScale } = useWindowDimensions();
  const compact = height / Math.min(Math.max(fontScale, 1), MAX_FONT_SCALE) < 860;

  useEffect(() => {
    if (!lockedOut) return;
    const id = setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= lockedUntil) onLockedRefresh();
    }, 1000);
    return () => clearInterval(id);
  }, [lockedOut, lockedUntil, onLockedRefresh]);

  const fail = (msg: string) => {
    setMessage(msg);
    setErrorKey(k => k + 1);
    setPin('');
  };

  useEffect(() => {
    if (pin.length !== PIN_LENGTH) return;
    const value = pin;
    (async () => {
      if (!status.has_pin) {
        if (!first) {
          setFirst(value);
          setPin('');
          setMessage(null);
          return;
        }
        if (first !== value) {
          setFirst(null);
          return fail("Those PINs didn't match. Let's try again.");
        }
        try {
          await setup({ pin: value }).unwrap();
        } catch (err) {
          setFirst(null);
          fail(getErrorMessage(err, 'Could not set your PIN.'));
        }
        return;
      }
      try {
        await unlock({ pin: value }).unwrap();
      } catch (err) {
        fail(getErrorMessage(err, 'Incorrect PIN.'));
        onLockedRefresh();
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pin]);

  const title = !status.has_pin ? (first ? 'Confirm your Vault PIN' : 'Create a Vault PIN') : 'Unlock your Vault';
  const subtitle = !status.has_pin
    ? first
      ? 'Enter the same 4 digits again.'
      : '4 digits to keep your notes private. Forgot it later? Your account password sets a new one.'
    : lockedOut
      ? `Too many tries. Try again in ${Math.ceil((lockedUntil - now) / 1000)}s.`
      : 'Enter your 4-digit PIN.';

  return (
    <FadeIn style={styles.root}>
      <View style={[styles.lockArt, compact && styles.lockArtCompact]}>
        <RealIcon name="lock" size={compact ? 60 : 88} />
      </View>
      <Text style={[t.title, styles.center]}>{title}</Text>
      <Text style={[t.body, styles.subtitle, !status.has_pin && styles.subtitleSetup]}>{subtitle}</Text>
      <View style={[styles.messageSlot, compact && styles.messageSlotCompact]}>
        {message ? (
          <Text style={styles.message} accessibilityLiveRegion="assertive">
            {message}
          </Text>
        ) : null}
      </View>
      <PinPad value={pin} onChange={setPin} length={PIN_LENGTH} errorKey={errorKey} disabled={lockedOut || settingUp || unlocking} keySize={compact ? 58 : 66} />
      {status.has_pin ? (
        <Pressable onPress={() => setForgot(true)} hitSlop={10} style={styles.forgot} accessibilityRole="button">
          <Text style={styles.forgotText}>Forgot PIN?</Text>
        </Pressable>
      ) : null}
      <ForgotPin
        visible={forgot}
        onClose={() => {
          setForgot(false);
          onLockedRefresh();
        }}
      />
    </FadeIn>
  );
}

const styles = StyleSheet.create({
  root: {
    paddingTop: spacing.sm,
    alignItems: 'stretch',
  },
  lockArt: {
    height: 110,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockArtCompact: {
    height: 72,
  },
  center: {
    textAlign: 'center',
  },
  subtitle: {
    textAlign: 'center',
    color: colors.textSecondary,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  // Room for the longest (3-line) setup message, so the keypad never shifts
  // between "Create" and "Confirm" and a thumb doesn't land between keys.
  subtitleSetup: {
    minHeight: 22 * 3,
  },
  messageSlot: {
    minHeight: 40,
    justifyContent: 'center',
  },
  messageSlotCompact: {
    minHeight: 30,
  },
  forgot: {
    alignSelf: 'center',
    marginTop: spacing.lg,
    paddingVertical: spacing.xs,
  },
  forgotText: {
    ...font.semibold,
    color: colors.gold,
    fontSize: 15,
  },
  message: {
    ...font.semibold,
    color: colors.danger,
    textAlign: 'center',
  },
});
