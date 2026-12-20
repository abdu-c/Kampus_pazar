import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Image,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { trLabel, useLang } from '../../../lib/lang';
import { supabase } from '../../../lib/supabase';
import type { Ilan } from '../index';

export default function IlanDetayScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { lang, t } = useLang();
  const [ilan, setIlan] = useState<Ilan | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const { data: userData } = await supabase.auth.getUser();
      setCurrentUserId(userData.user?.id ?? null);

      const { data } = await supabase
        .from('ilanlar')
        .select('*')
        .eq('id', id)
        .single();

      if (data) setIlan(data as Ilan);
      setLoading(false);
    };
    load();
  }, [id]);

  const handleDelete = () => {
    Alert.alert(
      t.deleteListing,
      lang === 'tr' ? 'Bu ilanı silmek istediğine emin misin?' : 'Are you sure you want to delete this listing?',
      [
        { text: lang === 'tr' ? 'Vazgeç' : 'Cancel', style: 'cancel' },
        {
          text: lang === 'tr' ? 'Sil' : 'Delete',
          style: 'destructive',
          onPress: async () => {
            const { error } = await supabase.from('ilanlar').delete().eq('id', id);
            if (error) {
              Alert.alert(lang === 'tr' ? 'Hata' : 'Error', error.message);
            } else {
              router.replace('/');
            }
          },
        },
      ]
    );
  };

  const handleMessage = () => {
    if (!currentUserId) {
      Alert.alert(
        lang === 'tr' ? 'Giriş Gerekli' : 'Sign In Required',
        lang === 'tr' ? 'Mesaj göndermek için önce giriş yapmalısın.' : 'Please sign in to send a message.'
      );
      router.push('/login');
      return;
    }

    if (!ilan) return;

    router.push({
      pathname: '/sohbet',
      params: {
        ilanId: ilan.id,
        aliciId: ilan.user_id,
        baslik: ilan.baslik,
      },
    });
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  if (!ilan) {
    return (
      <View style={styles.center}>
        <Text>{lang === 'tr' ? 'İlan bulunamadı.' : 'Listing not found.'}</Text>
      </View>
    );
  }

  const isOwner = currentUserId === ilan.user_id;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {ilan.gorsel_url ? (
        <Image source={{ uri: ilan.gorsel_url }} style={styles.image} />
      ) : (
        <View style={styles.placeholder}>
          <Text style={{ color: '#6b7280' }}>{lang === 'tr' ? 'Görsel yok' : 'No image'}</Text>
        </View>
      )}

      <View style={styles.card}>
        <Text style={styles.price}>{ilan.fiyat} ₺</Text>
        <Text style={styles.title}>{ilan.baslik}</Text>

        <View style={styles.metaRow}>
          <Text style={styles.badge}>{trLabel(ilan.kategori, lang)}</Text>
          <Text style={styles.status}>{trLabel(ilan.durum, lang)}</Text>
        </View>

        {ilan.konum ? (
          <View style={styles.locationBox}>
            <Ionicons name="location" size={18} color="#2563eb" />
            <Text style={styles.locationText}>
              {t.deliveryPoint}: {trLabel(ilan.konum, lang)}
            </Text>
          </View>
        ) : null}

        <Text style={styles.descTitle}>{t.description}</Text>
        <Text style={styles.desc}>{ilan.aciklama || t.noDescription}</Text>
      </View>

      {isOwner ? (
        <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete}>
          <Text style={styles.deleteText}>{t.deleteListing}</Text>
        </TouchableOpacity>
      ) : (
        <TouchableOpacity style={styles.messageBtn} onPress={handleMessage}>
          <Text style={styles.messageText}>{t.messageSeller}</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingBottom: 40 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  image: { width: '100%', height: 280, resizeMode: 'cover' },
  placeholder: {
    width: '100%',
    height: 220,
    backgroundColor: '#e5e7eb',
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: { backgroundColor: '#ffffff', padding: 16, marginTop: 12 },
  price: { fontSize: 26, fontWeight: '800', color: '#2563eb' },
  title: { fontSize: 20, fontWeight: '700', color: '#111827', marginTop: 6 },
  metaRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  badge: {
    backgroundColor: '#f3f4f6',
    color: '#374151',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    fontSize: 12,
    fontWeight: '600',
  },
  status: {
    backgroundColor: '#dbeafe',
    color: '#1d4ed8',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    fontSize: 12,
    fontWeight: '600',
  },
  locationBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#eff6ff',
    padding: 10,
    borderRadius: 8,
    marginTop: 14,
  },
  locationText: { fontSize: 14, fontWeight: '600', color: '#1e40af' },
  descTitle: { fontSize: 15, fontWeight: '700', color: '#111827', marginTop: 18 },
  desc: { fontSize: 14, color: '#4b5563', marginTop: 6, lineHeight: 20 },
  messageBtn: {
    margin: 16,
    backgroundColor: '#2563eb',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  messageText: { color: '#ffffff', fontWeight: '700', fontSize: 15 },
  deleteBtn: {
    margin: 16,
    backgroundColor: '#ef4444',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  deleteText: { color: '#ffffff', fontWeight: '700', fontSize: 15 },
});
