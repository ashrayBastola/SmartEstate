import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Bath, BedDouble, DollarSign, Home, MapPin, Maximize2 } from 'lucide-react-native';
import Button from '../../components/Button';
import Message from '../../components/Message';
import Screen from '../../components/Screen';
import TextField from '../../components/TextField';
import { colors, space } from '../../constants/theme';
import { errorText } from '../../services/auth';
import * as properties from '../../services/properties';

const LISTING_TYPES = [
  ['SALE', 'For Sale'],
  ['RENT', 'For Rent'],
];

const AVAILABILITY = ['AVAILABLE', 'RESERVED', 'SOLD', 'RENTED', 'UNAVAILABLE'];

export default function PropertyFormScreen({ route, navigation }) {
  const slug = route.params?.slug || null;
  const isEdit = Boolean(slug);

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    title: '',
    category: null,
    listing_type: 'SALE',
    availability_status: 'AVAILABLE',
    price: '',
    area_sqft: '',
    bedrooms: '0',
    bathrooms: '0',
    address: '',
    city: '',
    description: '',
  });

  const set = (key) => (value) => setForm((prev) => ({ ...prev, [key]: value }));

  useEffect(() => {
    (async () => {
      try {
        const cats = await properties.fetchCategories();
        setCategories(cats);
        if (isEdit) {
          const item = await properties.fetchListing(slug);
          setForm({
            title: item.title || '',
            category: item.category,
            listing_type: item.listing_type || 'SALE',
            availability_status: item.availability_status || 'AVAILABLE',
            price: String(item.price || ''),
            area_sqft: item.area_sqft ? String(item.area_sqft) : '',
            bedrooms: String(item.bedrooms ?? 0),
            bathrooms: String(item.bathrooms ?? 0),
            address: item.address || '',
            city: item.city || '',
            description: item.description || '',
          });
        } else if (cats.length > 0) {
          setForm((prev) => ({ ...prev, category: cats[0].id }));
        }
      } catch (e) {
        setError(errorText(e));
      } finally {
        setLoading(false);
      }
    })();
  }, [isEdit, slug]);

  const validate = () => {
    if (!form.title.trim()) return 'Enter a property title.';
    if (!form.category) return 'Choose a property category.';
    if (!form.price || Number(form.price) <= 0) return 'Enter a valid price greater than zero.';
    if (!form.address.trim()) return 'Enter the property address.';
    if (!form.city.trim()) return 'Enter the city.';
    return '';
  };

  const submit = async () => {
    const problem = validate();
    setError(problem);
    if (problem) return;

    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        category: form.category,
        listing_type: form.listing_type,
        availability_status: form.availability_status,
        price: Number(form.price).toFixed(2),
        area_sqft: form.area_sqft ? parseInt(form.area_sqft, 10) : null,
        bedrooms: parseInt(form.bedrooms, 10) || 0,
        bathrooms: parseInt(form.bathrooms, 10) || 0,
        address: form.address.trim(),
        city: form.city.trim(),
        description: form.description.trim(),
      };

      if (isEdit) {
        await properties.updateListing(slug, payload);
        navigation.goBack();
      } else {
        const created = await properties.createListing(payload);
        navigation.replace('PropertyImages', { slug: created.slug, title: created.title });
      }
    } catch (e) {
      setError(errorText(e));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Screen edges={['top', 'bottom']} title={isEdit ? 'Edit property' : 'Add property'}>
        <ActivityIndicator color={colors.teal} style={{ marginTop: space.xl }} />
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'bottom']} title={isEdit ? 'Edit property' : 'Add property'} subtitle="Enter your property details.">
      <TextField label="Property title" icon={Home} value={form.title} onChangeText={set('title')} placeholder="e.g. Modern 3BHK Apartment" />

      <Text style={styles.label}>Category</Text>
      <View style={styles.chips}>
        {categories.map((cat) => {
          const active = form.category === cat.id;
          return (
            <Pressable key={cat.id} onPress={() => set('category')(cat.id)} style={[styles.chip, active && styles.chipActive]}>
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{cat.name}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.label}>Listing type</Text>
      <View style={styles.chips}>
        {LISTING_TYPES.map(([value, label]) => {
          const active = form.listing_type === value;
          return (
            <Pressable key={value} onPress={() => set('listing_type')(value)} style={[styles.chip, active && styles.chipActive]}>
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.label}>Availability</Text>
      <View style={styles.chips}>
        {AVAILABILITY.map((status) => {
          const active = form.availability_status === status;
          return (
            <Pressable key={status} onPress={() => set('availability_status')(status)} style={[styles.chip, active && styles.chipActive]}>
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{status}</Text>
            </Pressable>
          );
        })}
      </View>

      <TextField label="Price (NPR)" icon={DollarSign} value={form.price} onChangeText={(v) => set('price')(v.replace(/[^0-9.]/g, ''))} keyboardType="decimal-pad" />
      <TextField label="City" icon={MapPin} value={form.city} onChangeText={set('city')} placeholder="e.g. Kathmandu" />
      <TextField label="Street / Area address" icon={MapPin} value={form.address} onChangeText={set('address')} placeholder="e.g. Lazimpat" />
      <TextField label="Area (sq.ft)" icon={Maximize2} value={form.area_sqft} onChangeText={(v) => set('area_sqft')(v.replace(/\D/g, ''))} keyboardType="number-pad" />
      <TextField label="Bedrooms" icon={BedDouble} value={form.bedrooms} onChangeText={(v) => set('bedrooms')(v.replace(/\D/g, ''))} keyboardType="number-pad" />
      <TextField label="Bathrooms" icon={Bath} value={form.bathrooms} onChangeText={(v) => set('bathrooms')(v.replace(/\D/g, ''))} keyboardType="number-pad" />
      <TextField label="Description" value={form.description} onChangeText={set('description')} multiline numberOfLines={4} style={styles.textarea} />

      <Message text={error} />
      <Button title={isEdit ? 'Save listing changes' : 'Create listing & add photos'} onPress={submit} loading={saving} />
      <Button title="Cancel" variant="outline" onPress={() => navigation.goBack()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { color: colors.navy, fontWeight: '600', marginBottom: space.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: space.md },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  chipActive: { borderColor: colors.teal, backgroundColor: '#EAF7F4' },
  chipText: { fontSize: 13, fontWeight: '600', color: colors.muted },
  chipTextActive: { color: colors.teal },
  textarea: { flex: 1, minHeight: 96, textAlignVertical: 'top', paddingVertical: 12, color: colors.navy, fontSize: 16 },
});
