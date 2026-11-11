/**
 * UI string dictionaries, keyed by language code. Keys are dotted namespaces
 * (e.g. 'header.title'). English is the source of truth and the fallback for
 * any key missing in another language (handled in I18nContext).
 *
 * This file grows as components are internationalized. Keep keys grouped by
 * component/area and keep every language's key set in sync with English.
 */

const en = {
  // Language selector
  'lang.select': 'Language',
  'lang.choose': 'Choose language',

  // Header
  'header.badge': 'TeleSync',
  'header.title': 'Telegram Messaging Connector',
  'header.subtitle': 'Two-way Telegram messaging, right inside your inbox.',
  'header.visitSite': 'Visit website & learn more',
  'header.connected': 'Connected',
  'header.devMode': 'Dev Mode',
  'header.devModeDesc': 'SSO is mocked. API calls are simulated.',

  // Tabs
  'tabs.connections': 'Connections',
  'tabs.automations': 'Automations',
  'tabs.pricing': 'Pricing',
  'tabs.support': 'Support',

  // Common
  'common.back': 'Back',
  'common.cancel': 'Cancel',
  'common.connecting': 'Connecting…',
  'common.loading': 'Loading…',
  'common.verifyingSession': 'Verifying your session',
  'common.refreshPage': 'Refresh Page',
  'common.connectionError': 'Connection Error',

  // Get started / connection selector
  'getStarted.title': 'Get Started',
  'getStarted.subtitle': "Choose how you'd like to connect Telegram to this location.",

  // App-level notices
  'app.phoneExpiredTitle': 'Action needed: reconnect your Telegram phone',
  'app.phoneExpiredBody': "Due to a temporary glitch on Telegram's side, some phone connections were disconnected. Please reconnect your phone number to resume syncing private messages. We're working closely with the Telegram team to ensure this doesn't happen again. You can reconnect under “Add another connection” below.",
  'app.phoneExpiredBodyDisc': "Due to a temporary glitch on Telegram's side, some phone connections were disconnected. Please reconnect your phone number below to resume syncing private messages. We're working closely with the Telegram team to ensure this doesn't happen again.",

  // How it works
  'howto.twoWayTitle': 'Two-Way Messaging',
  'howto.flow1': 'Customer sends a message on Telegram',
  'howto.flow2': 'TeleSync syncs it to your inbox',
  'howto.flow3': 'Your team replies from the inbox',
  'howto.flow4': 'Customer gets the reply on Telegram',
  'howto.automationsTitle': 'Workflow Automations',
  'howto.automationsDesc': 'Build powerful automations with Telegram triggers and actions inside your workflows.',
  'howto.triggersCount': '12 Triggers',
  'howto.actionsCount': '13 Actions',
  'howto.trigger1': 'New message received',
  'howto.trigger2': 'New subscriber',
  'howto.trigger3': 'Bot command (/start, /help)',
  'howto.trigger4': 'Media received (photo, file)',
  'howto.trigger5': 'Contact replied after silence',
  'howto.trigger6': 'Message delivery failed',
  'howto.action1': 'Send message, photo, or file',
  'howto.action2': 'Send message with buttons',
  'howto.action3': 'Send via phone account',
  'howto.action4': 'Send to groups',
  'howto.action5': 'React, pin, edit, delete',
  'howto.action6': 'Generate invite links',
  'howto.pricingHintPre': 'Pay-as-you-go pricing starting at',
  'howto.pricingHintPrice': '$0.01/message',
  'howto.pricingHintPost': '— connect to view full pricing details.',
};

// Until professionally reviewed, non-English dictionaries carry the keys that
// have been translated; any key they omit automatically falls back to English.
const es = {
  'lang.select': 'Idioma',
  'lang.choose': 'Elegir idioma',
  'header.subtitle': 'Mensajería bidireccional de Telegram, dentro de tu bandeja de entrada.',
  'header.visitSite': 'Visitar el sitio web y saber más',
  'header.connected': 'Conectado',
  'tabs.connections': 'Conexiones',
  'tabs.automations': 'Automatizaciones',
  'tabs.pricing': 'Precios',
  'tabs.support': 'Soporte',
  'common.back': 'Atrás',
  'common.cancel': 'Cancelar',
  'common.connecting': 'Conectando…',
  'common.loading': 'Cargando…',
  'common.verifyingSession': 'Verificando tu sesión',
  'common.refreshPage': 'Actualizar página',
  'common.connectionError': 'Error de conexión',
  'getStarted.title': 'Empezar',
  'getStarted.subtitle': 'Elige cómo quieres conectar Telegram a esta ubicación.',
};

