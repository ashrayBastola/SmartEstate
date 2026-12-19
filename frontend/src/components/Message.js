import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { colors, space } from '../constants/theme';

export default function Message({ text, success }) {
  if (!text) return null;
  return <Text accessibilityLiveRegion="polite" style={[styles.text, { color: success ? colors.teal : colors.error }]}>{text}</Text>;
}

const styles = StyleSheet.create({ text: { marginVertical: space.sm, lineHeight: 20 } });
