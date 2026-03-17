import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

type Language = 'uz' | 'ru' | 'en';

interface I18nContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const translations: Record<Language, Record<string, string>> = {
  uz: {
    // Navbar
    'nav.home': 'Bosh sahifa',
    'nav.login': 'Kirish',
    'nav.register': "Ro'yxatdan o'tish",
    'nav.logout': 'Chiqish',
    'nav.language': 'Til',
    
    // Auth
    'auth.login': 'Kirish',
    'auth.register': "Ro'yxatdan o'tish",
    'auth.email': 'Email',
    'auth.password': 'Parol',
    'auth.name': 'Ism',
    'auth.noAccount': "Hisobingiz yo'qmi?",
    'auth.haveAccount': 'Hisobingiz bormi?',
    
    // Dashboard
    'dashboard.title': 'My wishlists 🎁',
    'dashboard.createNew': 'Yangi Wishlist yaratish',
    'dashboard.noWishlists': "Hali wishlistlar yo'q",
    'dashboard.items': 'ta sovg\'a',
    'dashboard.public': 'Public',
    'dashboard.private': 'Private',
    'dashboard.edit': 'Tahrirlash',
    'dashboard.delete': "O'chirish",
    'dashboard.share': 'Ulashish',
    
    // Create Wishlist Modal
    'modal.createWishlist': 'Yangi Wishlist',
    'modal.wishlistTitle': 'Nomini kiriting',
    'modal.description': 'Tavsif (ixtiyoriy)',
    'modal.deadline': 'Muddati (ixtiyoriy)',
    'modal.isPublic': 'Public qilish',
    'modal.create': 'Yaratish',
    'modal.cancel': 'Bekor qilish',
    
    // Wishlist Detail
    'detail.addItem': "Sovga qo'shish",
    'detail.itemName': 'Nomi',
    'detail.itemPrice': 'Narxi',
    'detail.itemDescription': 'Tavsif',
    'detail.imageUrl': 'Rasm URL',
    'detail.productUrl': 'Mahsulot URL',
    'detail.add': "Qo'shish",
    'detail.noItems': "Hali sovg'alar qo'shilmagan",
    'detail.save': 'Saqlash',
    'detail.cancel': 'Bekor',
    
    // Public Wishlist
    'public.title': 'Wishlist',
    'public.gifts': 'ta sovg\'a',
    'public.reserve': 'Sovgani band qilish',
    'public.cancelReserve': 'Rezervni bekor qilish',
    'public.contribute': "Pul qo'shish",
    'public.reserved': 'Rezerv qilingan',
    'public.notReserved': 'Rezerv qilinmagan',
    'public.funded': "To'liq to'langan!",
    'public.paid': "to'langan",
    'public.for': 'uchun',
    'public.viewProduct': 'Mahsulotni ko\'rish',
    
    // Contribution Modal
    'contrib.title': "ga pul qo'shish",
    'contrib.required': 'Kerakli summa:',
    'contrib.collected': "Yig'ilgan:",
    'contrib.amount': 'Qancha pul qo\'shmoqchisiz?',
    'contrib.yourName': 'Ismingiz (ixtiyoriy)',
    'contrib.add': "Qo'shish",
    'contrib.cancel': 'Bekor qilish',
    
    // Avatar
    'avatar.title': 'Avatar tanlash',
    'avatar.remove': 'Avatar olib tashlash',
    
    // Messages
    'msg.wishlistCreated': 'Wishlist muvaffaqiyatli yaratildi!',
    'msg.wishlistDeleted': 'Wishlist o\'chirildi',
    'msg.itemAdded': 'Sovga muvaffaqiyatli qo\'shildi!',
    'msg.itemDeleted': 'Sovga o\'chirildi',
    'msg.reserved': 'Sovga rezerv qilindi!',
    'msg.reservationCancelled': 'Rezervatsiya bekor qilindi!',
    'msg.contributed': 'Pul muvaffaqiyatli qo\'shildi!',
    'msg.avatarUpdated': 'Avatar yangilandi!',
    'msg.error': 'Xatolik yuz berdi',
    'msg.notFound': 'Topilmadi',
    'msg.confirmDelete': "Haqiqatan ham o'chirmoqchimisiz?",
    'msg.itemRequired': 'Nomi va narxi kiritilishi shart',
  },
  ru: {
    // Navbar
    'nav.home': 'Главная',
    'nav.login': 'Вход',
    'nav.register': 'Регистрация',
    'nav.logout': 'Выход',
    'nav.language': 'Язык',
    
    // Auth
    'auth.login': 'Вход',
    'auth.register': 'Регистрация',
    'auth.email': 'Email',
    'auth.password': 'Пароль',
    'auth.name': 'Имя',
    'auth.noAccount': 'Нет аккаунта?',
    'auth.haveAccount': 'Есть аккаунт?',
    
    // Dashboard
    'dashboard.title': 'Мои Wishlist 🎁',
    'dashboard.createNew': 'Создать новый Wishlist',
    'dashboard.noWishlists': 'Пока нет wishlist',
    'dashboard.items': 'подарков',
    'dashboard.public': 'Публичный',
    'dashboard.private': 'Приватный',
    'dashboard.edit': 'Редактировать',
    'dashboard.delete': 'Удалить',
    'dashboard.share': 'Поделиться',
    
    // Create Wishlist Modal
    'modal.createWishlist': 'Новый Wishlist',
    'modal.wishlistTitle': 'Введите название',
    'modal.description': 'Описание (необязательно)',
    'modal.deadline': 'Срок (необязательно)',
    'modal.isPublic': 'Сделать публичным',
    'modal.create': 'Создать',
    'modal.cancel': 'Отмена',
    
    // Wishlist Detail
    'detail.addItem': 'Добавить подарок',
    'detail.itemName': 'Название',
    'detail.itemPrice': 'Цена',
    'detail.itemDescription': 'Описание',
    'detail.imageUrl': 'URL изображения',
    'detail.productUrl': 'URL товара',
    'detail.add': 'Добавить',
    'detail.noItems': 'Пока нет подарков',
    'detail.save': 'Сохранить',
    'detail.cancel': 'Отмена',
    
    // Public Wishlist
    'public.title': 'Wishlist',
    'public.gifts': 'подарков',
    'public.reserve': 'Забрать подарок',
    'public.cancelReserve': 'Отменить бронь',
    'public.contribute': 'Добавить деньги',
    'public.reserved': 'Забронировано',
    'public.notReserved': 'Не забронировано',
    'public.funded': 'Полностью оплачено!',
    'public.paid': 'оплачено',
    'public.for': 'для',
    'public.viewProduct': 'Посмотреть товар',
    
    // Contribution Modal
    'contrib.title': 'Добавить деньги',
    'contrib.required': 'Требуемая сумма:',
    'contrib.collected': 'Собрано:',
    'contrib.amount': 'Сколько денег хотите добавить?',
    'contrib.yourName': 'Ваше имя (необязательно)',
    'contrib.add': 'Добавить',
    'contrib.cancel': 'Отмена',
    
    // Avatar
    'avatar.title': 'Выбрать аватар',
    'avatar.remove': 'Удалить аватар',
    
    // Messages
    'msg.wishlistCreated': 'Wishlist успешно создан!',
    'msg.wishlistDeleted': 'Wishlist удалён',
    'msg.itemAdded': 'Подарок успешно добавлен!',
    'msg.itemDeleted': 'Подарок удалён',
    'msg.reserved': 'Подарок забронирован!',
    'msg.reservationCancelled': 'Бронь отменена!',
    'msg.contributed': 'Деньги успешно добавлены!',
    'msg.avatarUpdated': 'Аватар обновлён!',
    'msg.error': 'Произошла ошибка',
    'msg.notFound': 'Не найдено',
    'msg.confirmDelete': 'Вы уверены, что хотите удалить?',
    'msg.itemRequired': 'Название и цена обязательны',
  },
  en: {
    // Navbar
    'nav.home': 'Home',
    'nav.login': 'Login',
    'nav.register': 'Register',
    'nav.logout': 'Logout',
    'nav.language': 'Language',
    
    // Auth
    'auth.login': 'Login',
    'auth.register': 'Register',
    'auth.email': 'Email',
    'auth.password': 'Password',
    'auth.name': 'Name',
    'auth.noAccount': "Don't have an account?",
    'auth.haveAccount': 'Already have an account?',
    
    // Dashboard
    'dashboard.title': 'My Wishlists 🎁',
    'dashboard.createNew': 'Create New Wishlist',
    'dashboard.noWishlists': 'No wishlists yet',
    'dashboard.items': 'gifts',
    'dashboard.public': 'Public',
    'dashboard.private': 'Private',
    'dashboard.edit': 'Edit',
    'dashboard.delete': 'Delete',
    'dashboard.share': 'Share',
    
    // Create Wishlist Modal
    'modal.createWishlist': 'New Wishlist',
    'modal.wishlistTitle': 'Enter title',
    'modal.description': 'Description (optional)',
    'modal.deadline': 'Deadline (optional)',
    'modal.isPublic': 'Make public',
    'modal.create': 'Create',
    'modal.cancel': 'Cancel',
    
    // Wishlist Detail
    'detail.addItem': 'Add Gift',
    'detail.itemName': 'Name',
    'detail.itemPrice': 'Price',
    'detail.itemDescription': 'Description',
    'detail.imageUrl': 'Image URL',
    'detail.productUrl': 'Product URL',
    'detail.add': 'Add',
    'detail.noItems': 'No gifts added yet',
    'detail.save': 'Save',
    'detail.cancel': 'Cancel',
    
    // Public Wishlist
    'public.title': 'Wishlist',
    'public.gifts': 'gifts',
    'public.reserve': 'Get Gift',
    'public.cancelReserve': 'Cancel Reservation',
    'public.contribute': 'Add Money',
    'public.reserved': 'Reserved',
    'public.notReserved': 'Not Reserved',
    'public.funded': 'Fully Funded!',
    'public.paid': 'paid',
    'public.for': 'for',
    'public.viewProduct': 'View Product',
    
    // Contribution Modal
    'contrib.title': 'Add Money to',
    'contrib.required': 'Required amount:',
    'contrib.collected': 'Collected:',
    'contrib.amount': 'How much do you want to add?',
    'contrib.yourName': 'Your name (optional)',
    'contrib.add': 'Add',
    'contrib.cancel': 'Cancel',
    
    // Avatar
    'avatar.title': 'Choose Avatar',
    'avatar.remove': 'Remove Avatar',
    
    // Messages
    'msg.wishlistCreated': 'Wishlist created successfully!',
    'msg.wishlistDeleted': 'Wishlist deleted',
    'msg.itemAdded': 'Gift added successfully!',
    'msg.itemDeleted': 'Gift deleted',
    'msg.reserved': 'Gift reserved!',
    'msg.reservationCancelled': 'Reservation cancelled!',
    'msg.contributed': 'Money added successfully!',
    'msg.avatarUpdated': 'Avatar updated!',
    'msg.error': 'An error occurred',
    'msg.notFound': 'Not Found',
    'msg.confirmDelete': 'Are you sure you want to delete?',
    'msg.itemRequired': 'Name and price are required',
  },
};

const I18nContext = createContext<I18nContextType | undefined>(undefined);

const LANGUAGE_KEY = 'wishlist-language';

export const I18nProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem(LANGUAGE_KEY);
    return (saved as Language) || 'en';
  });

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem(LANGUAGE_KEY, lang);
  };

  const t = (key: string): string => {
    return translations[language][key] || key;
  };

  return (
    <I18nContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </I18nContext.Provider>
  );
};

export const useI18n = () => {
  const context = useContext(I18nContext);
  if (!context) {
    // Return default values if not in provider
    return {
      language: 'en' as Language,
      setLanguage: () => {},
      t: (key: string) => key,
    };
  }
  return context;
};
