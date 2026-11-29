import { AdminSettings, SiteContent, Slide, SliderConfig } from '../types';

export const DEFAULT_SITE_CONTENT: SiteContent = {
  doctorTitle: 'Uzm. Dr. Eyyüb Yılmaz',
  doctorSubtitle: 'Menopozda tazelenme',
  instagramUrl: 'https://www.instagram.com/doktorfitt',
  eyebrow: 'Kendinize iyi gelecek bir adım',
  headlineMain: '“Eskisi gibi\nhissetmiyorum…”',
  headlineHighlight: 'Yalnız değilsiniz.',
  symptoms: ['Sıcak basmaları', 'Uykusuz geceler', 'Yorgunluk'],
  description: 'Bedeniniz değişirken aklınızdaki sorular çoğalabilir. Menopozu birlikte konuşalım, merak ettiklerinizi uzmanlara sorun.',
  seminarBadge: 'ÜCRETSİZ TANITIM SEMİNERİ',
  seminarTitle: 'Kadın sağlığı & menopoz',
  deadlineIso: '2026-11-05T20:00:00+03:00',
  displayDate: '5 Kasım 2026 Perşembe · 20:00',
  seminarDetails: 'Grup toplantısı, soru-cevap ve sonrasında\nbire bir sorularınız için takip süreci.',
  whatsappUrl: 'https://chat.whatsapp.com/FbpkgjvWmzJ9MF0LxVcngJ',
  whatsappCtaText: 'WhatsApp grubuna katıl',
  microNote: 'Ücretsiz katılım · Güncel toplantı duyuruları grupta',
  defaultPosterNote: 'Güncel toplantı: 5 Kasım 2026 Perşembe · 20:00.\nKatılım bağlantısı WhatsApp grubunda paylaşılır.',
  footerLeft: 'Sorularınızı paylaşın',
  footerCenter: 'Bilgi edinin',
  footerRight: 'Birlikte ilerleyin',
  metaPixelId: '1236746617290053',
};

export const DEFAULT_SLIDES: Slide[] = [
  {
    id: 'slide-1',
    imageUrl: '/assets/aistudio/cover-2a62c2812e1e31d3717d_4a5c8888.png',
    altText: 'Ücretsiz Tanıtım Semineri - Kadın Sağlığı ve Menopoz',
    title: 'Kadın Sağlığı & Menopoz Semineri',
    note: 'Güncel toplantı: 5 Kasım 2026 Perşembe · 20:00.\nKatılım bağlantısı WhatsApp grubunda paylaşılır.',
  },
  {
    id: 'slide-2',
    imageUrl: '/assets/aistudio/indir_37a621cf.png',
    altText: 'Uzm. Dr. Eyyüb Yılmaz - İç Hastalıkları Uzmanı',
    title: 'Uzm. Dr. Eyyüb Yılmaz',
    note: 'İç Hastalıkları Uzmanı ile menopoz dönemi ve bütünsel sağlık yaklaşımı.',
  },
  {
    id: 'slide-3',
    imageUrl: '/assets/aistudio/indir__1__6f75b5c1.png',
    altText: 'Ayşe Tolga - Oyuncu & Bütünsel Sağlık Uzmanı',
    title: 'Ayşe Tolga',
    note: 'Oyuncu ve Bütünsel Sağlık Uzmanı / Klinik Aromaterapist.',
  },
  {
    id: 'slide-4',
    imageUrl: '/assets/aistudio/indir__2__d8b504a7.png',
    altText: 'Dr. Abdullah Kesgin - Emk. Başhekim',
    title: 'Dr. Abdullah Kesgin',
    note: 'Emk. Başhekim ile canlı soru-cevap ve takip süreci.',
  },
];

export const DEFAULT_SLIDER_CONFIG: SliderConfig = {
  enabled: true,
  autoplay: true,
  interval: 5,
  effect: 'fade',
  showArrows: true,
  showDots: true,
  pauseOnHover: true,
  mobilePosition: 'after-description',
};

export const DEFAULT_ADMIN_PASSWORD = 'Menopoz8080*';

const STORAGE_KEY = 'menopoz_drabdullahkesgin_settings_v1';

