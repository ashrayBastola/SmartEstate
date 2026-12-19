import React, { useState } from 'react';
import { Text } from 'react-native';
import { Lock, Phone, User } from 'lucide-react-native';
import Button from '../../components/Button';
import Message from '../../components/Message';
import Screen from '../../components/Screen';
import SelectCard from '../../components/SelectCard';
import TextField from '../../components/TextField';
import { colors, space } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import * as auth from '../../services/auth';

const TYPES = [['INDIVIDUAL', 'Individual Owner'], ['AGENT', 'Real Estate Agent'], ['COMPANY', 'Real Estate Company']];
const heading = { color: colors.navy, fontSize: 18, fontWeight: '700', marginTop: space.lg, marginBottom: space.sm };

export default function ProfileScreen({ navigation }) {
  const { user, updateUser, signIn } = useAuth();

  // --- profile details ---
  const [fullName, setFullName] = useState(user.full_name);
  const [phone, setPhone] = useState(user.phone_number);
  const [type, setType] = useState(user.seller_account_type);
  const [profileMsg, setProfileMsg] = useState({ text: '', success: false });
  const [savingProfile, setSavingProfile] = useState(false);

  const saveProfile = async () => {
    if (fullName.trim().length < 2) return setProfileMsg({ text: 'Enter your full name.' });
    if (!/^\+?\d{7,15}$/.test(phone)) return setProfileMsg({ text: 'Enter a valid phone number, digits only.' });
    setSavingProfile(true);
    try {
      const body = { full_name: fullName.trim(), phone_number: phone };
      if (user.role === 'SELLER') body.seller_account_type = type;
      updateUser(await auth.updateProfile(body));
      setProfileMsg({ text: 'Profile updated.', success: true });
    } catch (e) {
      setProfileMsg({ text: auth.errorText(e) });
    } finally {
      setSavingProfile(false);
    }
  };

  // --- change password ---
  const [pw, setPw] = useState({ current_password: '', password: '', confirm_password: '' });
  const [pwMsg, setPwMsg] = useState({ text: '', success: false });
  const [savingPw, setSavingPw] = useState(false);
  const setPwField = (key) => (value) => setPw((p) => ({ ...p, [key]: value }));

  const savePassword = async () => {
    if (!pw.current_password) return setPwMsg({ text: 'Enter your current password.' });
    if (pw.password.length < 8) return setPwMsg({ text: 'Use at least 8 characters for your new password.' });
    if (pw.password !== pw.confirm_password) return setPwMsg({ text: 'Passwords do not match.' });
    setSavingPw(true);
    try {
      const session = await auth.changePassword(pw);
      await signIn(session); // old tokens are revoked by the server, so store the new session
      setPw({ current_password: '', password: '', confirm_password: '' });
      setPwMsg({ text: 'Password changed.', success: true });
    } catch (e) {
      setPwMsg({ text: auth.errorText(e) });
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <Screen edges={['top', 'bottom']} title="My profile" subtitle={`${user.email} · ${user.role.toLowerCase()}`}>
      <Text style={[heading, { marginTop: 0 }]}>Personal details</Text>
      <TextField label="Full name" icon={User} value={fullName} onChangeText={setFullName} />
      <TextField label="Phone number" icon={Phone} value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
      {user.role === 'SELLER' && TYPES.map(([value, title]) => (
        <SelectCard key={value} title={title} selected={type === value} onPress={() => setType(value)} />
      ))}
      <Message {...profileMsg} />
      <Button title="Save changes" onPress={saveProfile} loading={savingProfile} />

      <Text style={heading}>Change password</Text>
      <TextField label="Current password" icon={Lock} secure value={pw.current_password} onChangeText={setPwField('current_password')} />
      <TextField label="New password" icon={Lock} secure value={pw.password} onChangeText={setPwField('password')} />
      <TextField label="Confirm new password" icon={Lock} secure value={pw.confirm_password} onChangeText={setPwField('confirm_password')} />
      <Message {...pwMsg} />
      <Button title="Update password" onPress={savePassword} loading={savingPw} />

      <Button title="Back to dashboard" variant="outline" onPress={() => navigation.goBack()} />
    </Screen>
  );
}
