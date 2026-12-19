import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, space } from '../constants/theme';

export default function SelectCard({ icon: Icon, title, description, selected, onPress }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected }}
      style={[styles.card, selected && styles.selected]}>
      {Icon && <Icon size={26} color={colors.teal} />}
      <View style={styles.body}>
        <Text style={styles.title}>{title}</Text>
        {description && <Text style={styles.text}>{description}</Text>}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, marginBottom: space.sm, backgroundColor: colors.card, borderRadius: 14, borderWidth: 1.5, borderColor: colors.border },
  selected: { borderColor: colors.teal, backgroundColor: '#EAF7F4' },
  body: { flex: 1 },
  title: { color: colors.navy, fontSize: 16, fontWeight: '600' },
  text: { color: colors.muted, marginTop: 2 },
});
