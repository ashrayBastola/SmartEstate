import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Camera, Edit3, MapPin, PlusCircle, Trash2 } from 'lucide-react-native';
import Button from '../../components/Button';
import Message from '../../components/Message';
import Screen from '../../components/Screen';
import { colors, space } from '../../constants/theme';
import { errorText } from '../../services/auth';
import * as properties from '../../services/properties';

const AVAILABILITY_OPTIONS = ['AVAILABLE', 'RESERVED', 'SOLD', 'RENTED', 'UNAVAILABLE'];

const badgeTone = (status) => {
  if (status === 'AVAILABLE') return { bg: '#EAF7F4', fg: colors.teal };
  if (status === 'RESERVED') return { bg: '#FEF5E7', fg: '#B9770E' };
  return { bg: '#F2F4F7', fg: colors.muted };
};

export default function MyListingsScreen({ navigation }) {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busySlug, setBusySlug] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setListings(await properties.fetchMyListings());
    } catch (e) {
      setError(errorText(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const changeAvailability = async (slug, status) => {
    setBusySlug(slug);
    try {
      const updated = await properties.updateAvailability(slug, status);
      setListings((prev) => prev.map((item) => (item.slug === slug ? updated : item)));
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusySlug('');
    }
  };

  const confirmDelete = (item) => {
    Alert.alert('Delete listing', `Remove "${item.title}" permanently?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setBusySlug(item.slug);
          try {
            await properties.deleteListing(item.slug);
            setListings((prev) => prev.filter((p) => p.slug !== item.slug));
          } catch (e) {
            setError(errorText(e));
          } finally {
            setBusySlug('');
          }
        },
      },
    ]);
  };

  return (
    <Screen edges={['top', 'bottom']} title="My listings" subtitle="Manage your properties, photos, and availability.">
      <Button title="Add new property" onPress={() => navigation.navigate('PropertyForm')} />
      <Message text={error} />

      {loading ? (
        <ActivityIndicator color={colors.teal} style={{ marginTop: space.xl }} />
      ) : listings.length === 0 ? (
        <View style={styles.empty}>
          <PlusCircle size={32} color={colors.teal} />
          <Text style={styles.emptyTitle}>No properties yet</Text>
          <Text style={styles.emptyText}>Tap "Add new property" above to create your first listing.</Text>
        </View>
      ) : (
        listings.map((item) => {
          const tone = badgeTone(item.availability_status);
          return (
            <View key={item.id} style={styles.card}>
              {item.primary_image_url ? (
                <Image source={{ uri: item.primary_image_url }} style={styles.thumb} />
              ) : (
                <View style={styles.thumbPlaceholder}>
                  <Camera size={24} color={colors.muted} />
                  <Text style={styles.placeholderText}>No photo uploaded</Text>
                </View>
              )}

              <View style={styles.rowBetween}>
                <Text style={styles.category}>{item.category_name} · {item.listing_type}</Text>
                <View style={[styles.badge, { backgroundColor: tone.bg }]}>
                  <Text style={[styles.badgeText, { color: tone.fg }]}>{item.availability_status}</Text>
                </View>
              </View>

              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.price}>NPR {Number(item.price).toLocaleString()}</Text>
              <View style={styles.locationRow}>
                <MapPin size={14} color={colors.muted} />
                <Text style={styles.location}>{item.address}, {item.city}</Text>
              </View>

              <Text style={styles.sectionLabel}>Availability</Text>
              <View style={styles.chips}>
                {AVAILABILITY_OPTIONS.map((status) => {
                  const active = item.availability_status === status;
                  return (
                    <Pressable
                      key={status}
                      disabled={busySlug === item.slug}
                      onPress={() => changeAvailability(item.slug, status)}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>{status}</Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.actions}>
                <Pressable style={styles.actionBtn} onPress={() => navigation.navigate('PropertyForm', { slug: item.slug })}>
                  <Edit3 size={16} color={colors.navy} />
                  <Text style={styles.actionText}>Edit</Text>
                </Pressable>
                <Pressable style={styles.actionBtn} onPress={() => navigation.navigate('PropertyImages', { slug: item.slug, title: item.title })}>
                  <Camera size={16} color={colors.teal} />
                  <Text style={[styles.actionText, { color: colors.teal }]}>Photos ({item.images?.length || 0})</Text>
                </Pressable>
                <Pressable style={styles.actionBtn} onPress={() => confirmDelete(item)}>
                  <Trash2 size={16} color={colors.error} />
                  <Text style={[styles.actionText, { color: colors.error }]}>Delete</Text>
                </Pressable>
              </View>
            </View>
          );
        })
      )}

      <Button title="Back to dashboard" variant="outline" onPress={() => navigation.goBack()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: { backgroundColor: colors.card, borderRadius: 14, borderWidth: 1, borderColor: colors.border, padding: space.lg, alignItems: 'center', marginTop: space.md, gap: space.xs },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: colors.navy },
  emptyText: { color: colors.muted, textAlign: 'center' },
  card: { backgroundColor: colors.card, borderRadius: 14, borderWidth: 1, borderColor: colors.border, padding: space.md, marginTop: space.md },
  thumb: { width: '100%', height: 170, borderRadius: 10, marginBottom: space.sm, backgroundColor: colors.bg },
  thumbPlaceholder: { width: '100%', height: 110, borderRadius: 10, marginBottom: space.sm, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', gap: 4 },
  placeholderText: { fontSize: 12, color: colors.muted },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  category: { fontSize: 12, fontWeight: '700', color: colors.teal },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  title: { fontSize: 18, fontWeight: '700', color: colors.navy, marginTop: 4 },
  price: { fontSize: 16, fontWeight: '700', color: colors.teal, marginTop: 2 },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  location: { color: colors.muted, fontSize: 13 },
  sectionLabel: { fontSize: 12, fontWeight: '600', color: colors.navy, marginTop: space.md, marginBottom: space.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.bg },
  chipActive: { borderColor: colors.teal, backgroundColor: '#EAF7F4' },
  chipText: { fontSize: 11, fontWeight: '600', color: colors.muted },
  chipTextActive: { color: colors.teal },
  actions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: space.md, paddingTop: space.sm, borderTopWidth: 1, borderTopColor: colors.border },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6, paddingHorizontal: 4 },
  actionText: { fontSize: 14, fontWeight: '600', color: colors.navy },
});
