import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { trLabel, useLang } from '../../lib/lang';
import { supabase } from '../../lib/supabase';

export type Ilan = {
  id: string;
  user_id: string;
  baslik: string;
  aciklama: string | null;
  fiyat: number;
  kategori: string;
  durum: string;
  konum: string | null;
  gorsel_url: string | null;
  created_at: string;
};

export default function HomeScreen() {
  const router = useRouter();
  const { lang, t } = useLang();
  const [ilanlar, setIlanlar] = useState<Ilan[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  const fetchData = async () => {
    const { data: sessionData } = await supabase.auth.getSession();
    setUserEmail(sessionData.session?.user?.email ?? null);

    const { data, error } = await supabase
      .from('ilanlar')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setIlanlar(data as Ilan[]);
    }
    setLoading(false);
    setRefreshing(false);
  };

  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  return (
    <View style={styles.container}>
      {/* Üst Başlık */}
      <View style={styles.header}>
        <View>
          <Text style={styles.logo}>KampüsPazar</Text>
          <Text style={styles.subtitle}>
            {userEmail ? userEmail : t.subtitle}
          </Text>
        </View>
        <View style={styles.headerActions}>
          {userEmail && (
            <TouchableOpacity
              style={styles.iconBtn}
              onPress={() => router.push('/mesajlar')}
            >
              <Ionicons name="chatbubbles-outline" size={25} color="#2563eb" />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => router.push(userEmail ? '/profil' : '/login')}
          >
            <Ionicons
              name={userEmail ? 'person-circle' : 'log-in-outline'}
              size={28}
              color="#2563eb"
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* İlan Listesi */}
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#2563eb" />
        </View>
      ) : (
        <FlatList
          data={ilanlar}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          ListEmptyComponent={
            <View style={styles.center}>
              <Ionicons name="bag-outline" size={48} color="#9ca3af" />
              <Text style={styles.emptyText}>{t.emptyTitle}</Text>
              <Text style={styles.emptySub}>{t.emptySub}</Text>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.card}
              onPress={() => router.push(`/ilan/${item.id}`)}
            >
              {item.gorsel_url ? (
                <Image source={{ uri: item.gorsel_url }} style={styles.image} />
              ) : (
                <View style={styles.imagePlaceholder}>
                  <Ionicons name="image-outline" size={32} color="#9ca3af" />
                </View>
              )}
              <View style={styles.cardBody}>
                <Text style={styles.price}>{item.fiyat} ₺</Text>
                <Text style={styles.title} numberOfLines={2}>
                  {item.baslik}
                </Text>
                <View style={styles.tagRow}>
                  <Text style={styles.badge}>{trLabel(item.kategori, lang)}</Text>
                </View>
                {item.konum ? (
                  <View style={styles.locationRow}>
                    <Ionicons name="location-outline" size={12} color="#6b7280" />
                    <Text style={styles.locationText} numberOfLines={1}>
                      {trLabel(item.konum, lang)}
                    </Text>
                  </View>
                ) : null}
              </View>
            </TouchableOpacity>
          )}
        />
      )}

      {/* İlan Ekleme Butonu (FAB) */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => router.push(userEmail ? '/ekle' : '/login')}
      >
        <Ionicons name="add" size={28} color="#ffffff" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6' },
  header: {
    paddingTop: 54,
    paddingBottom: 14,
    paddingHorizontal: 16,
    backgroundColor: '#ffffff',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  logo: { fontSize: 22, fontWeight: '800', color: '#111827' },
  subtitle: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBtn: { padding: 4 },
  listContent: { padding: 12, paddingBottom: 100 },
  row: { justifyContent: 'space-between' },
  card: {
    width: '48.5%',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    marginBottom: 12,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  image: { width: '100%', height: 140, resizeMode: 'cover' },
  imagePlaceholder: {
    width: '100%',
    height: 140,
    backgroundColor: '#e5e7eb',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardBody: { padding: 10 },
  price: { fontSize: 16, fontWeight: '800', color: '#2563eb' },
  title: { fontSize: 13, fontWeight: '600', color: '#1f2937', marginTop: 4 },
  tagRow: { flexDirection: 'row', marginTop: 6 },
  badge: {
    fontSize: 11,
    color: '#4b5563',
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 6,
  },
  locationText: {
    fontSize: 11,
    color: '#6b7280',
    flex: 1,
  },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 80 },
  emptyText: { fontSize: 16, fontWeight: '600', color: '#374151', marginTop: 12 },
  emptySub: { fontSize: 13, color: '#6b7280', marginTop: 4 },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 28,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#2563eb',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#2563eb',
    shadowOpacity: 0.35,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
});
