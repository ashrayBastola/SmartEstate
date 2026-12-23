import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Camera, ImagePlus, Star, Trash2 } from 'lucide-react-native';
import Button from '../../components/Button';
import Message from '../../components/Message';
import Screen from '../../components/Screen';
import TextField from '../../components/TextField';
import { colors, space } from '../../constants/theme';
import { errorText } from '../../services/auth';
import * as properties from '../../services/properties';

export default function PropertyImagesScreen({ route, navigation }) {
  const { slug, title } = route.params;
  const [images, setImages] = useState([]);
  const [caption, setCaption] = useState('');
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState({ text: '', success: false });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const prop = await properties.fetchListing(slug);
      setImages(prop.images || []);
    } catch (e) {
      setMsg({ text: errorText(e) });
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAsset = async (asset) => {
    setUploading(true);
    setMsg({ text: '' });
    try {
      const uploaded = await properties.uploadListingImage(slug, {
        uri: asset.uri,
        name: asset.fileName || `property-${Date.now()}.jpg`,
        type: asset.mimeType || 'image/jpeg',
        caption: caption.trim(),
        is_primary: images.length === 0,
      });
      setImages((prev) => [...prev, uploaded]);
      setCaption('');
      setMsg({ text: 'Image uploaded to Cloudinary.', success: true });
    } catch (e) {
      setMsg({ text: errorText(e) });
    } finally {
      setUploading(false);
    }
  };

  const pickFromGallery = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return setMsg({ text: 'Photo library permission is required to pick property images.' });
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
      allowsEditing: true,
    });
    if (!result.canceled && result.assets?.[0]) {
      await handleAsset(result.assets[0]);
    }
  };

  const takePhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return setMsg({ text: 'Camera permission is required to capture property photos.' });
    const result = await ImagePicker.launchCameraAsync({
      quality: 0.8,
      allowsEditing: true,
    });
    if (!result.canceled && result.assets?.[0]) {
      await handleAsset(result.assets[0]);
    }
  };

  const removeImage = (imageId) => {
    Alert.alert('Remove image', 'Delete this photo from the listing?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await properties.deleteListingImage(slug, imageId);
            setImages((prev) => prev.filter((img) => img.id !== imageId));
          } catch (e) {
            setMsg({ text: errorText(e) });
          }
        },
      },
    ]);
  };

  return (
    <Screen edges={['top', 'bottom']} title="Property photos" subtitle={title || 'Upload property images via Cloudinary.'}>
      <TextField label="Photo caption (optional)" value={caption} onChangeText={setCaption} placeholder="e.g. Living room view" />

      <View style={styles.uploadRow}>
        <Pressable style={styles.uploadCard} onPress={pickFromGallery} disabled={uploading}>
          <ImagePlus size={24} color={colors.teal} />
          <Text style={styles.uploadLabel}>Choose from gallery</Text>
        </Pressable>
        <Pressable style={styles.uploadCard} onPress={takePhoto} disabled={uploading}>
          <Camera size={24} color={colors.navy} />
          <Text style={styles.uploadLabel}>Take photo</Text>
        </Pressable>
      </View>

      {uploading && <ActivityIndicator color={colors.teal} style={{ marginVertical: space.md }} />}
      <Message {...msg} />

      {loading ? (
        <ActivityIndicator color={colors.teal} style={{ marginTop: space.lg }} />
      ) : images.length === 0 ? (
        <Text style={styles.empty}>No photos uploaded yet.</Text>
      ) : (
        images.map((img) => (
          <View key={img.id} style={styles.imageCard}>
            <Image source={{ uri: img.image_url }} style={styles.preview} />
            <View style={styles.imageMeta}>
              <View style={styles.imageLeft}>
                {img.is_primary && (
                  <View style={styles.primaryTag}>
                    <Star size={12} color={colors.teal} />
                    <Text style={styles.primaryText}>Primary</Text>
                  </View>
                )}
                {Boolean(img.caption) && <Text style={styles.caption}>{img.caption}</Text>}
              </View>
              <Pressable onPress={() => removeImage(img.id)} hitSlop={8}>
                <Trash2 size={18} color={colors.error} />
              </Pressable>
            </View>
          </View>
        ))
      )}

      <Button title="Done" onPress={() => navigation.navigate('MyListings')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  uploadRow: { flexDirection: 'row', gap: space.sm, marginBottom: space.md },
  uploadCard: { flex: 1, backgroundColor: colors.card, borderRadius: 14, borderWidth: 1.5, borderColor: colors.border, padding: space.md, alignItems: 'center', gap: space.xs },
  uploadLabel: { fontSize: 13, fontWeight: '600', color: colors.navy, textAlign: 'center' },
  empty: { color: colors.muted, textAlign: 'center', marginVertical: space.lg },
  imageCard: { backgroundColor: colors.card, borderRadius: 14, borderWidth: 1, borderColor: colors.border, padding: space.sm, marginBottom: space.md },
  preview: { width: '100%', height: 190, borderRadius: 10, backgroundColor: colors.bg },
  imageMeta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: space.sm, paddingHorizontal: 4 },
  imageLeft: { flexDirection: 'row', alignItems: 'center', gap: space.xs, flex: 1 },
  primaryTag: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#EAF7F4', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  primaryText: { fontSize: 11, fontWeight: '700', color: colors.teal },
  caption: { color: colors.muted, fontSize: 13, flex: 1 },
});
