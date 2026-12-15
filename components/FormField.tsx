import React from 'react';
import { View, Text, TextInput, StyleSheet, TextInputProps } from 'react-native';
import { FontFamily, FontSize, Radius, Spacing } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';

interface FormFieldProps extends TextInputProps {
  label: string;
  error?: string;
  rightElement?: React.ReactNode;
}

export default function FormField({
  label,
  error,
  rightElement,
  style,
  multiline,
  onFocus,
  onBlur,
  ...textInputProps
}: FormFieldProps) {
  const [focused, setFocused] = React.useState(false);
  const { colors, isDark } = useTheme();

  const borderColor = error
    ? colors.danger
    : focused
    ? colors.accent
    : colors.line;

  return (
    <View style={styles.wrapper}>
      <Text style={[styles.label, { color: colors.textPrimary }]}>{label}</Text>
      <View
        style={[
          styles.inputRow,
          multiline && styles.multilineRow,
          { backgroundColor: colors.background, borderColor },
        ]}
      >
        <TextInput
          multiline={multiline}
          style={[
            styles.input,
            multiline && styles.multilineInput,
            { color: colors.textPrimary },
            style,
          ]}
          placeholderTextColor={colors.textSecondary}
          keyboardAppearance={isDark ? 'dark' : 'light'}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          {...textInputProps}
        />
        {rightElement}
      </View>
      {error ? (
        <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: Spacing.lg,
  },
  label: {
    fontFamily: FontFamily.semiBold,
    fontSize: FontSize.sm,
    marginBottom: Spacing.sm,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    minHeight: 48,
  },
  multilineRow: {
    alignItems: 'flex-start',
    paddingTop: Spacing.xs,
  },
  input: {
    flex: 1,
    fontFamily: FontFamily.regular,
    fontSize: FontSize.base,
    paddingVertical: Spacing.md,
  },
  multilineInput: {
    minHeight: 84,
    textAlignVertical: 'top',
  },
  errorText: {
    marginTop: Spacing.xs,
    fontFamily: FontFamily.regular,
    fontSize: FontSize.sm,
  },
});
