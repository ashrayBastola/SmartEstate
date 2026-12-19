import React, { useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { Lock, Mail, Phone, User } from 'lucide-react-native';
import Button from '../../components/Button';
import Message from '../../components/Message';
import Screen from '../../components/Screen';
import SelectCard from '../../components/SelectCard';
import TextField from '../../components/TextField';
import { colors, space } from '../../constants/theme';
import * as auth from '../../services/auth';

const TYPES = [['INDIVIDUAL', 'Individual Owner'], ['AGENT', 'Real Estate Agent'], ['COMPANY', 'Real Estate Company']];

export default function RegisterScreen({ route, navigation }) {
  const { role } = route.params;
  const [form, setForm] = useState({ full_name: '', email: '', phone_number: '', password: '', confirm_password: '', seller_account_type: null, accept_terms: false });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  const validate = () => {
    if (!form.full_name.trim()) return 'Enter your full name.';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) return 'Enter a valid email address.';
    if (!/^\+?\d{7,15}$/.test(form.phone_number)) return 'Enter a valid phone number, digits only.';
    if (role === 'SELLER' && !form.seller_account_type) return 'Choose a seller account type.';
    if (form.password.length < 8) return 'Use at least 8 characters for your password.';
    if (form.password !== form.confirm_password) return 'Passwords do not match.';
    if (!form.accept_terms) return 'Accept the Terms and Conditions to continue.';
    return '';
  };

  const submit = async () => {
    const problem = validate();
    setError(problem);
    if (problem) return;
    setBusy(true);
    try {
      const { email } = await auth.register({ ...form, email: form.email.trim(), role });
      navigation.replace('Otp', { email, purpose: 'VERIFY' });
    } catch (e) {
      setError(auth.errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title={role === 'SELLER' ? 'Seller account' : 'Buyer account'} subtitle="Enter your details to register.">
      <TextField label="Full name" icon={User} value={form.full_name} onChangeText={set('full_name')} />
      <TextField label="Email address" icon={Mail} value={form.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" />
      <TextField label="Phone number" icon={Phone} value={form.phone_number} onChangeText={set('phone_number')} keyboardType="phone-pad" />
      {role === 'SELLER' && TYPES.map(([value, title]) => (
        <SelectCard key={value} title={title} selected={form.seller_account_type === value} onPress={() => set('seller_account_type')(value)} />
      ))}
      <TextField label="Password" icon={Lock} secure value={form.password} onChangeText={set('password')} />
      <TextField label="Confirm password" icon={Lock} secure value={form.confirm_password} onChangeText={set('confirm_password')} />
      <View style={styles.terms}>
        <Switch value={form.accept_terms} onValueChange={set('accept_terms')} trackColor={{ true: colors.teal }} />
        <Text style={styles.text}>I accept the Terms and Conditions</Text>
      </View>
      <Message text={error} />
      <Button title="Create account" onPress={submit} loading={busy} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  terms: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  text: { flex: 1, color: colors.muted },
});
