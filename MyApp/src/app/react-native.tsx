/**
 * The app's view of 'react-native' (metro.config.js sends every
 * `import … from 'react-native'` under src/ and App.tsx here).
 *
 * Everything is React Native's own, except Text and TextInput: they stop
 * growing at MAX_FONT_SCALE times their size. A phone set to its largest
 * system font still gets bigger text, but cards, tiles and the tab bar keep
 * their shape. A screen can still pass its own maxFontSizeMultiplier.
 *
 * React 19 ignores defaultProps on function components, so this is the one
 * place the limit can be set for the whole app.
 */
import React from 'react';
import { Text as RNText, TextInput as RNTextInput } from 'react-native';

export * from 'react-native';

export const MAX_FONT_SCALE = 1.3;

type TextProps = React.ComponentPropsWithRef<typeof RNText>;
type TextInputProps = React.ComponentPropsWithRef<typeof RNTextInput>;

function CappedText(props: TextProps) {
  return <RNText maxFontSizeMultiplier={MAX_FONT_SCALE} {...props} />;
}
CappedText.displayName = 'Text';

function CappedTextInput(props: TextInputProps) {
  return <RNTextInput maxFontSizeMultiplier={MAX_FONT_SCALE} {...props} />;
}
CappedTextInput.displayName = 'TextInput';
// Keeps TextInput.State (the focused field), used by the keyboard handling in Screen.
CappedTextInput.State = RNTextInput.State;

export const Text = CappedText as unknown as typeof RNText;
export const TextInput = CappedTextInput as unknown as typeof RNTextInput;
