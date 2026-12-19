import React, { useState } from 'react';
import { Lock } from 'lucide-react-native';
import Button from '../../components/Button';
import Message from '../../components/Message';
import Screen from '../../components/Screen';
import TextField from '../../components/TextField';
import * as auth from '../../services/auth';

export default function ResetPasswordScreen({ route, navigation }) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [note, setNote] = useState({ text: '', success: false });
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (password !== confirm) return setNote({ text: 'Passwords do not match.' });
    setBusy(true);
    try {
      const data = await auth.resetPassword({ reset_token: route.params.token, password, confirm_password: confirm });
      setNote({ text: data.detail, success: true });
    } catch (e) {
      setNote({ text: auth.errorText(e) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title="New password" subtitle="Use at least 8 characters.">
      <TextField label="New password" icon={Lock} secure value={password} onChangeText={setPassword} />
      <TextField label="Confirm new password" icon={Lock} secure value={confirm} onChangeText={setConfirm} />
      <Message {...note} />
      {note.success
        ? <Button title="Go to sign in" onPress={() => navigation.popTo('Login')} />
        : <Button title="Reset password" onPress={submit} loading={busy} disabled={!password || !confirm} />}
    </Screen>
  );
}
