import React, { useEffect, useState } from 'react';
import Button from '../../components/Button';
import Message from '../../components/Message';
import Screen from '../../components/Screen';
import TextField from '../../components/TextField';
import { useAuth } from '../../context/AuthContext';
import * as auth from '../../services/auth';

export default function OtpScreen({ route, navigation }) {
  const { email, purpose } = route.params;
  const { signIn } = useAuth();
  const [code, setCode] = useState('');
  const [note, setNote] = useState({ text: '', success: false });
  const [busy, setBusy] = useState(false);
  const [sentAt, setSentAt] = useState(Date.now());
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const elapsed = Math.max(0, Math.floor((now - sentAt) / 1000));
  const left = Math.max(0, 300 - elapsed);
  const wait = Math.max(0, 60 - elapsed);

  const verify = async () => {
    setBusy(true);
    setNote({ text: '' });
    try {
      const data = await auth.verifyOtp(email, code, purpose);
      if (purpose === 'RESET') navigation.replace('ResetPassword', { token: data.reset_token });
      else await signIn(data);
    } catch (e) {
      setNote({ text: auth.errorText(e) });
      setBusy(false);
    }
  };

  const resend = async () => {
    try {
      await auth.sendOtp(email, purpose);
      setSentAt(Date.now());
      setNow(Date.now());
      setNote({ text: 'If the account is eligible, a new code has been issued.', success: true });
    } catch (e) {
      setNote({ text: auth.errorText(e) });
    }
  };

  const time = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  return (
    <Screen title="Enter your code" subtitle={`Six-digit code for ${email}. ${left ? `Expires in ${time}.` : 'The code has expired.'}`}>
      <TextField label="Verification code" value={code} onChangeText={(v) => setCode(v.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={6} textContentType="oneTimeCode" />
      <Message {...note} />
      <Button title="Verify code" onPress={verify} loading={busy} disabled={code.length !== 6} />
      <Button title={wait ? `Resend code in ${wait}s` : 'Resend code'} variant="link" onPress={resend} disabled={wait > 0} />
    </Screen>
  );
}