const pt = {
  'lang.select': 'Idioma',
  'lang.choose': 'Escolher idioma',
  'header.subtitle': 'Mensagens bidirecionais do Telegram, dentro da sua caixa de entrada.',
  'header.visitSite': 'Visitar o site e saber mais',
  'header.connected': 'Conectado',
  'tabs.connections': 'Conexões',
  'tabs.automations': 'Automações',
  'tabs.pricing': 'Preços',
  'tabs.support': 'Suporte',
  'common.back': 'Voltar',
  'common.cancel': 'Cancelar',
  'common.connecting': 'Conectando…',
  'common.loading': 'Carregando…',
  'common.verifyingSession': 'Verificando sua sessão',
  'common.refreshPage': 'Atualizar página',
  'common.connectionError': 'Erro de conexão',
  'getStarted.title': 'Começar',
  'getStarted.subtitle': 'Escolha como deseja conectar o Telegram a este local.',
};

const it = {
  'lang.select': 'Lingua',
  'lang.choose': 'Scegli lingua',
  'header.subtitle': 'Messaggistica Telegram bidirezionale, direttamente nella tua casella.',
  'header.visitSite': 'Visita il sito e scopri di più',
  'header.connected': 'Connesso',
  'tabs.connections': 'Connessioni',
  'tabs.automations': 'Automazioni',
  'tabs.pricing': 'Prezzi',
  'tabs.support': 'Assistenza',
  'common.back': 'Indietro',
  'common.cancel': 'Annulla',
  'common.connecting': 'Connessione…',
  'common.loading': 'Caricamento…',
  'common.verifyingSession': 'Verifica della sessione',
  'common.refreshPage': 'Aggiorna pagina',
  'common.connectionError': 'Errore di connessione',
  'getStarted.title': 'Inizia',
  'getStarted.subtitle': 'Scegli come collegare Telegram a questa posizione.',
};

const id = {
  'lang.select': 'Bahasa',
  'lang.choose': 'Pilih bahasa',
  'header.subtitle': 'Pesan Telegram dua arah, langsung di kotak masuk Anda.',
  'header.visitSite': 'Kunjungi situs & pelajari selengkapnya',
  'header.connected': 'Terhubung',
  'tabs.connections': 'Koneksi',
  'tabs.automations': 'Otomatisasi',
  'tabs.pricing': 'Harga',
  'tabs.support': 'Dukungan',
  'common.back': 'Kembali',
  'common.cancel': 'Batal',
  'common.connecting': 'Menghubungkan…',
  'common.loading': 'Memuat…',
  'common.verifyingSession': 'Memverifikasi sesi Anda',
  'common.refreshPage': 'Muat ulang halaman',
  'common.connectionError': 'Kesalahan koneksi',
  'getStarted.title': 'Mulai',
  'getStarted.subtitle': 'Pilih cara menghubungkan Telegram ke lokasi ini.',
};

const ar = {
  'lang.select': 'اللغة',
  'lang.choose': 'اختر اللغة',
  'header.subtitle': 'مراسلة تيليجرام ثنائية الاتجاه، مباشرة داخل صندوق الوارد.',
  'header.visitSite': 'زيارة الموقع ومعرفة المزيد',
  'header.connected': 'متصل',
  'tabs.connections': 'الاتصالات',
  'tabs.automations': 'الأتمتة',
  'tabs.pricing': 'الأسعار',
  'tabs.support': 'الدعم',
  'common.back': 'رجوع',
  'common.cancel': 'إلغاء',
  'common.connecting': 'جارٍ الاتصال…',
  'common.loading': 'جارٍ التحميل…',
  'common.verifyingSession': 'جارٍ التحقق من جلستك',
  'common.refreshPage': 'تحديث الصفحة',
  'common.connectionError': 'خطأ في الاتصال',
  'getStarted.title': 'البدء',
  'getStarted.subtitle': 'اختر كيف تريد ربط تيليجرام بهذا الموقع.',
};

const fr = {
  'lang.select': 'Langue',
  'lang.choose': 'Choisir la langue',
  'header.subtitle': 'Messagerie Telegram bidirectionnelle, directement dans votre boîte de réception.',
  'header.visitSite': 'Visiter le site et en savoir plus',
  'header.connected': 'Connecté',
  'tabs.connections': 'Connexions',
  'tabs.automations': 'Automatisations',
  'tabs.pricing': 'Tarifs',
  'tabs.support': 'Assistance',
  'common.back': 'Retour',
  'common.cancel': 'Annuler',
  'common.connecting': 'Connexion…',
  'common.loading': 'Chargement…',
  'common.verifyingSession': 'Vérification de votre session',
  'common.refreshPage': 'Actualiser la page',
  'common.connectionError': 'Erreur de connexion',
  'getStarted.title': 'Commencer',
  'getStarted.subtitle': 'Choisissez comment connecter Telegram à cet emplacement.',
};

