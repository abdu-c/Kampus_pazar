import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { useLang } from '../../lib/lang';
import { supabase } from '../../lib/supabase';

export default function LoginScreen() {
  const router = useRouter();
  const { lang, t } = useLang();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isRegister, setIsRegister] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleAuth = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert(
        lang === 'tr' ? 'Eksik Bilgi' : 'Missing Info',
        lang === 'tr' ? 'Lütfen e-posta ve şifre girin.' : 'Please enter email and password.'
      );
      return;
    }

    setLoading(true);
    try {
      if (isRegister) {
        const { error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        Alert.alert(
          lang === 'tr' ? 'Başarılı' : 'Success',
          lang === 'tr' ? 'Kayıt oluşturuldu, giriş yapıldı!' : 'Account created and signed in!'
        );
        router.replace('/');
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        router.replace('/');
      }
    } catch (err: any) {
      Alert.alert(lang === 'tr' ? 'Hata' : 'Error', err.message || 'Bir hata oluştu.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      Alert.alert(
        lang === 'tr' ? 'E-posta Gerekli' : 'Email Required',
        lang === 'tr'
          ? 'Şifre sıfırlama bağlantısı için önce e-posta adresini yazmalısın.'
          : 'Please enter your email address first.'
      );
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail);
      if (error) throw error;
      Alert.alert(
        lang === 'tr' ? 'Bağlantı Gönderildi' : 'Link Sent',
        lang === 'tr'
          ? 'Şifre sıfırlama bağlantısı e-posta adresine gönderildi.'
          : 'Password reset link has been sent to your email.'
      );
    } catch (err: any) {
      Alert.alert(lang === 'tr' ? 'Hata' : 'Error', err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        {isRegister ? t.registerHeader : t.signInHeader}
      </Text>

      <TextInput
        style={styles.input}
        placeholder={t.emailPlaceholder}
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />

      <TextInput
        style={styles.input}
        placeholder={t.passwordPlaceholder}
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      {!isRegister && (
        <TouchableOpacity
          style={styles.forgotBtn}
          onPress={handleResetPassword}
          disabled={loading}
        >
          <Text style={styles.forgotText}>{t.forgotPassword}</Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity
        style={styles.button}
        onPress={handleAuth}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>
            {isRegister ? t.registerBtn : t.signInBtn}
          </Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.switchBtn}
        onPress={() => setIsRegister(!isRegister)}
      >
        <Text style={styles.switchText}>
          {isRegister ? t.toLogin : t.toRegister}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#f3f4f6' },
  title: { fontSize: 24, fontWeight: '800', color: '#111827', marginBottom: 24, textAlign: 'center' },
  input: {
    backgroundColor: '#ffffff',
    padding: 14,
    borderRadius: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#d1d5db',
    fontSize: 15,
  },
  forgotBtn: {
    alignSelf: 'flex-end',
    marginBottom: 8,
    paddingVertical: 2,
  },
  forgotText: { color: '#2563eb', fontWeight: '600', fontSize: 13 },
  button: {
    backgroundColor: '#2563eb',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonText: { color: '#ffffff', fontWeight: '700', fontSize: 16 },
  switchBtn: { marginTop: 18, alignItems: 'center' },
  switchText: { color: '#2563eb', fontWeight: '600', fontSize: 14 },
});
