import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import Button from './Button';
import Message from './Message';
import Screen from './Screen';
import SelectCard from './SelectCard';
import { colors, space } from '../constants/theme';

export default function DashboardLayout({ heading, items }) {
  const { user, signOut } = useAuth();
  const navigation = useNavigation();
  const [serverStatus, setServerStatus] = useState('loading');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api.get(`/dashboard/${String(user.role).toLowerCase()}/`)
      .then(({ data }) => { if (active) setServerStatus(`Connected to SmartEstate backend. Hello, ${data.name}.`); })
      .catch(() => { if (active) { setServerStatus(''); setError('Could not confirm the backend connection. Check that the Django server is running.'); } });
    return () => { active = false; };
  }, [user.role]);

  return (
    <Screen edges={['top', 'bottom']} title={heading} subtitle={`Signed in as ${user.full_name} · ${user.email}`}>
      <View style={{ backgroundColor: colors.card, borderRadius: 12, padding: space.md, marginBottom: space.md }}>
        {serverStatus === 'loading' ? <ActivityIndicator color={colors.teal} /> : <Text style={{ color: colors.teal, lineHeight: 21 }}>{serverStatus}</Text>}
        <Message text={error} />
      </View>
      <Text style={{ color: colors.navy, fontSize: 18, fontWeight: '700', marginBottom: space.sm }}>Your workspace</Text>
      {items.map((item) => (
        <SelectCard
          key={item.title}
          {...item}
          description={item.description || 'Planned module — property marketplace functionality is not included in the supplied files yet.'}
        />
      ))}
      <Button title="My profile" onPress={() => navigation.navigate('Profile')} />
      <Button title="Sign out" variant="outline" onPress={signOut} />
    </Screen>
  );
}
