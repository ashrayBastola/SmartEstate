import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Text } from 'react-native';
import { Briefcase, Building2, FileText, Globe, MapPin } from 'lucide-react-native';
import Button from '../../components/Button';
import Message from '../../components/Message';
import Screen from '../../components/Screen';
import SelectCard from '../../components/SelectCard';
import TextField from '../../components/TextField';
import { colors, space } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { errorText } from '../../services/auth';
import * as properties from '../../services/properties';

const TYPES = [
  ['INDIVIDUAL', 'Individual Owner', 'Listing your own personal property'],
  ['AGENT', 'Real Estate Agent', 'Licensed property broker or agent'],
  ['COMPANY', 'Real Estate Company', 'Registered agency or developer'],
];

const heading = { color: colors.navy, fontSize: 17, fontWeight: '700', marginTop: space.md, marginBottom: space.sm };

export default function SellerProfileScreen({ navigation }) {
  const { user, updateUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ text: '', success: false });
  const [form, setForm] = useState({
    seller_account_type: user.seller_account_type || 'INDIVIDUAL',
    business_name: '',
    license_number: '',
    office_address: '',
    website: '',
    years_of_experience: '0',
    bio: '',
  });

  const set = (key) => (value) => setForm((prev) => ({ ...prev, [key]: value }));

  useEffect(() => {
    (async () => {
      try {
        const data = await properties.fetchSellerProfile();
        setForm({
          seller_account_type: data.seller_account_type || user.seller_account_type || 'INDIVIDUAL',
          business_name: data.business_name || '',
          license_number: data.license_number || '',
          office_address: data.office_address || '',
          website: data.website || '',
          years_of_experience: String(data.years_of_experience ?? 0),
          bio: data.bio || '',
        });
      } catch (e) {
        setMsg({ text: errorText(e) });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const submit = async () => {
    if (['AGENT', 'COMPANY'].includes(form.seller_account_type) && !form.business_name.trim()) {
      return setMsg({ text: 'Enter an agency or company name for Agent/Company accounts.' });
    }
    setSaving(true);
    setMsg({ text: '' });
    try {
      const updated = await properties.updateSellerProfile({
        ...form,
        years_of_experience: Math.max(0, parseInt(form.years_of_experience, 10) || 0),
      });
      updateUser({ ...user, seller_account_type: updated.seller_account_type });
      setMsg({ text: 'Seller profile updated.', success: true });
    } catch (e) {
      setMsg({ text: errorText(e) });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Screen edges={['top', 'bottom']} title="Seller profile">
        <ActivityIndicator color={colors.teal} style={{ marginTop: space.xl }} />
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'bottom']} title="Seller profile" subtitle="Configure your seller account type and business details.">
      <Text style={[heading, { marginTop: 0 }]}>Account type</Text>
      {TYPES.map(([value, title, description]) => (
        <SelectCard
          key={value}
          title={title}
          description={description}
          selected={form.seller_account_type === value}
          onPress={() => set('seller_account_type')(value)}
        />
      ))}

      <Text style={heading}>Business & profile details</Text>
      <TextField label="Agency / Business name" icon={Building2} value={form.business_name} onChangeText={set('business_name')} placeholder="Optional for individual owners" />
      <TextField label="License / Registration number" icon={FileText} value={form.license_number} onChangeText={set('license_number')} />
      <TextField label="Office / Service address" icon={MapPin} value={form.office_address} onChangeText={set('office_address')} />
      <TextField label="Years of experience" icon={Briefcase} value={form.years_of_experience} onChangeText={(v) => set('years_of_experience')(v.replace(/\D/g, ''))} keyboardType="number-pad" />
      <TextField label="Website URL" icon={Globe} value={form.website} onChangeText={set('website')} autoCapitalize="none" keyboardType="url" placeholder="https://..." />
      <TextField label="About / Bio" value={form.bio} onChangeText={set('bio')} multiline numberOfLines={3} style={{ flex: 1, minHeight: 80, textAlignVertical: 'top', paddingVertical: 12, color: colors.navy, fontSize: 16 }} />

      <Message {...msg} />
      <Button title="Save seller profile" onPress={submit} loading={saving} />
      <Button title="Back to dashboard" variant="outline" onPress={() => navigation.goBack()} />
    </Screen>
  );
}
