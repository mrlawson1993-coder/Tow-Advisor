import * as ImagePicker from 'expo-image-picker';
import { Alert, Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { theme } from '../theme';
import type { ScenePhotoDraft } from '../types';

type Props = {
  photos: ScenePhotoDraft[];
  onChange: (photos: ScenePhotoDraft[]) => void;
  maxPhotos?: number;
};

function toDraft(asset: ImagePicker.ImagePickerAsset): ScenePhotoDraft {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    uri: asset.uri,
    mimeType: asset.mimeType,
    fileName: asset.fileName,
    width: asset.width,
    height: asset.height,
  };
}

export function ScenePhotoPicker({ photos, onChange, maxPhotos = 12 }: Props) {
  const addAssets = (assets: ImagePicker.ImagePickerAsset[]) => {
    const remaining = Math.max(0, maxPhotos - photos.length);
    if (!remaining) {
      Alert.alert('Photo limit reached', `This MVP allows up to ${maxPhotos} scene photos per recovery.`);
      return;
    }
    onChange([...photos, ...assets.slice(0, remaining).map(toDraft)]);
  };

  const takePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Camera permission needed', 'Allow camera access so TOVA can capture recovery-scene photos.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: false,
      quality: 0.9,
      exif: false,
    });

    if (!result.canceled && result.assets?.length) addAssets(result.assets);
  };

  const choosePhotos = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Photo access needed', 'Allow photo-library access to attach existing recovery-scene photos.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: Math.max(1, maxPhotos - photos.length),
      quality: 0.9,
      exif: false,
    });

    if (!result.canceled && result.assets?.length) addAssets(result.assets);
  };

  const removePhoto = (id: string) => onChange(photos.filter((photo) => photo.id !== id));

  return (
    <View style={styles.wrap}>
      <View style={styles.buttonRow}>
        <TouchableOpacity style={styles.photoButton} onPress={takePhoto}>
          <Text style={styles.photoButtonText}>Camera</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.photoButton} onPress={choosePhotos}>
          <Text style={styles.photoButtonText}>Photo Library</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.counter}>{photos.length} / {maxPhotos} scene photos</Text>

      {photos.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.previewRow}>
          {photos.map((photo, index) => (
            <View key={photo.id} style={styles.previewCard}>
              <Image source={{ uri: photo.uri }} style={styles.preview} />
              <View style={styles.previewFooter}>
                <Text style={styles.previewLabel}>Scene {index + 1}</Text>
                <TouchableOpacity onPress={() => removePhoto(photo.id)}>
                  <Text style={styles.remove}>Remove</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </ScrollView>
      ) : (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>No scene photos yet</Text>
          <Text style={styles.emptyText}>Capture vehicle position, damage, roadway, rigging, equipment, and final condition.</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  buttonRow: { flexDirection: 'row', gap: 10 },
  photoButton: {
    flex: 1,
    borderColor: theme.colors.primary,
    borderWidth: 1,
    borderRadius: theme.radius.md,
    paddingVertical: 13,
    alignItems: 'center',
  },
  photoButtonText: { color: theme.colors.primary, fontWeight: '800', fontSize: 14 },
  counter: { color: theme.colors.textMuted, fontSize: 12, fontWeight: '700' },
  previewRow: { gap: 10, paddingRight: 4 },
  previewCard: {
    width: 170,
    overflow: 'hidden',
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surfaceAlt,
  },
  preview: { width: '100%', height: 120, backgroundColor: '#08111A' },
  previewFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 9 },
  previewLabel: { color: theme.colors.text, fontSize: 12, fontWeight: '700' },
  remove: { color: theme.colors.danger, fontSize: 12, fontWeight: '700' },
  empty: {
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: theme.colors.border,
    padding: 16,
  },
  emptyTitle: { color: theme.colors.text, fontWeight: '800' },
  emptyText: { color: theme.colors.textMuted, lineHeight: 19, marginTop: 4, fontSize: 13 },
});
