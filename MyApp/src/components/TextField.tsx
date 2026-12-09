import React, { forwardRef, useState } from 'react';
import { useSheetInput } from './Sheet';
import { useRevealAboveKeyboard } from './Screen';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { colors, font, fontSize, hitSlop, radius, spacing, type as t } from '../theme';
import { Icon, type IconName } from './Icon';

interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  error?: string | null;
  hint?: string;
  icon?: IconName;
  secureToggle?: boolean;
  multiline?: boolean;
  minHeight?: number;
}

/** Labeled input with a champagne focus edge, inline error, optional icon and show/hide for secrets. */
export const TextField = forwardRef<React.ComponentRef<typeof TextInput>, TextFieldProps>(function TextFieldImpl(
  { label, error, hint, icon, secureToggle, secureTextEntry, multiline, minHeight, onFocus, onBlur, ...rest },
  ref,
) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(Boolean(secureTextEntry));
  // Inside a bottom sheet, typing moves the sheet up out of the keyboard's way.
  const sheet = useSheetInput();
  // On a screen, the field scrolls up above the keyboard.
  const reveal = useRevealAboveKeyboard();
  const multilineHeight = minHeight ?? 120;

  return (
    <View style={styles.wrap}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View
        style={[
          styles.field,
          multiline && [styles.fieldMultiline, { minHeight: multilineHeight }],
          focused && styles.focused,
          Boolean(error) && styles.errored,
        ]}
      >
        {icon ? <Icon name={icon} size={18} color={focused ? colors.gold : colors.textTertiary} strokeWidth={1.7} /> : null}
        <TextInput
          ref={ref}
          placeholderTextColor={colors.textTertiary}
          selectionColor={colors.gold}
          cursorColor={colors.gold}
          secureTextEntry={secureToggle ? hidden : secureTextEntry}
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : 'center'}
          accessibilityLabel={label ?? rest.placeholder}
          {...rest}
          onFocus={e => {
            setFocused(true);
            sheet?.onInputFocus();
            if (!sheet) reveal?.();
            onFocus?.(e);
          }}
          onBlur={e => {
            setFocused(false);
            sheet?.onInputBlur();
            onBlur?.(e);
          }}
          style={[styles.input, multiline && styles.multiline]}
        />
        {secureToggle ? (
          <Pressable
            onPress={() => setHidden(h => !h)}
            hitSlop={hitSlop}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show' : 'Hide'}
          >
            <Icon name={hidden ? 'eye' : 'eye-off'} size={18} color={focused ? colors.textSecondary : colors.textTertiary} strokeWidth={1.7} />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : hint ? (
        <Text style={styles.hint}>{hint}</Text>
      ) : null}
    </View>
  );
});

/** The shared look of every input-like field (also used by the picker fields). */
export const fieldStyles = StyleSheet.create({
  label: {
    ...t.micro,
    marginBottom: spacing.sm,
    marginLeft: 2,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 56,
    paddingHorizontal: spacing.lg + 2,
    borderRadius: radius.md,
    backgroundColor: colors.glassStrong,
    borderWidth: 1,
    borderColor: colors.border,
  },
});

const styles = StyleSheet.create({
  fieldMultiline: {
    alignItems: 'flex-start',
    paddingVertical: spacing.md,
  },
  wrap: {
    marginBottom: spacing.lg,
  },
  label: fieldStyles.label,
  field: fieldStyles.field,
  focused: {
    borderColor: colors.gold,
    backgroundColor: colors.goldSoft,
  },
  errored: {
    borderColor: colors.danger,
  },
  input: {
    ...font.medium,
    flex: 1,
    color: colors.text,
    fontSize: fontSize.body,
    paddingVertical: 0,
    minHeight: 24,
  },
  multiline: {
    ...font.regular,
    lineHeight: 23,
    minHeight: 90,
  },
  error: {
    ...font.medium,
    marginTop: spacing.xs + 2,
    marginLeft: 2,
    color: colors.danger,
    fontSize: fontSize.caption,
  },
  hint: {
    ...font.regular,
    marginTop: spacing.xs + 2,
    marginLeft: 2,
    color: colors.textTertiary,
    fontSize: fontSize.caption,
  },
});
