import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Image,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { supabase } from '../../lib/supabase';

const KATEGORILER = ['Kitap', 'Elektronik', 'Ev/Yurt', 'Giyim', 'Diğer'];

const KONUMLAR = [
  'Mühendislik Fakültesi',
  'Eğitim Fakültesi',
  'Tıp Fakültesi',
  'Fen-Edebiyat Fakültesi',
  'İktisadi ve İdari Bilimler',
  'İlahiyat Fakültesi',
  'Hukuk Fakültesi',
  'Merkez Kütüphane',
  'Yurtlar Bölgesi',
  'Diğer',
];

function base64ToUint8Array(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export default function EkleScreen() {
  const router = useRouter();
  const [baslik, setBaslik] = useState('');
  const [aciklama, setAciklama] = useState('');
  const [fiyat, setFiyat] = useState('');
  const [kategori, setKategori] = useState('Diğer');
  const [konum, setKonum] = useState('Mühendislik Fakültesi');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('İzin Gerekli', 'Galeriye erişmek için izin vermelisiniz.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.6,
      base64: true,
    });

    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
      setImageBase64(result.assets[0].base64 ?? null);
    }
  };

  const uploadImage = async (base64: string): Promise<string | null> => {
    try {
      const fileName = `${Date.now()}.jpg`;
      const fileBytes = base64ToUint8Array(base64);

      const { error } = await supabase.storage
        .from('ilan-gorselleri')
        .upload(fileName, fileBytes, {
          contentType: 'image/jpeg',
        });

      if (error) {
        Alert.alert('Görsel Yükleme Hatası', error.message);
        return null;
      }

      const { data } = supabase.storage
        .from('ilan-gorselleri')
        .getPublicUrl(fileName);

      return data.publicUrl;
    } catch (e: any) {
      Alert.alert('Görsel Hatası', e?.message || 'Bilinmeyen hata');
      return null;
    }
  };

  const handleSave = async () => {
    if (!baslik.trim() || !fiyat.trim()) {
      Alert.alert('Eksik Bilgi', 'Başlık ve fiyat alanları zorunludur.');
      return;
    }

    setLoading(true);
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) {
        Alert.alert('Hata', 'Önce giriş yapmalısınız.');
        router.replace('/login');
        return;
      }

      let gorsel_url: string | null = null;
      if (imageBase64) {
        gorsel_url = await uploadImage(imageBase64);
      }

      const { error } = await supabase.from('ilanlar').insert({
        user_id: userData.user.id,
        baslik: baslik.trim(),
        aciklama: aciklama.trim(),
        fiyat: Number(fiyat),
        kategori,
        konum,
        durum: 'Satılık',
        gorsel_url,
      });

      if (error) throw error;

      Alert.alert('Başarılı', 'İlanınız yayına alındı!');
      router.replace('/');
    } catch (err: any) {
      Alert.alert('Hata', err.message || 'İlan eklenemedi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <TouchableOpacity style={styles.imagePicker} onPress={pickImage}>
        {imageUri ? (
          <Image source={{ uri: imageUri }} style={styles.preview} />
        ) : (
          <Text style={styles.pickerText}>+ Fotoğraf Seç (Galeri)</Text>
        )}
      </TouchableOpacity>

      <TextInput
        style={styles.input}
        placeholder="İlan Başlığı (ör: Matematik Kitabı)"
        value={baslik}
        onChangeText={setBaslik}
      />

      <TextInput
        style={styles.input}
        placeholder="Fiyat (₺)"
        keyboardType="numeric"
        value={fiyat}
        onChangeText={setFiyat}
      />

      <Text style={styles.label}>Kategori</Text>
      <View style={styles.chipRow}>
        {KATEGORILER.map((kat) => (
          <TouchableOpacity
            key={kat}
            style={[styles.chip, kategori === kat && styles.chipActive]}
            onPress={() => setKategori(kat)}
          >
            <Text style={[styles.chipText, kategori === kat && styles.chipTextActive]}>
              {kat}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Teslim Noktası (Fakülte / Kampüs)</Text>
      <View style={styles.chipRow}>
        {KONUMLAR.map((yer) => (
          <TouchableOpacity
            key={yer}
            style={[styles.chip, konum === yer && styles.chipActive]}
            onPress={() => setKonum(yer)}
          >
            <Text style={[styles.chipText, konum === yer && styles.chipTextActive]}>
              {yer}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <TextInput
        style={[styles.input, styles.textArea]}
        placeholder="Açıklama (durumu, teslim saati vb.)"
        multiline
        numberOfLines={4}
        value={aciklama}
        onChangeText={setAciklama}
      />

      <TouchableOpacity
        style={styles.submitBtn}
        onPress={handleSave}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.submitText}>İlanı Yayınla</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 40 },
  imagePicker: {
    height: 180,
    backgroundColor: '#e5e7eb',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    overflow: 'hidden',
  },
  preview: { width: '100%', height: '100%' },
  pickerText: { color: '#374151', fontWeight: '600', fontSize: 15 },
  input: {
    backgroundColor: '#ffffff',
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#d1d5db',
    marginBottom: 12,
    fontSize: 15,
  },
  textArea: { height: 100, textAlignVertical: 'top' },
  label: { fontSize: 14, fontWeight: '700', color: '#374151', marginBottom: 8 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#e5e7eb',
  },
  chipActive: { backgroundColor: '#2563eb' },
  chipText: { fontSize: 13, color: '#374151', fontWeight: '600' },
  chipTextActive: { color: '#ffffff' },
  submitBtn: {
    backgroundColor: '#2563eb',
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 8,
  },
  submitText: { color: '#ffffff', fontWeight: '700', fontSize: 16 },
});
