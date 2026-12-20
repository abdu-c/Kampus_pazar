import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { LangProvider, useLang } from '../../lib/lang';

function RootStack() {
  const { t } = useLang();

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: '#ffffff' },
          headerTintColor: '#111827',
          headerTitleStyle: { fontWeight: '700' },
          contentStyle: { backgroundColor: '#f3f4f6' },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ title: t.loginTitle }} />
        <Stack.Screen name="ekle" options={{ title: t.addTitle }} />
        <Stack.Screen name="profil" options={{ title: t.profileTitle }} />
        <Stack.Screen name="ilan/[id]" options={{ title: t.detailTitle }} />
        <Stack.Screen name="mesajlar" options={{ title: t.messagesTitle }} />
        <Stack.Screen name="sohbet" options={{ title: t.chatTitle }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <LangProvider>
      <RootStack />
    </LangProvider>
  );
}
