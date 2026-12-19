import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { colors, space } from '../constants/theme';

export default function Button({ title, onPress, loading, disabled, variant = 'primary' }) {
  const primary = variant === 'primary';
  return (
    <Pressable onPress={onPress} disabled={loading || disabled} accessibilityRole="button"
      style={({ pressed }) => [styles.base, styles[variant], (pressed || disabled) && styles.dim]}>
      {loading
        ? <ActivityIndicator color={primary ? '#fff' : colors.navy} />
        : <Text style={[styles.text, primary && styles.light]}>{title}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginTop: space.sm },
  primary: { backgroundColor: colors.navy },
  outline: { borderWidth: 1.5, borderColor: colors.navy },
  link: { minHeight: 44 },
  dim: { opacity: 0.6 },
  text: { color: colors.navy, fontSize: 16, fontWeight: '600' },
  light: { color: '#fff' },
});
