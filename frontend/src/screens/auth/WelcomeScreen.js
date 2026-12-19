import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Building2 } from 'lucide-react-native';
import Button from '../../components/Button';
import Screen from '../../components/Screen';
import { colors, space } from '../../constants/theme';

export default function WelcomeScreen({ navigation }) {
  return (
    <Screen edges={['top', 'bottom']}>
      <View style={styles.hero}>
        <Building2 size={72} color={colors.teal} />
        <Text style={styles.name}>SmartEstate</Text>
        <Text style={styles.text}>Buy, sell and rent houses, land and apartments across Nepal.</Text>
      </View>
      <Button title="Sign in" onPress={() => navigation.navigate('Login')} />
      <Button title="Create account" variant="outline" onPress={() => navigation.navigate('RoleSelect')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: space.xl },
  name: { fontSize: 34, fontWeight: '800', color: colors.navy, marginTop: space.md },
  text: { textAlign: 'center', color: colors.muted, fontSize: 16, marginTop: space.sm },
});
