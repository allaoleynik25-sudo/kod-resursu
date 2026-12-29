(function (global) {
  'use strict';

  const App = (global.KodResursu = global.KodResursu || {});

  /**
   * Налаштування проєкту «Код ресурсу».
   * Усі ключові параметри (промокоди, контакти, майбутні ціни, фото та аудіо)
   * можна змінювати прямо тут без правок решти коду.
   */
  App.CONFIG = {
    appVersion: '1.0.0',
    defaultLang: 'uk', // 'uk' або 'ru'

    // Модель доступу до 7-денного плану та повного банку з 8 практик
    accessMode: 'promo', // 'promo' — на сьогодні відкриття по промокоду; 'open' — відкрито все
    promoCodes: ['RESURS2026', 'ALLA7', 'PRACTIKUM', 'KOD7'],

    // Підключення Supabase (Project URL та публічний ключ sb_publishable_...)
    supabase: {
      url: 'https://qcgujxpzgkfutezryoaq.supabase.co',
      anonKey: 'sb_publishable_dmXJTZCYsIUYWshVTTwrLQ_YbvFyeHh'
    },

    // Готовність до майбутнього тесту ціни (199 / 349 грн) — увімкніть showPrice: true, коли будете готові
    showPrice: false,
    defaultPriceUah: 199,
    allowedTestPrices: [199, 349],
    paymentUrl: '', // Якщо додати посилання WayForPay / Monobank, кнопка оплати вестиме туди

    // Контакти авторки
    author: {
      nameUk: 'Алла Олійник',
      nameRu: 'Алла Олейник',
      initials: 'АО',
      telegramHandle: 'oleynik_alla',
      instagramHandle: 'alla_oleynik.akashi',
      telegramUrl: 'https://t.me/oleynik_alla',
      instagramUrl: 'https://instagram.com/alla_oleynik.akashi',
      // Опціональне фото авторки: просто покладіть файл assets/author.jpg
      photoPath: './assets/author.jpg'
    },

    // Опціональні аудіозаписи практик голосом Алли (покладіть MP3 у assets/audio/ — плеєр з'явиться автоматично)
    practiceAudio: {
      '1A': './assets/audio/1A.mp3',
      '1B': './assets/audio/1B.mp3',
      '2A': './assets/audio/2A.mp3',
      '2B': './assets/audio/2B.mp3',
      '3A': './assets/audio/3A.mp3',
      '3B': './assets/audio/3B.mp3',
      '4A': './assets/audio/4A.mp3',
      '4B': './assets/audio/4B.mp3'
    }
  };
})(window);
