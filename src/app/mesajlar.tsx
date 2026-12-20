import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { supabase } from '../../lib/supabase';

type SohbetOzeti = {
  key: string;
  ilan_id: string;
  karsi_taraf_id: string;
  son_mesaj: string;
  tarih: string;
  baslik: string;
};

export default function MesajlarScreen() {
  const router = useRouter();
  const [sohbetler, setSohbetler] = useState<SohbetOzeti[]>([]);
  const [loading, setLoading] = useState(true);

  const sohbetleriGetir = useCallback(async () => {
    setLoading(true);
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) {
        setSohbetler([]);
        setLoading(false);
        return;
      }

      const uid = userData.user.id;

      // Kullanıcının gönderdiği veya aldığı tüm mesajları getir
      const { data: mesajData, error } = await supabase
        .from('mesajlar')
        .select('ilan_id, gonderen_id, alici_id, icerik, created_at, ilanlar(baslik)')
        .or(`gonderen_id.eq.${uid},alici_id.eq.${uid}`)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const map = new Map<string, SohbetOzeti>();

      (mesajData || []).forEach((m: any) => {
        const karsiTarafId = m.gonderen_id === uid ? m.alici_id : m.gonderen_id;
        const key = `${m.ilan_id}_${karsiTarafId}`;

        // Zaten en yeni mesaj en üstte olduğu için sadece ilkini al
        if (!map.has(key)) {
          map.set(key, {
            key,
            ilan_id: m.ilan_id,
            karsi_taraf_id: karsiTarafId,
            son_mesaj: m.icerik,
            tarih: m.created_at,
            baslik: m.ilanlar?.baslik || 'İlan',
          });
        }
      });

      setSohbetler(Array.from(map.values()));
    } catch (e) {
      console.log('Mesajlar yüklenemedi:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  // Ekrana her gelindiğinde listeyi yenile
  useFocusEffect(
    useCallback(() => {
      sohbetleriGetir();
    }, [sohbetleriGetir])
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={sohbetler}
        keyExtractor={(item) => item.key}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>Henüz hiç mesajınız yok.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            onPress={() =>
              router.push({
                pathname: '/sohbet',
                params: {
                  ilanId: item.ilan_id,
                  aliciId: item.karsi_taraf_id,
                  baslik: item.baslik,
                },
              })
            }
          >
            <View style={styles.cardHeader}>
              <Text style={styles.title} numberOfLines={1}>
                {item.baslik}
              </Text>
              <Text style={styles.date}>
                {new Date(item.tarih).toLocaleDateString('tr-TR')}
              </Text>
            </View>
            <Text style={styles.lastMsg} numberOfLines={1}>
              {item.son_mesaj}
            </Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  list: { padding: 14, gap: 10, flexGrow: 1 },
  emptyBox: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 60 },
  emptyText: { color: '#6b7280', fontSize: 15 },
  card: {
    backgroundColor: '#ffffff',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  title: { fontSize: 15, fontWeight: '700', color: '#111827', flex: 1, marginRight: 8 },
  date: { fontSize: 12, color: '#9ca3af' },
  lastMsg: { fontSize: 14, color: '#4b5563' },
});
