import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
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
import { trLabel, useLang } from '../../lib/lang';
import { supabase } from '../../lib/supabase';
import type { Ilan } from './index';

const FAKULTELER = [
  'Mühendislik Fakültesi',
  'Eğitim Fakültesi',
  'Tıp Fakültesi',
  'Fen-Edebiyat Fakültesi',
  'İktisadi ve İdari Bilimler',
  'İlahiyat Fakültesi',
  'Hukuk Fakültesi',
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

export default function ProfilScreen() {
  const router = useRouter();
  const { lang, setLang, t } = useLang();
  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState<string>('');
  const [adSoyad, setAdSoyad] = useState<string>('');
  const [fakulte, setFakulte] = useState<string>('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [ilanlarim, setIlanlarim] = useState<Ilan[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const { data: userData } = await supabase.auth.getUser();
      const user = userData.user;
      if (!user) {
        router.replace('/login');
        return;
      }

      setUserId(user.id);
      setEmail(user.email ?? '');

      const { data: profilData } = await supabase
        .from('profiller')
        .select('ad_soyad, fakulte, avatar_url')
        .eq('id', user.id)
        .maybeSingle();

      if (profilData) {
        setAdSoyad(profilData.ad_soyad ?? '');
        setFakulte(profilData.fakulte ?? '');
        setAvatarUrl(profilData.avatar_url ?? null);
      }

      const { data: ilanData } = await supabase
        .from('ilanlar')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (ilanData) {
        setIlanlarim(ilanData as Ilan[]);
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const handlePickAvatar = async () => {
    if (!userId) return;

    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        lang === 'tr' ? 'İzin Gerekli' : 'Permission Required',
        lang === 'tr'
          ? 'Galeriye erişmek için izin vermelisiniz.'
          : 'You need to grant gallery permission.'
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.6,
      base64: true,
    });

    if (result.canceled || !result.assets[0]?.base64) return;

    setUploadingAvatar(true);
    try {
      const filePath = `avatars/${userId}-${Date.now()}.jpg`;
      const fileBytes = base64ToUint8Array(result.assets[0].base64);

      const { error: uploadError } = await supabase.storage
        .from('ilan-gorselleri')
        .upload(filePath, fileBytes, {
          contentType: 'image/jpeg',
        });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from('ilan-gorselleri')
        .getPublicUrl(filePath);

      const publicUrl = urlData.publicUrl;

      const { error: dbError } = await supabase.from('profiller').upsert({
        id: userId,
        avatar_url: publicUrl,
        updated_at: new Date().toISOString(),
      });

      if (dbError) throw dbError;

      setAvatarUrl(publicUrl);
    } catch (err: any) {
      Alert.alert(
        lang === 'tr' ? 'Hata' : 'Error',
        err.message ||
          (lang === 'tr'
            ? 'Fotoğraf yüklenemedi.'
            : 'Could not upload photo.')
      );
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!userId) return;
    setSaving(true);
    try {
      const { error } = await supabase.from('profiller').upsert({
        id: userId,
        ad_soyad: adSoyad.trim(),
        fakulte,
        avatar_url: avatarUrl,
        updated_at: new Date().toISOString(),
      });

      if (error) throw error;
      Alert.alert(
        lang === 'tr' ? 'Başarılı' : 'Success',
        lang === 'tr' ? 'Profil bilgilerin güncellendi.' : 'Profile updated.'
      );
    } catch (err: any) {
      Alert.alert(
        lang === 'tr' ? 'Hata' : 'Error',
        err.message ||
          (lang === 'tr'
            ? 'Profil kaydedilemedi.'
            : 'Could not save profile.')
      );
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.replace('/');
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* Dil Seçimi */}
      <View style={styles.langCard}>
        <Text style={styles.langLabel}>{t.language}</Text>
        <View style={styles.langSwitch}>
          <TouchableOpacity
            style={[styles.langBtn, lang === 'tr' && styles.langBtnActive]}
            onPress={() => setLang('tr')}
          >
            <Text style={[styles.langText, lang === 'tr' && styles.langTextActive]}>
              TR
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.langBtn, lang === 'en' && styles.langBtnActive]}
            onPress={() => setLang('en')}
          >
            <Text style={[styles.langText, lang === 'en' && styles.langTextActive]}>
              EN
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Hesap ve Profil Kartı */}
      <View style={styles.card}>
        <View style={styles.avatarSection}>
          <TouchableOpacity
            style={styles.avatarWrapper}
            onPress={handlePickAvatar}
            disabled={uploadingAvatar}
          >
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={styles.avatarImage} />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Ionicons name="person" size={44} color="#9ca3af" />
              </View>
            )}
            <View style={styles.cameraBadge}>
              {uploadingAvatar ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Ionicons name="camera" size={16} color="#ffffff" />
              )}
            </View>
          </TouchableOpacity>
          <Text style={styles.avatarHint}>
            {lang === 'tr'
              ? 'Fotoğrafı değiştirmek için dokun'
              : 'Tap to change photo'}
          </Text>
        </View>

        <Text style={styles.label}>{t.email}</Text>
        <Text style={styles.emailValue}>{email || '-'}</Text>

        <Text style={[styles.label, { marginTop: 14 }]}>{t.fullName}</Text>
        <TextInput
          style={styles.input}
          placeholder={t.fullNamePlaceholder}
          value={adSoyad}
          onChangeText={setAdSoyad}
        />

        <Text style={[styles.label, { marginTop: 12 }]}>{t.faculty}</Text>
        <View style={styles.chipRow}>
          {FAKULTELER.map((f) => (
            <TouchableOpacity
              key={f}
              style={[styles.chip, fakulte === f && styles.chipActive]}
              onPress={() => setFakulte(f)}
            >
              <Text style={[styles.chipText, fakulte === f && styles.chipTextActive]}>
                {trLabel(f, lang)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          style={styles.saveBtn}
          onPress={handleSaveProfile}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.saveText}>{t.saveProfile}</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Kullanıcının Kendi İlanları */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>
          {t.myListings} ({ilanlarim.length})
        </Text>
      </View>

      {ilanlarim.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>{t.noListings}</Text>
        </View>
      ) : (
        ilanlarim.map((item) => (
          <TouchableOpacity
            key={item.id}
            style={styles.ilanCard}
            onPress={() => router.push(`/ilan/${item.id}`)}
          >
            {item.gorsel_url ? (
              <Image source={{ uri: item.gorsel_url }} style={styles.ilanImage} />
            ) : (
              <View style={styles.ilanPlaceholder}>
                <Ionicons name="image-outline" size={22} color="#9ca3af" />
              </View>
            )}
            <View style={styles.ilanInfo}>
              <Text style={styles.ilanTitle} numberOfLines={1}>
                {item.baslik}
              </Text>
              <Text style={styles.ilanPrice}>{item.fiyat} ₺</Text>
              {item.konum ? (
                <Text style={styles.ilanMeta} numberOfLines={1}>
                  {trLabel(item.konum, lang)}
                </Text>
              ) : null}
            </View>
            <Ionicons name="chevron-forward" size={20} color="#9ca3af" />
          </TouchableOpacity>
        ))
      )}

      {/* Çıkış Yap */}
      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Text style={styles.logoutText}>{t.logout}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 40, backgroundColor: '#f3f4f6' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  langCard: {
    backgroundColor: '#ffffff',
    padding: 14,
    borderRadius: 12,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  langLabel: { fontSize: 14, fontWeight: '700', color: '#111827' },
  langSwitch: { flexDirection: 'row', gap: 6 },
  langBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#e5e7eb',
  },
  langBtnActive: { backgroundColor: '#2563eb' },
  langText: { fontSize: 13, fontWeight: '700', color: '#374151' },
  langTextActive: { color: '#ffffff' },
  card: { backgroundColor: '#ffffff', padding: 18, borderRadius: 12 },
  avatarSection: { alignItems: 'center', marginBottom: 16 },
  avatarWrapper: { position: 'relative' },
  avatarImage: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 2,
    borderColor: '#2563eb',
  },
  avatarPlaceholder: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#e5e7eb',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cameraBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#2563eb',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  avatarHint: { fontSize: 12, color: '#6b7280', marginTop: 8 },
  label: { fontSize: 13, color: '#6b7280', fontWeight: '600', marginBottom: 6 },
  emailValue: { fontSize: 15, color: '#111827', fontWeight: '700' },
  input: {
    backgroundColor: '#f9fafb',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: '#111827',
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 18,
    backgroundColor: '#e5e7eb',
  },
  chipActive: { backgroundColor: '#2563eb' },
  chipText: { fontSize: 12, color: '#374151', fontWeight: '600' },
  chipTextActive: { color: '#ffffff' },
  saveBtn: {
    marginTop: 16,
    backgroundColor: '#2563eb',
    padding: 13,
    borderRadius: 10,
    alignItems: 'center',
  },
  saveText: { color: '#ffffff', fontWeight: '700', fontSize: 15 },
  sectionHeader: { marginTop: 20, marginBottom: 10 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#111827' },
  emptyBox: {
    backgroundColor: '#ffffff',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
  },
  emptyText: { color: '#6b7280', fontSize: 14 },
  ilanCard: {
    backgroundColor: '#ffffff',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 12,
    marginBottom: 10,
    gap: 12,
  },
  ilanImage: { width: 56, height: 56, borderRadius: 8 },
  ilanPlaceholder: {
    width: 56,
    height: 56,
    borderRadius: 8,
    backgroundColor: '#e5e7eb',
    justifyContent: 'center',
    alignItems: 'center',
  },
  ilanInfo: { flex: 1 },
  ilanTitle: { fontSize: 14, fontWeight: '700', color: '#111827' },
  ilanPrice: { fontSize: 14, fontWeight: '800', color: '#2563eb', marginTop: 2 },
  ilanMeta: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  logoutBtn: {
    marginTop: 20,
    backgroundColor: '#ef4444',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  logoutText: { color: '#ffffff', fontWeight: '700', fontSize: 15 },
});
