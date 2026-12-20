import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    KeyboardAvoidingView,
    Platform,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { supabase } from '../../lib/supabase';

type Mesaj = {
  id: number;
  ilan_id: string;
  gonderen_id: string;
  alici_id: string;
  icerik: string;
  created_at: string;
};

export default function SohbetScreen() {
  const { ilanId, aliciId, baslik } = useLocalSearchParams<{
    ilanId: string;
    aliciId: string;
    baslik?: string;
  }>();

  const [benimId, setBenimId] = useState<string | null>(null);
  const [mesajlar, setMesajlar] = useState<Mesaj[]>([]);
  const [yeniMesaj, setYeniMesaj] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const listRef = useRef<FlatList>(null);

  const mesajlariGetir = useCallback(async (userId: string) => {
    if (!ilanId) return;
    const { data, error } = await supabase
      .from('mesajlar')
      .select('*')
      .eq('ilan_id', ilanId)
      .or(`gonderen_id.eq.${userId},alici_id.eq.${userId}`)
      .order('created_at', { ascending: true });

    if (!error && data) {
      setMesajlar(data);
    }
    setLoading(false);
  }, [ilanId]);

  useEffect(() => {
    let channel: any;

    const baslat = async () => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) {
        setLoading(false);
        return;
      }
      const uid = userData.user.id;
      setBenimId(uid);
      await mesajlariGetir(uid);

      // Yeni mesajları anlık (realtime) dinle
      channel = supabase
        .channel(`mesajlar-${ilanId}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'mesajlar',
            filter: `ilan_id=eq.${ilanId}`,
          },
          () => {
            mesajlariGetir(uid);
          }
        )
        .subscribe();
    };

    baslat();

    return () => {
      if (channel) supabase.removeChannel(channel);
    };
  }, [ilanId, mesajlariGetir]);

  const gonder = async () => {
    const metin = yeniMesaj.trim();
    if (!metin || !benimId || !ilanId || !aliciId) return;

    setSending(true);
    try {
      const { error } = await supabase.from('mesajlar').insert({
        ilan_id: ilanId,
        gonderen_id: benimId,
        alici_id: aliciId,
        icerik: metin,
      });

      if (error) throw error;

      setYeniMesaj('');
      await mesajlariGetir(benimId);
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    } catch (err: any) {
      Alert.alert('Hata', err.message || 'Mesaj gönderilemedi.');
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      {baslik ? (
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            İlan: {baslik}
          </Text>
        </View>
      ) : null}

      <FlatList
        ref={listRef}
        data={mesajlar}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
        ListEmptyComponent={
          <Text style={styles.emptyText}>Henüz mesaj yok. İlk mesajı sen yaz!</Text>
        }
        renderItem={({ item }) => {
          const benMi = item.gonderen_id === benimId;
          return (
            <View
              style={[
                styles.bubble,
                benMi ? styles.myBubble : styles.otherBubble,
              ]}
            >
              <Text style={[styles.msgText, benMi && styles.myMsgText]}>
                {item.icerik}
              </Text>
            </View>
          );
        }}
      />

      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          placeholder="Mesajınızı yazın..."
          value={yeniMesaj}
          onChangeText={setYeniMesaj}
          multiline
        />
        <TouchableOpacity
          style={styles.sendBtn}
          onPress={gonder}
          disabled={sending}
        >
          {sending ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.sendText}>Gönder</Text>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  headerInfo: {
    backgroundColor: '#e5e7eb',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  headerTitle: { fontSize: 13, fontWeight: '600', color: '#374151' },
  list: { padding: 14, gap: 8, flexGrow: 1 },
  emptyText: {
    textAlign: 'center',
    color: '#6b7280',
    marginTop: 40,
    fontSize: 14,
  },
  bubble: {
    maxWidth: '78%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
  },
  myBubble: {
    alignSelf: 'flex-end',
    backgroundColor: '#2563eb',
  },
  otherBubble: {
    alignSelf: 'flex-start',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  msgText: { fontSize: 15, color: '#111827' },
  myMsgText: { color: '#ffffff' },
  inputRow: {
    flexDirection: 'row',
    padding: 10,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderColor: '#e5e7eb',
    alignItems: 'center',
    gap: 8,
  },
  input: {
    flex: 1,
    backgroundColor: '#f9fafb',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    maxHeight: 100,
    fontSize: 15,
  },
  sendBtn: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 20,
  },
  sendText: { color: '#ffffff', fontWeight: '700', fontSize: 14 },
});
