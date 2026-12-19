import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';
import { colors, space } from '../constants/theme';

export default function TextField({ label, icon: Icon, secure, ...props }) {
  const [hidden, setHidden] = useState(true);
  const Toggle = hidden ? Eye : EyeOff;
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.box}>
        {Icon && <Icon size={18} color={colors.muted} />}
        <TextInput style={styles.input} accessibilityLabel={label} placeholderTextColor="#98A4AE"
          secureTextEntry={secure && hidden} autoCapitalize={secure ? 'none' : 'sentences'} {...props} />
        {secure && (
          <Pressable onPress={() => setHidden(!hidden)} hitSlop={12} accessibilityLabel="Show or hide password">
            <Toggle size={18} color={colors.muted} />
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: space.md },
  label: { color: colors.navy, fontWeight: '600', marginBottom: space.xs },
  box: { flexDirection: 'row', alignItems: 'center', gap: space.sm, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 14 },
  input: { flex: 1, height: 50, color: colors.navy, fontSize: 16 },
});