const de = {
  'lang.select': 'Sprache',
  'lang.choose': 'Sprache wählen',
  'header.subtitle': 'Telegram-Nachrichten in beide Richtungen, direkt in deinem Posteingang.',
  'header.visitSite': 'Website besuchen & mehr erfahren',
  'header.connected': 'Verbunden',
  'tabs.connections': 'Verbindungen',
  'tabs.automations': 'Automatisierungen',
  'tabs.pricing': 'Preise',
  'tabs.support': 'Support',
  'common.back': 'Zurück',
  'common.cancel': 'Abbrechen',
  'common.connecting': 'Verbinden…',
  'common.loading': 'Laden…',
  'common.verifyingSession': 'Sitzung wird überprüft',
  'common.refreshPage': 'Seite aktualisieren',
  'common.connectionError': 'Verbindungsfehler',
  'getStarted.title': 'Loslegen',
  'getStarted.subtitle': 'Wähle, wie du Telegram mit diesem Standort verbinden möchtest.',
};

const hi = {
  'lang.select': 'भाषा',
  'lang.choose': 'भाषा चुनें',
  'header.subtitle': 'दो-तरफ़ा टेलीग्राम मैसेजिंग, सीधे आपके इनबॉक्स में।',
  'header.visitSite': 'वेबसाइट देखें और अधिक जानें',
  'header.connected': 'कनेक्टेड',
  'tabs.connections': 'कनेक्शन',
  'tabs.automations': 'ऑटोमेशन',
  'tabs.pricing': 'मूल्य',
  'tabs.support': 'सहायता',
  'common.back': 'वापस',
  'common.cancel': 'रद्द करें',
  'common.connecting': 'कनेक्ट हो रहा है…',
  'common.loading': 'लोड हो रहा है…',
  'common.verifyingSession': 'आपका सत्र सत्यापित किया जा रहा है',
  'common.refreshPage': 'पेज रिफ़्रेश करें',
  'common.connectionError': 'कनेक्शन त्रुटि',
  'getStarted.title': 'शुरू करें',
  'getStarted.subtitle': 'चुनें कि आप इस स्थान से टेलीग्राम कैसे कनेक्ट करना चाहते हैं।',
};

const he = {
  'lang.select': 'שפה',
  'lang.choose': 'בחר שפה',
  'header.subtitle': 'הודעות טלגרם דו-כיווניות, ישירות בתיבת הדואר הנכנס שלך.',
  'header.visitSite': 'בקר באתר ולמד עוד',
  'header.connected': 'מחובר',
  'tabs.connections': 'חיבורים',
  'tabs.automations': 'אוטומציות',
  'tabs.pricing': 'תמחור',
  'tabs.support': 'תמיכה',
  'common.back': 'חזור',
  'common.cancel': 'ביטול',
  'common.connecting': 'מתחבר…',
  'common.loading': 'טוען…',
  'common.verifyingSession': 'מאמת את ההפעלה שלך',
  'common.refreshPage': 'רענן דף',
  'common.connectionError': 'שגיאת חיבור',
  'getStarted.title': 'התחל',
  'getStarted.subtitle': 'בחר כיצד לחבר את טלגרם למיקום זה.',
};

const zh = {
  'lang.select': '语言',
  'lang.choose': '选择语言',
  'header.subtitle': '双向 Telegram 消息，直接在您的收件箱中。',
  'header.visitSite': '访问网站并了解更多',
  'header.connected': '已连接',
  'tabs.connections': '连接',
  'tabs.automations': '自动化',
  'tabs.pricing': '价格',
  'tabs.support': '支持',
  'common.back': '返回',
  'common.cancel': '取消',
  'common.connecting': '连接中…',
  'common.loading': '加载中…',
  'common.verifyingSession': '正在验证您的会话',
  'common.refreshPage': '刷新页面',
  'common.connectionError': '连接错误',
  'getStarted.title': '开始',
  'getStarted.subtitle': '选择如何将 Telegram 连接到此位置。',
};

export const dictionaries = { en, es, pt, it, id, ar, fr, de, hi, he, zh };
