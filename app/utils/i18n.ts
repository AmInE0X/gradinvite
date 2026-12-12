export type Locale = 'ar' | 'fr'

export const DEFAULT_LOCALE: Locale = 'ar'

export const LOCALE_STORAGE_KEY = 'gradinvite:locale'

/** Flat message keys, shared by both locales. Add new keys to both objects. */
export const translations = {
  ar: {
    'site.name': 'GradInvite',
    'site.tagline': 'احتفالٌ بالتميّز',
    'lang.aria': 'تغيير اللغة',
    'lang.ar': 'العربية',
    'lang.fr': 'Français',
    'auth.title': 'تسجيل دخول المشرف',
    'auth.email': 'البريد الإلكتروني',
    'auth.password': 'كلمة المرور',
    'auth.login': 'تسجيل الدخول',
    'auth.invalid': 'البريد الإلكتروني أو كلمة المرور غير صحيحة',
    'auth.tooMany': 'محاولات كثيرة، أعد المحاولة لاحقًا',
    'auth.loggedOut': 'تم تسجيل الخروج',
  },
  fr: {
    'site.name': 'GradInvite',
    'site.tagline': 'A Celebration of Excellence',
    'lang.aria': 'Changer de langue',
    'lang.ar': 'العربية',
    'lang.fr': 'Français',
    'auth.title': 'Connexion administrateur',
    'auth.email': 'Adresse e-mail',
    'auth.password': 'Mot de passe',
    'auth.login': 'Se connecter',
    'auth.invalid': 'E-mail ou mot de passe incorrect',
    'auth.tooMany': 'Trop de tentatives, réessayez plus tard',
    'auth.loggedOut': 'Déconnexion réussie',
  },
} as const satisfies Record<Locale, Record<string, string>>

export type MessageKey = keyof (typeof translations)['ar']
