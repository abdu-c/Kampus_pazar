import AsyncStorage from '@react-native-async-storage/async-storage';
import {
    createContext,
    useContext,
    useEffect,
    useState,
    type ReactNode,
} from 'react';

export type Lang = 'tr' | 'en';

const STORAGE_KEY = 'kampuspazar_lang';

export const translations = {
  tr: {
    // Ekran başlıkları
    loginTitle: 'Giriş / Kayıt',
    addTitle: 'Yeni İlan Ekle',
    profileTitle: 'Profilim',
    detailTitle: 'İlan Detayı',
    messagesTitle: 'Mesajlarım',
    chatTitle: 'Sohbet',

    // Ana sayfa
    subtitle: 'İkinci El Kampüs Vitrini',
    emptyTitle: 'Henüz ilan eklenmemiş.',
    emptySub: 'İlk ilanı sen ekleyebilirsin!',

    // Giriş / Kayıt
    signInHeader: 'KampüsPazar’a Giriş Yap',
    registerHeader: 'Hesap Oluştur',
    emailPlaceholder: 'E-posta adresi',
    passwordPlaceholder: 'Şifre (en az 6 karakter)',
    forgotPassword: 'Şifremi Unuttum',
    signInBtn: 'Giriş Yap',
    registerBtn: 'Kayıt Ol',
    toRegister: 'Hesabın yok mu? Kayıt ol',
    toLogin: 'Zaten hesabın var mı? Giriş yap',

    // Profil
    language: 'Dil / Language',
    email: 'E-posta',
    fullName: 'Ad Soyad',
    fullNamePlaceholder: 'Adınız ve Soyadınız',
    faculty: 'Fakülte',
    saveProfile: 'Bilgileri Kaydet',
    myListings: 'Yayındaki İlanlarım',
    noListings: 'Henüz yayınlanmış bir ilanın yok.',
    logout: 'Çıkış Yap',

    // İlan Detay & Ekleme
    deliveryPoint: 'Teslim Noktası',
    description: 'Açıklama',
    noDescription: 'Açıklama belirtilmemiş.',
    messageSeller: 'Satıcıya Mesaj Gönder',
    deleteListing: 'İlanı Sil',
    publishListing: 'İlanı Yayınla',
    category: 'Kategori',
  },
  en: {
    // Screen titles
    loginTitle: 'Sign In / Sign Up',
    addTitle: 'New Listing',
    profileTitle: 'My Profile',
    detailTitle: 'Listing Details',
    messagesTitle: 'Messages',
    chatTitle: 'Chat',

    // Home
    subtitle: 'Campus Second-Hand Market',
    emptyTitle: 'No listings yet.',
    emptySub: 'Be the first to post an item!',

    // Login / Register
    signInHeader: 'Sign in to KampüsPazar',
    registerHeader: 'Create Account',
    emailPlaceholder: 'Email address',
    passwordPlaceholder: 'Password (min 6 characters)',
    forgotPassword: 'Forgot Password?',
    signInBtn: 'Sign In',
    registerBtn: 'Sign Up',
    toRegister: "Don't have an account? Sign up",
    toLogin: 'Already have an account? Sign in',

    // Profile
    language: 'Language / Dil',
    email: 'Email',
    fullName: 'Full Name',
    fullNamePlaceholder: 'Your full name',
    faculty: 'Faculty',
    saveProfile: 'Save Profile',
    myListings: 'My Active Listings',
    noListings: "You don't have any active listings yet.",
    logout: 'Log Out',

    // Listing Details & Add
    deliveryPoint: 'Meetup Point',
    description: 'Description',
    noDescription: 'No description provided.',
    messageSeller: 'Message Seller',
    deleteListing: 'Delete Listing',
    publishListing: 'Publish Listing',
    category: 'Category',
  },
} as const;

type LangContextValue = {
  lang: Lang;
  setLang: (next: Lang) => void;
  t: (typeof translations)['tr'] | (typeof translations)['en'];
};

const LangContext = createContext<LangContextValue | null>(null);

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>('tr');

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((saved) => {
      if (saved === 'tr' || saved === 'en') {
        setLangState(saved);
      }
    });
  }, []);

  const setLang = (next: Lang) => {
    setLangState(next);
    AsyncStorage.setItem(STORAGE_KEY, next);
  };

  return (
    <LangContext.Provider value={{ lang, setLang, t: translations[lang] }}>
      {children}
    </LangContext.Provider>
  );
}

export function useLang() {
  const ctx = useContext(LangContext);
  if (!ctx) {
    throw new Error('useLang must be used inside LangProvider');
  }
  return ctx;
}

const labelMapEn: Record<string, string> = {
  // Kategoriler
  Kitap: 'Books',
  Elektronik: 'Electronics',
  'Ev/Yurt': 'Home/Dorm',
  Giyim: 'Clothing',
  Diğer: 'Other',

  // Durum
  Satılık: 'For Sale',
  Satıldı: 'Sold',

  // Fakülteler ve Kampüs Noktaları
  'Mühendislik Fakültesi': 'Faculty of Engineering',
  'Eğitim Fakültesi': 'Faculty of Education',
  'Tıp Fakültesi': 'Faculty of Medicine',
  'Fen-Edebiyat Fakültesi': 'Faculty of Arts & Sciences',
  'İktisadi ve İdari Bilimler': 'Economics & Admin. Sciences',
  'İlahiyat Fakültesi': 'Faculty of Theology',
  'Hukuk Fakültesi': 'Faculty of Law',
  'Merkez Kütüphane': 'Central Library',
  'Yurtlar Bölgesi': 'Dormitories Area',
};

export function trLabel(value: string | null | undefined, lang: Lang): string {
  if (!value) return '';
  if (lang === 'tr') return value;
  return labelMapEn[value] ?? value;
}