export function parseAndSanitizeSettings(parsed: any): AdminSettings {
  const resolvedPassword =
    !parsed || !parsed.passwordHash || parsed.passwordHash === 'admin'
      ? DEFAULT_ADMIN_PASSWORD
      : parsed.passwordHash;

  let slides = parsed?.slides && parsed.slides.length > 0 ? parsed.slides : DEFAULT_SLIDES;
  const hasNewUploads = slides.some((s: Slide) => s.imageUrl.includes('/assets/aistudio/'));
  const hasOldCover = slides.some((s: Slide) => s.imageUrl.includes('cover-7c448a4e13ef72a09fe6.jpg') || s.imageUrl.includes('unsplash.com'));
  if (!hasNewUploads && hasOldCover) {
    slides = DEFAULT_SLIDES;
  }

  return {
    passwordHash: resolvedPassword,
    sliderConfig: { ...DEFAULT_SLIDER_CONFIG, ...(parsed?.sliderConfig || {}) },
    slides,
    siteContent: { ...DEFAULT_SITE_CONTENT, ...(parsed?.siteContent || {}) },
    updatedAt: parsed?.updatedAt || new Date().toISOString(),
  };
}

export function loadSettings(): AdminSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        passwordHash: DEFAULT_ADMIN_PASSWORD,
        sliderConfig: DEFAULT_SLIDER_CONFIG,
        slides: DEFAULT_SLIDES,
        siteContent: DEFAULT_SITE_CONTENT,
        updatedAt: new Date().toISOString(),
      };
    }
    const parsed = JSON.parse(raw);
    const loadedSettings = parseAndSanitizeSettings(parsed);

    // If migrating from legacy default password, persist the new password
    if (parsed.passwordHash === 'admin') {
      saveSettings(loadedSettings);
    }

    return loadedSettings;
  } catch (e) {
    console.error('Failed to load settings from storage', e);
    return {
      passwordHash: DEFAULT_ADMIN_PASSWORD,
      sliderConfig: DEFAULT_SLIDER_CONFIG,
      slides: DEFAULT_SLIDES,
      siteContent: DEFAULT_SITE_CONTENT,
      updatedAt: new Date().toISOString(),
    };
  }
}

/**
 * Asynchronously fetches remote settings from server endpoints (Hostinger or Vite dev).
 * This ensures all visitors and incognito tabs see the latest data.
 */
export async function fetchRemoteSettings(): Promise<AdminSettings | null> {
  const endpoints = [
    `/api/data.json?t=${Date.now()}`,
    `/settings.json?t=${Date.now()}`,
    `/api/save.php?t=${Date.now()}`,
  ];

  for (const url of endpoints) {
    try {
      const response = await fetch(url, {
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });
      if (response.ok) {
        const data = await response.json();
        if (data && (data.siteContent || data.slides)) {
          const sanitized = parseAndSanitizeSettings(data);
          // Update local cache
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized));
          } catch (_) {}
          return sanitized;
        }
      }
    } catch (_) {
      // Continue to next endpoint fallback
    }
  }
  return null;
}

/**
 * Saves settings to localStorage and dispatches a background save to the server
 */
export function saveSettings(settings: AdminSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch (e) {
    console.error('Failed to save settings to storage', e);
  }

  // Also dispatch server sync asynchronously
  syncSettingsWithServer(settings).catch(() => {});
}

/**
 * Explicit server sync that notifies whether the changes were successfully saved to the server
 */
export async function syncSettingsWithServer(
  settings: AdminSettings
): Promise<{ success: boolean; message: string; syncedGlobally: boolean }> {
  const payload = {
    settings: {
      ...settings,
      updatedAt: new Date().toISOString(),
    },
  };

  const endpoints = ['/api/save.php', '/api/save'];

  for (const url of endpoints) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const result = await res.json().catch(() => ({}));
        return {
          success: true,
          syncedGlobally: true,
          message:
            result.message ||
            'Tüm cihazlar ve ziyaretçiler için sunucuya başarıyla kaydedildi.',
        };
      }
    } catch (err: any) {
      // try fallback endpoint
    }
  }

  return {
    success: true,
    syncedGlobally: false,
    message:
      'Yerel tarayıcıya kaydedildi. Sunucuda (Hostinger) tüm ziyaretçiler için geçerli olması amacıyla "settings.json İndir" butonunu kullanarak dosyanızı güncelleyebilir veya Hostinger PHP API desteğini kullanabilirsiniz.',
  };
}

export function resetSettings(): AdminSettings {
  const fresh: AdminSettings = {
    passwordHash: DEFAULT_ADMIN_PASSWORD,
    sliderConfig: DEFAULT_SLIDER_CONFIG,
    slides: DEFAULT_SLIDES,
    siteContent: DEFAULT_SITE_CONTENT,
    updatedAt: new Date().toISOString(),
  };
  saveSettings(fresh);
  return fresh;
}
