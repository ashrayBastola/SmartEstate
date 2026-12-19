import React, { useState } from 'react';
import { Mail } from 'lucide-react-native';
import Button from '../../components/Button';
import Message from '../../components/Message';
import Screen from '../../components/Screen';
import TextField from '../../components/TextField';
import * as auth from '../../services/auth';

export default function ForgotPasswordScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      await auth.sendOtp(email.trim(), 'RESET');
      navigation.navigate('Otp', { email: email.trim(), purpose: 'RESET' });
    } catch (e) {
      setError(auth.errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title="Forgot password" subtitle="Enter your registered email to request a code.">
      <TextField label="Email address" icon={Mail} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
      <Message text={error} />
      <Button title="Request code" onPress={submit} loading={busy} disabled={!email.trim()} />
    </Screen>
  );
}
