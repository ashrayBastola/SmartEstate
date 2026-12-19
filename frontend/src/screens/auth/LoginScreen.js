import React, { useState } from 'react';
import { Lock, Mail } from 'lucide-react-native';
import Button from '../../components/Button';
import Message from '../../components/Message';
import Screen from '../../components/Screen';
import TextField from '../../components/TextField';
import { useAuth } from '../../context/AuthContext';
import * as auth from '../../services/auth';

export default function LoginScreen({ navigation }) {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!email.trim() || !password) return setError('Enter your email and password.');
    setBusy(true);
    setError('');
    try {
      await signIn(await auth.login(email.trim(), password));
    } catch (e) {
      if (e.response?.data?.code === 'unverified') {
        try {
          await auth.sendOtp(email.trim(), 'VERIFY');
          navigation.navigate('Otp', { email: email.trim(), purpose: 'VERIFY' });
        } catch (sendError) {
          setError(auth.errorText(sendError));
        }
      } else setError(auth.errorText(e));
      setBusy(false);
    }
  };

  return (
    <Screen title="Welcome back" subtitle="Sign in to your account.">
      <TextField label="Email address" icon={Mail} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
      <TextField label="Password" icon={Lock} secure value={password} onChangeText={setPassword} />
      <Button title="Forgot password?" variant="link" onPress={() => navigation.navigate('ForgotPassword')} />
      <Message text={error} />
      <Button title="Sign in" onPress={submit} loading={busy} />
      <Button title="Create account" variant="link" onPress={() => navigation.navigate('RoleSelect')} />
    </Screen>
  );
}
