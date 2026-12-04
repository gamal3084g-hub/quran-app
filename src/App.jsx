import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CalculationMethod, Coordinates, Madhab, PrayerTimes, Qibla } from 'adhan';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { registerSW } from 'virtual:pwa-register';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Geolocation } from '@capacitor/geolocation';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Preferences } from '@capacitor/preferences';
import reciterSnapshot from './data/mp3quran-reciter-cache.json';
import { chooseReciters } from './data/reciters.js';
import { SURAHS } from './data/surahs.js';
import { APP_NAME, APK_URL, DEVELOPER_NAME, TELEGRAM_USERNAME, WHATSAPP_NUMBER } from './config.js';

const THEMES = [
  { id: 'emerald', name: 'الزمرد والذهب', hint: 'ملكي داكن', icon: '✦' },
  { id: 'midnight', name: 'الأزرق والفضة', hint: 'ليل هادئ', icon: '☾' },
  { id: 'ivory', name: 'العاج والرمل', hint: 'ورق دافئ', icon: '❋' },
  { id: 'amoled', name: 'الأسود والذهب', hint: 'شاشة AMOLED', icon: '◈' },
  { id: 'rose', name: 'الورد والعنابي', hint: 'ناعم وأنيق', icon: '❀' },
  { id: 'sunset', name: 'غروب الصحراء', hint: 'ألوان دافئة', icon: '☼' }
];
const ADHANS = [
  { id: 'mishary_yet_another', name: 'مشاري راشد العفاسي — أذان', file: 'mishary_yet_another.mp3' },
  { id: 'ahmad_alnafees', name: 'أحمد النفيس', file: 'ahmad_alnafees.mp3' },
  { id: 'mustafa_ozcan', name: 'حافظ مصطفى أوزجان', file: 'mustafa_ozcan.mp3' },
  { id: 'karl_jenkins_mass_for_peace', name: 'كارل جينكينز — Mass for Peace', file: 'karl_jenkins_mass_for_peace.mp3' },
  { id: 'mishary_onetv_dubai', name: 'مشاري العفاسي — أذان دبي One TV', file: 'mishary_onetv_dubai.mp3' },
  { id: 'mishary_another', name: 'مشاري العفاسي — أذان آخر', file: 'mishary_another.mp3' },
  { id: 'mansour_alzahrani', name: 'منصور الزهراني', file: 'mansour_alzahrani.mp3' }
];
const PRAYERS = [
  { id: 'fajr', name: 'الفجر' },
  { id: 'dhuhr', name: 'الظهر' },
  { id: 'asr', name: 'العصر' },
  { id: 'maghrib', name: 'المغرب' },
  { id: 'isha', name: 'العشاء' }
];
const CALCULATION_METHODS = [
  { id: 'Egyptian', name: 'الهيئة المصرية العامة للمساحة' },
  { id: 'MuslimWorldLeague', name: 'رابطة العالم الإسلامي' },
  { id: 'UmmAlQura', name: 'أم القرى' },
  { id: 'NorthAmerica', name: 'أمريكا الشمالية' },
  { id: 'Karachi', name: 'كراتشي' },
  { id: 'Dubai', name: 'دبي' },
  { id: 'Kuwait', name: 'الكويت' },
  { id: 'Qatar', name: 'قطر' },
  { id: 'Singapore', name: 'سنغافورة' },
  { id: 'Turkey', name: 'تركيا' },
  { id: 'Tehran', name: 'طهران' },
  { id: 'MoonsightingCommittee', name: 'لجنة رؤية الهلال' }
];
const ISLAMIC_EVENTS = [
  { month: 1, day: 1, name: 'رأس السنة الهجرية' },
  { month: 1, day: 10, name: 'يوم عاشوراء' },
  { month: 3, day: 12, name: 'المولد النبوي' },
  { month: 7, day: 27, name: 'الإسراء والمعراج' },
  { month: 8, day: 15, name: 'النصف من شعبان' },
  { month: 9, day: 1, name: 'بداية شهر رمضان' },
  { month: 9, day: 27, name: 'تحرّي ليلة القدر' },
  { month: 10, day: 1, name: 'عيد الفطر' },
  { month: 12, day: 9, name: 'يوم عرفة' },
  { month: 12, day: 10, name: 'عيد الأضحى' }
];
const CALCULATION_METHOD_CREATORS = {
  Egyptian: CalculationMethod.Egyptian,
  MuslimWorldLeague: CalculationMethod.MuslimWorldLeague,
  UmmAlQura: CalculationMethod.UmmAlQura,
  NorthAmerica: CalculationMethod.NorthAmerica,
  Karachi: CalculationMethod.Karachi,
  Dubai: CalculationMethod.Dubai,
  Kuwait: CalculationMethod.Kuwait,
  Qatar: CalculationMethod.Qatar,
  Singapore: CalculationMethod.Singapore,
  Turkey: CalculationMethod.Turkey,
  Tehran: CalculationMethod.Tehran,
  MoonsightingCommittee: CalculationMethod.MoonsightingCommittee
};
const HIJRI_DATE_FORMATTER = new Intl.DateTimeFormat('ar-EG-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' });
const AZKAR_QUICK_FILTERS = [
  { id: 'quick:morning', title: 'الصباح', match: 'أذكار الصباح والمساء' },
  { id: 'quick:evening', title: 'المساء', match: 'أذكار الصباح والمساء' },
  { id: 'quick:after-prayer', title: 'بعد الصلاة', match: 'الأذكار بعد السلام من الصلاة' },
  { id: 'quick:sleep', title: 'النوم', match: 'أذكار النوم' },
  { id: 'quick:waking', title: 'الاستيقاظ', match: 'أذكار الاستيقاظ من النوم' }
];
const TASBIH_PRESETS = ['سبحان الله', 'الحمد لله', 'الله أكبر', 'لا إله إلا الله', 'أستغفر الله', 'الصلاة على النبي'];
const DOWNLOAD_DIRECTORY = 'quran-downloads';
const WEB_DOWNLOAD_CACHE = 'quran-offline-audio-v1';
const MediaPlayer = registerPlugin('MediaPlayer');
const ApkInstaller = registerPlugin('ApkInstaller');
const NEXT_PRAYER_NOTIFICATION_ID = 980000000;
const PRAYER_NOTIFICATION_GROUP = 'quran-prayer-notifications';
const CITIES = [
  { name: 'القاهرة', lat: 30.0444, lon: 31.2357, timeZone: 'Africa/Cairo' },
  { name: 'الإسكندرية', lat: 31.2001, lon: 29.9187, timeZone: 'Africa/Cairo' },
  { name: 'الجيزة', lat: 30.0131, lon: 31.2089, timeZone: 'Africa/Cairo' },
  { name: 'المنصورة', lat: 31.0409, lon: 31.3785, timeZone: 'Africa/Cairo' },
  { name: 'أسيوط', lat: 27.1809, lon: 31.1837, timeZone: 'Africa/Cairo' },
  { name: 'السعودية - مكة', lat: 21.3891, lon: 39.8579, timeZone: 'Asia/Riyadh' },
  { name: 'المدينة المنورة', lat: 24.5247, lon: 39.5692, timeZone: 'Asia/Riyadh' }
];
const DEFAULT_SETTINGS = {
  city: CITIES[0],
  coordinates: null,
  calculationMethod: 'Egyptian',
  asrSchool: 'shafi',
  adhanEnabled: true,
  defaultVoice: ADHANS[0].id,
  fajrVoice: ADHANS[0].id,
  nextPrayerNotification: true,
  prePrayerReminderMinutes: 0,
  fridayAlKahfReminder: false,
  morningAzkarReminder: false,
  eveningAzkarReminder: false,
  prayerSettings: Object.fromEntries(PRAYERS.map((prayer) => [prayer.id, { enabled: true, silent: false, offset: 0, voice: '' }]))
};
const normalizeArabic = (value) => value.normalize('NFD').replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/[ئىي]/g, 'ي').replace(/[ؤو]/g, 'و').replace(/\s+/g, '').trim();
const allMoshafs = (data) => (data?.reciters || []).flatMap((reciter) => (reciter.moshaf || []).map((moshaf) => ({ ...moshaf, reciter })));

function readStored(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function saveStored(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
  if (Capacitor.isNativePlatform()) Preferences.set({ key, value: JSON.stringify(value) }).catch((error) => console.error('تعذر حفظ الإعدادات', error));
}

function timeText(date, timeZone) {
  return new Intl.DateTimeFormat('ar-EG', { timeZone, hour: '2-digit', minute: '2-digit', hour12: true }).format(date);
}

function dateForLocation(timestamp, location, daysFromNow = 0) {
  const timeZone = location.timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone;
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(new Date(timestamp));
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return new Date(Number(values.year), Number(values.month) - 1, Number(values.day) + daysFromNow);
}

function dateKeyForLocation(timestamp, location) {
  const date = dateForLocation(timestamp, location);
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function isAppInstalled() {
  return Capacitor.isNativePlatform()
    || window.matchMedia('(display-mode: standalone)').matches
    || navigator.standalone === true;
}

function formatDuration(seconds) {
  if (!Number.isFinite(seconds)) return '00:00';
  return `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${Math.floor(seconds % 60).toString().padStart(2, '0')}`;
}

function localDateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function prayerCalculationParameters(settings) {
  const createParameters = CALCULATION_METHOD_CREATORS[settings.calculationMethod] || CalculationMethod.Egyptian;
  const parameters = createParameters();
  parameters.madhab = settings.asrSchool === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  return parameters;
}

function findUpcomingIslamicEvents(dateKey, limit = 4) {
  const [year, month, day] = dateKey.split('-').map(Number);
  const start = new Date(year, month - 1, day);
  const hijriDate = new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric' });
  const gregorianDate = new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'short' });
  const events = [];
  for (let offset = 0; offset < 380 && events.length < limit; offset += 1) {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + offset);
    const parts = Object.fromEntries(hijriDate.formatToParts(date).map((part) => [part.type, part.value]));
    const event = ISLAMIC_EVENTS.find((item) => item.month === Number(parts.month) && item.day === Number(parts.day));
    if (event) events.push({ ...event, date: gregorianDate.format(date) });
  }
  return events;
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 ميجابايت';
  if (bytes >= 1024 ** 3) return `${(bytes / (1024 ** 3)).toFixed(1)} جيجابايت`;
  return `${(bytes / (1024 ** 2)).toFixed(0)} ميجابايت`;
}

function audioDownloadId(reciterId, surah) {
  return `${reciterId}-${String(surah).padStart(3, '0')}`;
}

function audioFilePath(item, extension) {
  return `${DOWNLOAD_DIRECTORY}/${item.id}.${extension}`;
}

function isAllowedAudioUrl(value) {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname.toLowerCase() === 'cdn.mp3quran.net';
  } catch (error) {
    console.error('رابط صوت غير صالح للتنزيل', error);
    return false;
  }
}

function arrayBufferToBase64(bytes) {
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, Math.min(offset + 0x8000, bytes.length)));
  }
  return btoa(binary);
}

function Logo({ small = false }) {
  return <span className={`brand-mark${small ? ' brand-mark-small' : ''}`} aria-hidden="true"><img src="/icons/icon.svg" alt="" /></span>;
}

function App() {
  const [theme, setTheme] = useState(() => readStored('theme', 'emerald'));
  const [page, setPage] = useState('home');
  const [settings, setSettings] = useState(() => ({ ...DEFAULT_SETTINGS, ...readStored('quran-settings', {}) }));
  const [reciterData, setReciterData] = useState(reciterSnapshot);
  const [quran, setQuran] = useState(null);
  const [downloadsHydrated, setDownloadsHydrated] = useState(() => !Capacitor.isNativePlatform());
  const [downloads, setDownloads] = useState(() => {
    const saved = readStored('quran-downloads', []);
    return Array.isArray(saved) ? saved.map((item) => ['downloading', 'error'].includes(item.status) || (item.status === 'network-paused' && navigator.onLine) ? { ...item, status: 'queued' } : item) : [];
  });
  const [azkarData, setAzkarData] = useState(null);
  const [azkarCategory, setAzkarCategory] = useState('quick:morning');
  const [azkarCategorySearch, setAzkarCategorySearch] = useState('');
  const [azkarProgress, setAzkarProgress] = useState(() => readStored('azkar-progress', {}));
  const [azkarFavorites, setAzkarFavorites] = useState(() => readStored('azkar-favorites', []));
  const [tasbihText, setTasbihText] = useState(() => readStored('tasbih-text', TASBIH_PRESETS[0]));
  const [tasbihCustomText, setTasbihCustomText] = useState(() => readStored('tasbih-custom-text', ''));
  const [tasbihCount, setTasbihCount] = useState(() => Math.max(0, Number(readStored('tasbih-count', 0)) || 0));
  const [tasbihTarget, setTasbihTarget] = useState(() => Math.max(1, Number(readStored('tasbih-target', 33)) || 33));
  const [tasbihCycleMode, setTasbihCycleMode] = useState(() => readStored('tasbih-cycle-mode', false));
  const [tasbihCycleTarget, setTasbihCycleTarget] = useState(() => readStored('tasbih-cycle-target', 33));
  const [tasbihCycles, setTasbihCycles] = useState(() => Math.max(0, Number(readStored('tasbih-cycles', 0)) || 0));
  const [tasbihSound, setTasbihSound] = useState(() => readStored('tasbih-sound', false));
  const [tasbihStats, setTasbihStats] = useState(() => {
    const saved = readStored('tasbih-stats', {});
    return { date: localDateKey(), todayCount: saved.date === localDateKey() ? Number(saved.todayCount) || 0 : 0, allTimeCount: Number(saved.allTimeCount) || 0 };
  });
  const [reciterTab, setReciterTab] = useState('hafs');
  const [reciterSearch, setReciterSearch] = useState('');
  const [activeLetter, setActiveLetter] = useState('');
  const [selectedReciter, setSelectedReciter] = useState(null);
  const [selectedSurah, setSelectedSurah] = useState(1);
  const [pagesData, setPagesData] = useState(null);
  const [mushafPage, setMushafPage] = useState(() => Math.min(604, Math.max(1, Number(readStored('mushaf-current-page', readStored('mushaf-page-bookmark', readStored('quran-bookmark', { page: 1 }).page))) || 1)));
  const [mushafBookmark, setMushafBookmark] = useState(() => {
    const savedPage = readStored('mushaf-page-bookmark', null);
    return savedPage === null ? null : Math.min(604, Math.max(1, Number(savedPage) || 1));
  });
  const [mushafPageInput, setMushafPageInput] = useState(() => String(Math.min(604, Math.max(1, Number(readStored('mushaf-current-page', 1)) || 1))));
  const [pageFlip, setPageFlip] = useState('');
  const [favorites, setFavorites] = useState(() => readStored('favorites', []));
  const [quranSearch, setQuranSearch] = useState('');
  const [fontSize, setFontSize] = useState(() => readStored('quran-font-size', 26));
  const [bookmark, setBookmark] = useState(() => {
    const savedBookmark = readStored('quran-bookmark', { surah: 1, ayah: 1 }) || {};
    const savedSurah = Number(savedBookmark.surah);
    return {
      ...savedBookmark,
      surah: Number.isInteger(savedSurah) && savedSurah >= 1 && savedSurah <= SURAHS.length ? savedSurah : 1,
      ayah: Math.max(1, Number(savedBookmark.ayah) || 1)
    };
  });
  const [installPrompt, setInstallPrompt] = useState(null);
  const [appInstalled, setAppInstalled] = useState(isAppInstalled);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [adhanPageTab, setAdhanPageTab] = useState('voices');
  const [notice, setNotice] = useState('');
  const [availableApkUpdate, setAvailableApkUpdate] = useState(null);
  const [apkUpdateDownloading, setApkUpdateDownloading] = useState(false);
  const [apkUpdateProgress, setApkUpdateProgress] = useState(0);
  const [apkUpdateDownloadedTag, setApkUpdateDownloadedTag] = useState('');
  const [apkInstallPermissionRequired, setApkInstallPermissionRequired] = useState(false);
  const [pwaUpdateAvailable, setPwaUpdateAvailable] = useState(false);
  const [activeVoice, setActiveVoice] = useState('');
  const [playing, setPlaying] = useState(false);
  const [hasAudio, setHasAudio] = useState(false);
  const [playerOpen, setPlayerOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [repeat, setRepeat] = useState(false);
  const [sleepMinutes, setSleepMinutes] = useState(0);
  const [customAdhanUrl, setCustomAdhanUrl] = useState('');
  const [audioBookmark, setAudioBookmark] = useState(() => readStored('audio-playback-position', null));
  const [prayerClock, setPrayerClock] = useState(Date.now());
  const [now, setNow] = useState(Date.now());
  const [compassEnabled, setCompassEnabled] = useState(false);
  const [compassHeading, setCompassHeading] = useState(null);
  const [scheduleDate, setScheduleDate] = useState(() => new Date().toDateString());
  const [scheduledUntil, setScheduledUntil] = useState(() => readStored('adhan-scheduled-until', ''));
  const [notificationPermission, setNotificationPermission] = useState('unknown');
  const [exactAlarmPermission, setExactAlarmPermission] = useState('unknown');
  const [batteryUnrestricted, setBatteryUnrestricted] = useState(null);
  const [permissionIntroOpen, setPermissionIntroOpen] = useState(false);
  const [surahQueue, setSurahQueue] = useState([]);
  const updateServiceWorkerRef = useRef(null);
  const audioRef = useRef(null);
  const fallbackAudioRef = useRef(false);
  const pendingAudioPositionRef = useRef(0);
  const lastAudioSaveRef = useRef(0);
  const playAdhanRef = useRef(null);
  const playedPrayerTimesRef = useRef(new Set());
  const mushafRef = useRef(null);
  const mushafTouchStartRef = useRef(null);
  const pendingAyahRef = useRef(null);
  const pageFlipTimerRef = useRef(null);
  const pendingSurahRef = useRef(null);
  const legacyMushafBookmarkRef = useRef(readStored('mushaf-current-page', null) === null && readStored('mushaf-page-bookmark', null) === null);
  const downloadsRef = useRef(downloads);
  const downloadWorkerRef = useRef(false);
  const activeDownloadRef = useRef(null);
  const audioObjectUrlRef = useRef(null);
  const nativePlaybackRef = useRef(null);
  const playbackSpeedRef = useRef(speed);
  const repeatRef = useRef(repeat);
  playbackSpeedRef.current = speed;
  repeatRef.current = repeat;
  const selectedMoshaf = selectedReciter?.moshaf;
  const native = Capacitor.isNativePlatform();
  const androidNative = Capacitor.getPlatform() === 'android';

  const hafsReciters = useMemo(() => chooseReciters(reciterData, (missing) => {
    if (import.meta.env.DEV) console.warn('Priority reciters not found with a complete Hafs mushaf:', missing);
  }).reciters, [reciterData]);
  const riwayat = useMemo(() => allMoshafs(reciterData).filter((entry) => entry.rewaya_id !== 1), [reciterData]);
  const activeLocation = settings.coordinates || settings.city;
  const currentDateKey = localDateKey(new Date(now));
  const hijriDate = HIJRI_DATE_FORMATTER.format(new Date(now));
  const upcomingEvents = useMemo(() => findUpcomingIslamicEvents(currentDateKey), [currentDateKey]);
  const quranVerses = useMemo(() => quran?.surahs.flatMap((item) => item.ayahs.map((ayah) => ({ ...ayah, surah: item.number }))) || [], [quran]);
  const dailyVerse = useMemo(() => {
    if (!quranVerses.length) return null;
    const dateNumber = Number(currentDateKey.replace(/-/g, '')) || 0;
    return quranVerses[dateNumber % quranVerses.length];
  }, [currentDateKey, quranVerses]);
  const qiblaBearing = useMemo(() => Qibla(new Coordinates(activeLocation.lat, activeLocation.lon)), [activeLocation]);
  const prayerTimes = useMemo(() => {
    try {
      const date = dateForLocation(prayerClock, activeLocation);
      const coordinates = new Coordinates(activeLocation.lat, activeLocation.lon);
      return new PrayerTimes(coordinates, date, prayerCalculationParameters(settings));
    } catch (error) {
      console.error('تعذر حساب مواقيت الصلاة', error);
      return null;
    }
  }, [activeLocation, prayerClock, settings.asrSchool, settings.calculationMethod]);
  const prayerRows = useMemo(() => prayerTimes ? PRAYERS.map((prayer) => ({ ...prayer, time: prayerTimes[prayer.id] })) : [], [prayerTimes]);
  const nextPrayer = prayerRows.find((prayer) => prayer.time > now) || (prayerRows[0] ? { ...prayerRows[0], time: new Date(prayerRows[0].time.getTime() + 86400000) } : null);
  const surah = SURAHS.find((item) => item.number === selectedSurah);
  const mushafPageData = pagesData?.pages[mushafPage - 1];
  const verseByAyah = useMemo(() => {
    const lookup = new Map();
    quran?.surahs.forEach((item) => item.ayahs.forEach((ayah) => lookup.set(`${item.number}:${ayah.number}`, ayah)));
    return lookup;
  }, [quran]);
  const pageAyahs = useMemo(() => (mushafPageData?.ayahs || []).map(([surahNumber, ayahNumber]) => ({
    ...verseByAyah.get(`${surahNumber}:${ayahNumber}`),
    surah: surahNumber
  })).filter((ayah) => ayah.number), [mushafPageData, verseByAyah]);
  const pageByAyah = useMemo(() => {
    const lookup = new Map();
    pagesData?.pages.forEach((item) => item.ayahs.forEach(([surahNumber, ayahNumber]) => lookup.set(`${surahNumber}:${ayahNumber}`, item.number)));
    return lookup;
  }, [pagesData]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    saveStored('theme', theme);
  }, [theme]);

  useEffect(() => {
    saveStored('quran-settings', settings);
  }, [settings]);

  useEffect(() => {
    const onPrompt = (event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };
    const onInstalled = () => {
      setAppInstalled(true);
      setInstallPrompt(null);
    };
    const displayMode = window.matchMedia('(display-mode: standalone)');
    const onDisplayModeChange = () => setAppInstalled(isAppInstalled());
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    displayMode.addEventListener?.('change', onDisplayModeChange);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
      displayMode.removeEventListener?.('change', onDisplayModeChange);
    };
  }, []);

  useEffect(() => {
    if (native) return undefined;
    updateServiceWorkerRef.current = registerSW({
      onNeedRefresh: () => setPwaUpdateAvailable(true)
    });
    return () => { updateServiceWorkerRef.current = null; };
  }, [native]);

  useEffect(() => {
    if (!androidNative) return undefined;
    let active = true;
    let checking = false;
    let appStateListener;
    const checkForApkUpdate = async () => {
      if (checking) return;
      checking = true;
      try {
        const appInfo = await CapacitorApp.getInfo();
        const installedVersion = Number(appInfo.build);
        const response = await fetch('https://api.github.com/repos/gamal3084g-hub/quran-app/releases/latest', {
          headers: { Accept: 'application/vnd.github+json' },
          cache: 'no-store'
        });
        if (!response.ok) throw new Error(`GitHub Releases HTTP ${response.status}`);
        const release = await response.json();
        const versionMatch = /^v(\d+)$/.exec(String(release.tag_name || ''));
        const latestVersion = versionMatch ? Number(versionMatch[1]) : NaN;
        if (!Number.isSafeInteger(installedVersion) || !Number.isSafeInteger(latestVersion)) {
          throw new Error('إصدار التطبيق أو الإصدار المنشور غير صالح.');
        }
        if (!active) return;
        if (latestVersion <= installedVersion) {
          setAvailableApkUpdate(null);
          return;
        }
        const apk = release.assets?.find((asset) => asset.name === 'app-debug.apk');
        if (!apk?.browser_download_url) throw new Error('ملف APK غير موجود في أحدث إصدار.');
        setAvailableApkUpdate({
          tag: release.tag_name,
          versionCode: latestVersion,
          versionName: `1.0.${latestVersion}`,
          url: apk.browser_download_url
        });
      } catch (error) {
        if (active && navigator.onLine) console.warn('تعذر التحقق من تحديث Android', error);
      } finally {
        checking = false;
      }
    };
    checkForApkUpdate();
    CapacitorApp.addListener('appStateChange', ({ isActive }) => {
      if (isActive) checkForApkUpdate();
    }).then((listener) => {
      if (active) appStateListener = listener;
      else listener.remove();
    }).catch((error) => console.error('تعذر متابعة عودة التطبيق للتحقق من التحديث', error));
    return () => {
      active = false;
      appStateListener?.remove();
    };
  }, [androidNative]);

  useEffect(() => {
    if (!androidNative) return undefined;
    let progressListener;
    ApkInstaller.addListener('downloadProgress', ({ percent }) => {
      setApkUpdateProgress(Math.max(0, Math.min(100, Number(percent) || 0)));
    }).then((listener) => { progressListener = listener; })
      .catch((error) => console.error('تعذر متابعة تقدم تنزيل تحديث التطبيق', error));
    return () => { progressListener?.remove(); };
  }, [androidNative]);

  useEffect(() => {
    const stored = localStorage.getItem('mp3quran-reciter-cache');
    if (stored) {
      try { setReciterData(JSON.parse(stored)); } catch (error) { console.error('تعذر قراءة ذاكرة القراء', error); }
      return;
    }
    fetch('https://mp3quran.net/api/v3/reciters?language=ar')
      .then((response) => {
        if (!response.ok) throw new Error(`MP3Quran HTTP ${response.status}`);
        return response.json();
      })
      .then((data) => {
        if (!Array.isArray(data.reciters)) throw new Error('استجابة قائمة القراء غير صالحة');
        setReciterData(data);
        localStorage.setItem('mp3quran-reciter-cache', JSON.stringify(data));
      })
      .catch((error) => console.warn('هنستخدم قائمة القراء المحفوظة داخل التطبيق', error));
  }, []);

  useEffect(() => {
    let activeDay = dateKeyForLocation(Date.now(), activeLocation);
    const refresh = (recalculatePrayerTimes = false) => {
      const timestamp = Date.now();
      const nextDay = dateKeyForLocation(timestamp, activeLocation);
      setNow(timestamp);
      if (recalculatePrayerTimes || nextDay !== activeDay) {
        activeDay = nextDay;
        setPrayerClock(timestamp);
        setScheduleDate(new Date(timestamp).toDateString());
      }
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') refresh(true);
    };
    const onFocus = () => refresh(true);
    const timer = window.setInterval(() => refresh(), 1000);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('focus', onFocus);
    let appStateListener;
    CapacitorApp.addListener('appStateChange', ({ isActive }) => {
      if (isActive) {
        refresh(true);
        refreshAndroidPermissions().catch((error) => console.error('تعذر تحديث حالة الصلاحيات', error));
      }
    }).then((listener) => { appStateListener = listener; })
      .catch((error) => console.error('تعذر متابعة حالة التطبيق', error));
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('focus', onFocus);
      appStateListener?.remove();
    };
  }, [activeLocation]);

  useEffect(() => {
    if (page !== 'home' || quran) return;
    import('./data/quran.json')
      .then((module) => setQuran(module.default))
      .catch((error) => {
        console.error('تعذر تحميل آية اليوم', error);
        showNotice('حصلت مشكلة في تحميل القرآن. حدّث الصفحة وحاول تاني.');
      });
  }, [page, quran]);

  useEffect(() => {
    if (page !== 'mushaf' || pagesData) return;
    Promise.all([import('./data/quran.json'), import('./data/pages.json')])
      .then(([quranModule, pagesModule]) => {
        setQuran((current) => current || quranModule.default);
        setPagesData(pagesModule.default);
      })
      .catch((error) => {
        console.error('تعذر تحميل نص المصحف', error);
        showNotice('حصلت مشكلة في تحميل نص المصحف. حدّث الصفحة وحاول تاني.');
      });
  }, [page, pagesData]);

  useEffect(() => {
    if (page !== 'azkar' || azkarData) return;
    import('./data/azkar.json')
      .then((module) => setAzkarData(module.default))
      .catch((error) => {
        console.error('تعذر تحميل بيانات الأذكار', error);
        showNotice('حصلت مشكلة في تحميل الأذكار. حدّث الصفحة وحاول تاني.');
      });
  }, [azkarData, page]);

  useEffect(() => {
    downloadsRef.current = downloads;
  }, [downloads]);

  useEffect(() => {
    if (!native) return;
    let active = true;
    Preferences.get({ key: 'quran-downloads' })
      .then(({ value }) => {
        if (!active) return;
        if (value) {
          const saved = JSON.parse(value);
          if (!Array.isArray(saved)) throw new Error('بيانات قائمة التنزيلات غير صالحة.');
          updateDownloads(saved.map((item) => ['downloading', 'error'].includes(item.status) || (item.status === 'network-paused' && navigator.onLine) ? { ...item, status: 'queued' } : item));
        }
        setDownloadsHydrated(true);
      })
      .catch((error) => {
        console.error('تعذر استعادة قائمة التنزيلات من Preferences', error);
        showNotice('تعذر استعادة قائمة التنزيلات المحفوظة على الجهاز.');
        setDownloadsHydrated(true);
      });
    return () => { active = false; };
  }, [native]);

  useEffect(() => {
    if (!compassEnabled || page !== 'prayer') return;
    const updateHeading = (event) => {
      const sensor = event;
      const heading = Number.isFinite(sensor.webkitCompassHeading)
        ? sensor.webkitCompassHeading
        : sensor.absolute && Number.isFinite(sensor.alpha)
          ? (360 - sensor.alpha + 360) % 360
          : null;
      if (heading !== null) setCompassHeading(heading);
    };
    window.addEventListener('deviceorientationabsolute', updateHeading);
    window.addEventListener('deviceorientation', updateHeading);
    return () => {
      window.removeEventListener('deviceorientationabsolute', updateHeading);
      window.removeEventListener('deviceorientation', updateHeading);
    };
  }, [compassEnabled, page]);

  useEffect(() => {
    if (downloadsHydrated && downloads.some((item) => item.status === 'queued')) processDownloadQueue();
  }, [downloads, downloadsHydrated]);

  useEffect(() => {
    const resumeAfterNetworkRecovery = () => updateDownloads((saved) => saved.map((item) => item.status === 'network-paused' ? { ...item, status: 'queued', error: '' } : item));
    window.addEventListener('online', resumeAfterNetworkRecovery);
    return () => window.removeEventListener('online', resumeAfterNetworkRecovery);
  }, []);

  useEffect(() => {
    const resumeAfterNetwork = () => updateDownloads((items) => items.map((item) => item.status === 'error' ? { ...item, status: 'queued', error: '' } : item));
    window.addEventListener('online', resumeAfterNetwork);
    return () => window.removeEventListener('online', resumeAfterNetwork);
  }, []);

  useEffect(() => () => {
    if (audioObjectUrlRef.current) URL.revokeObjectURL(audioObjectUrlRef.current);
  }, []);

  useEffect(() => {
    if (!pagesData || page !== 'mushaf') return;
    if (pendingSurahRef.current) {
      const targetPage = pageByAyah.get(`${pendingSurahRef.current}:1`);
      if (targetPage) setMushafPage(targetPage);
      pendingSurahRef.current = null;
    }
  }, [page, pagesData, pageByAyah]);

  useEffect(() => {
    if (!pagesData || page !== 'mushaf' || !pendingAyahRef.current) return;
    const targetPage = pageByAyah.get(`${pendingAyahRef.current.surah}:${pendingAyahRef.current.ayah}`);
    if (targetPage) setMushafPage(targetPage);
    pendingAyahRef.current = null;
  }, [page, pagesData, pageByAyah]);

  useEffect(() => {
    if (!pagesData || !legacyMushafBookmarkRef.current) return;
    const oldBookmark = readStored('quran-bookmark', null);
    const bookmarkedPage = oldBookmark && pageByAyah.get(`${oldBookmark.surah}:${oldBookmark.ayah}`);
    if (bookmarkedPage) setMushafPage(bookmarkedPage);
    legacyMushafBookmarkRef.current = false;
  }, [pagesData, pageByAyah]);

  useEffect(() => {
    if (!mushafPageData || !pageAyahs.length) return;
    const lastAyah = pageAyahs[pageAyahs.length - 1];
    setMushafPageInput(String(mushafPage));
    saveStored('mushaf-current-page', mushafPage);
    const lastRead = { surah: lastAyah.surah, ayah: lastAyah.number, page: mushafPage };
    setBookmark(lastRead);
    saveStored('quran-bookmark', lastRead);
  }, [mushafPage, mushafPageData, pageAyahs]);

  useEffect(() => () => {
    if (pageFlipTimerRef.current) window.clearTimeout(pageFlipTimerRef.current);
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!playing || sleepMinutes <= 0) return undefined;
    const timer = window.setTimeout(() => {
      if (native) {
        MediaPlayer.pause().catch((error) => {
          console.error('تعذر إيقاف المشغل الأصلي بعد مؤقّت النوم', error);
          showNotice('تعذر إيقاف الصوت تلقائيًا.');
        });
      } else {
        audio?.pause();
      }
      setPlaying(false);
      setSleepMinutes(0);
      setNotice('انتهى مؤقّت النوم');
    }, sleepMinutes * 60000);
    return () => window.clearTimeout(timer);
  }, [sleepMinutes, playing, native]);

  useEffect(() => () => {
    if (customAdhanUrl?.startsWith('blob:')) URL.revokeObjectURL(customAdhanUrl);
  }, [customAdhanUrl]);

  useEffect(() => {
    const audio = audioRef.current;
    if (native || !audio || !('mediaSession' in navigator) || activeVoice) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: surah?.name || 'تلاوة القرآن الكريم',
      artist: selectedReciter?.name || 'القرآن الكريم',
      album: APP_NAME,
      artwork: [{ src: '/icons/icon.svg', sizes: '512x512', type: 'image/svg+xml' }]
    });
    navigator.mediaSession.setActionHandler('play', () => audio.play().then(() => setPlaying(true)).catch((error) => console.error('تعذر تشغيل التلاوة', error)));
    navigator.mediaSession.setActionHandler('pause', () => { audio.pause(); setPlaying(false); });
    navigator.mediaSession.setActionHandler('previoustrack', () => changeSurah(-1));
    navigator.mediaSession.setActionHandler('nexttrack', () => changeSurah(1));
  }, [activeVoice, native, selectedReciter, selectedSurah]);

  useEffect(() => {
    if (!native) return undefined;
    let active = true;
    let listeners = [];
    Promise.all([
      MediaPlayer.addListener('position', (event) => {
        const time = Math.max(0, Number(event.position) || 0) / 1000;
        const length = Math.max(0, Number(event.duration) || 0) / 1000;
        setCurrentTime(time);
        setDuration(length);
        setPlaying(Boolean(event.playing));
        const context = nativePlaybackRef.current;
        const mediaId = String(event.mediaId || '');
        const match = mediaId.match(/^surah-(\d+)$/);
        if (context?.type === 'quran' && match) {
          const currentSurah = Number(match[1]);
          context.surah = currentSurah;
          setSelectedSurah(currentSurah);
          if (Date.now() - lastAudioSaveRef.current > 3000) {
            const position = { reciterId: context.reciterId, surah: currentSurah, time, speed: playbackSpeedRef.current };
            setAudioBookmark(position);
            saveStored('audio-playback-position', position);
            lastAudioSaveRef.current = Date.now();
          }
        }
      }),
      MediaPlayer.addListener('mediaItem', (event) => {
        const match = String(event.mediaId || '').match(/^surah-(\d+)$/);
        if (!match) return;
        const currentSurah = Number(match[1]);
        if (nativePlaybackRef.current?.type === 'quran') nativePlaybackRef.current.surah = currentSurah;
        setSelectedSurah(currentSurah);
        setCurrentTime(0);
      }),
      MediaPlayer.addListener('ended', () => {
        setPlaying(false);
        setHasAudio(false);
        setActiveVoice('');
        nativePlaybackRef.current = null;
      }),
      MediaPlayer.addListener('error', (event) => {
        const context = nativePlaybackRef.current;
        if (context?.type === 'quran' && !fallbackAudioRef.current) {
          fallbackAudioRef.current = true;
          const currentSurah = context.surah;
          nativePlaybackRef.current = { ...context, fallback: true };
          MediaPlayer.play({
            items: [{
              id: `surah-${currentSurah}`,
              url: `https://cdn.islamic.network/quran/audio-surah/128/ar.alafasy/${currentSurah}.mp3`,
              title: SURAHS[currentSurah - 1]?.name || `سورة ${currentSurah}`,
              artist: 'مشاري العفاسي'
            }],
            index: 0,
            position: 0,
            rate: playbackSpeedRef.current,
            repeat: repeatRef.current
          }).then(() => showNotice('القارئ الأساسي غير متاح؛ بنشغّل التلاوة البديلة من Islamic Network.'))
            .catch((error) => {
              console.error('تعذر تشغيل مصدر التلاوة البديل', error);
              setPlaying(false);
              setHasAudio(false);
              showNotice('مصدر التلاوة غير متاح حاليًا. جرّب الاتصال بالإنترنت.');
            });
          return;
        }
        console.error('خطأ في مشغل Android', event.message);
        setPlaying(false);
        setHasAudio(false);
        showNotice(context?.type === 'adhan' ? 'تعذر تشغيل ملف الأذان على الجهاز.' : 'تعذر تشغيل الملف الصوتي.');
      })
    ]).then((handles) => {
      if (!active) {
        handles.forEach((handle) => handle.remove());
        return;
      }
      listeners = handles;
    }).catch((error) => {
      console.error('تعذر تهيئة مشغل Android', error);
      showNotice('تعذر تهيئة المشغل الأصلي. أغلق التطبيق وافتحه مرة أخرى.');
    });
    return () => {
      active = false;
      listeners.forEach((handle) => handle.remove());
    };
  }, [native]);

  useEffect(() => {
    if (!native || notificationPermission !== 'granted') return;
    scheduleNotifications().catch((error) => {
      console.error('تعذر جدولة الأذان', error);
      setNotice('حصلت مشكلة في جدولة التنبيهات. راجع صلاحيات الإشعارات والمنبّهات الدقيقة.');
    });
  }, [native, notificationPermission, settings, scheduleDate]);

  useEffect(() => {
    if (!native) return undefined;
    const seenIntro = localStorage.getItem('adhan-permission-intro-seen') === 'true';
    refreshAndroidPermissions().then((status) => {
      if (status.notificationPermission !== 'granted' && !seenIntro) setPermissionIntroOpen(true);
    }).catch((error) => console.error('تعذر قراءة صلاحيات الجهاز', error));
    return undefined;
  }, [native]);

  useEffect(() => {
    if (!native) return undefined;
    const onVisible = () => {
      if (document.visibilityState === 'visible' && notificationPermission === 'granted') {
        refreshAndroidPermissions().catch((error) => console.error('تعذر تحديث حالة الصلاحيات', error));
        scheduleNotifications(false).catch((error) => {
          console.error('تعذر تحديث تنبيهات الصلاة عند العودة للتطبيق', error);
          setNotice('تعذر تحديث مواعيد الأذان. افتح إعدادات التنبيهات وحاول مرة أخرى.');
        });
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [native, notificationPermission, settings]);

  useEffect(() => {
    if (!native) return undefined;
    let listener;
    LocalNotifications.addListener('localNotificationActionPerformed', (event) => {
      if (event.notification.extra?.type !== 'adhan') return;
      const file = event.notification.extra?.voice;
      const voice = ADHANS.find((item) => item.file === file) || ADHANS[0];
      setPage('adhan');
      playAdhanRef.current?.(voice);
    }).then((handle) => { listener = handle; }).catch((error) => console.error('تعذر ربط فتح إشعار الأذان', error));
    let receivedListener;
    LocalNotifications.addListener('localNotificationReceived', (event) => {
      if (event.extra?.type === 'next-prayer-event') {
        window.setTimeout(() => scheduleCurrentNextPrayer().catch((error) => console.error('تعذر تحديث الصلاة القادمة', error)), 1500);
      }
    }).then((handle) => { receivedListener = handle; }).catch((error) => console.error('تعذر متابعة إشعارات الصلاة', error));
    return () => {
      listener?.remove();
      receivedListener?.remove();
    };
  }, [native]);

  const setSetting = (key, value) => setSettings((current) => ({ ...current, [key]: value }));

  async function refreshAndroidPermissions() {
    if (!native) return { notificationPermission: 'unknown', exactAlarmPermission: 'unknown' };
    const [notifications, exact] = await Promise.all([
      LocalNotifications.checkPermissions(),
      LocalNotifications.checkExactNotificationSetting()
    ]);
    setNotificationPermission(notifications.display);
    setExactAlarmPermission(exact.exact_alarm);
    const plugin = window.Capacitor?.Plugins?.AdhanSettings;
    if (plugin?.getBatteryStatus) {
      const battery = await plugin.getBatteryStatus();
      setBatteryUnrestricted(Boolean(battery.unrestricted));
    }
    return { notificationPermission: notifications.display, exactAlarmPermission: exact.exact_alarm };
  }

  function showNotice(message) {
    setNotice(message);
    window.setTimeout(() => setNotice(''), 5000);
  }

  function toggleFavorite(kind, id) {
    const key = `${kind}-${id}`;
    setFavorites((current) => {
      const next = current.includes(key) ? current.filter((entry) => entry !== key) : [...current, key];
      saveStored('favorites', next);
      return next;
    });
  }

  function isFavorite(kind, id) {
    return favorites.includes(`${kind}-${id}`);
  }

  async function scheduleNotifications(openSystemSettings = true) {
    const permission = await LocalNotifications.checkPermissions();
    const granted = permission.display === 'granted' ? permission : await LocalNotifications.requestPermissions();
    if (granted.display !== 'granted') {
      showNotice(openSystemSettings ? 'إشعارات الأذان مقفولة. هفتح إعداداتها عشان تسمح بيها.' : 'فعّل إشعارات التطبيق من إعدادات أندرويد عشان الأذان يشتغل.');
      const settingsPlugin = window.Capacitor?.Plugins?.AdhanSettings;
      if (openSystemSettings && settingsPlugin?.openNotificationSettings) await settingsPlugin.openNotificationSettings();
      return;
    }
    const exact = await LocalNotifications.checkExactNotificationSetting();
    if (exact.exact_alarm !== 'granted') {
      showNotice(openSystemSettings ? 'لازم تسمح بالمنبّهات الدقيقة عشان الأذان ييجي في وقته. هفتح الإعداد دلوقتي.' : 'المنبّهات الدقيقة لسه مش مفعّلة؛ فعّلها من إعدادات أندرويد.');
      if (openSystemSettings) await LocalNotifications.changeExactNotificationSetting();
      return;
    }
    await LocalNotifications.createChannel({
      id: 'adhan-silent',
      name: 'تنبيهات الصلاة الصامتة',
      description: 'إشعار بموعد الصلاة بدون صوت',
      importance: 2,
      sound: undefined,
      vibration: false
    });
    await LocalNotifications.createChannel({
      id: 'next-prayer',
      name: 'الصلاة القادمة',
      description: 'تذكير صامت بموعد الصلاة القادمة',
      importance: 2,
      sound: undefined,
      vibration: false
    });
    for (const voice of ADHANS) {
      await LocalNotifications.createChannel({
        id: `adhan-${voice.id}`,
        name: `الأذان - ${voice.name}`,
        description: `تنبيه الصلاة بصوت ${voice.name}`,
        importance: 5,
        sound: voice.id,
        vibration: true
      });
    }
    const pending = await LocalNotifications.getPending();
    const prayerIds = pending.notifications.filter((item) => item.id < 900000000 && item.id !== NEXT_PRAYER_NOTIFICATION_ID);
    if (prayerIds.length) await LocalNotifications.cancel({ notifications: prayerIds });
    const schedule = [];
    const today = new Date();
    const coordinates = new Coordinates(activeLocation.lat, activeLocation.lon);
    const method = prayerCalculationParameters(settings);
    const days = [];
    for (let day = 0; day < 14; day += 1) {
      const date = dateForLocation(today.getTime(), activeLocation, day);
      const calculated = new PrayerTimes(coordinates, date, method);
      days.push({ date, calculated });
    }
    const lastDate = dateForLocation(today.getTime(), activeLocation, 14);
    days.push({ date: lastDate, calculated: new PrayerTimes(coordinates, lastDate, method) });

    for (let day = 0; day < 14; day += 1) {
      const { date, calculated } = days[day];
      PRAYERS.forEach((prayer, index) => {
        const preferences = settings.prayerSettings[prayer.id] || {};
        const at = new Date(calculated[prayer.id].getTime() + Number(preferences.offset || 0) * 60000);
        const voiceId = preferences.voice || (prayer.id === 'fajr' ? settings.fajrVoice : settings.defaultVoice);
        const voice = ADHANS.find((item) => item.id === voiceId) || ADHANS[0];
        if (at <= new Date()) return;
        if (settings.adhanEnabled && preferences.enabled) {
          schedule.push({
            id: (date.getDate() * 10000) + (day * 100) + index + 10,
            title: `حان الآن موعد صلاة ${prayer.name}`,
            body: preferences.silent ? 'حيّ على الصلاة' : `استعد للصلاة — ${settings.city?.name || 'موقعك الحالي'}`,
            schedule: { at, allowWhileIdle: true },
            channelId: preferences.silent ? 'adhan-silent' : `adhan-${voice.id}`,
            sound: preferences.silent ? undefined : voice.id,
            group: PRAYER_NOTIFICATION_GROUP,
            extra: { prayerId: prayer.id, voice: voice.file, type: 'adhan' }
          });
        }
        if (settings.nextPrayerNotification) {
          const following = index === PRAYERS.length - 1 ? PRAYERS[0] : PRAYERS[index + 1];
          const followingDay = index === PRAYERS.length - 1 ? days[day + 1] : days[day];
          const followingTime = new Date(followingDay.calculated[following.id].getTime());
          schedule.push({
            id: 600000000 + (day * 10) + index,
            title: `الصلاة القادمة: ${following.name}`,
            body: `الساعة ${timeText(followingTime, activeLocation.timeZone)}`,
            schedule: { at, allowWhileIdle: true },
            channelId: 'next-prayer',
            ongoing: false,
            group: PRAYER_NOTIFICATION_GROUP,
            extra: { type: 'next-prayer-event', prayerId: following.id }
          });
        }
        const reminderMinutes = Number(settings.prePrayerReminderMinutes || 0);
        const reminderAt = new Date(at.getTime() - reminderMinutes * 60000);
        if (reminderMinutes > 0 && preferences.enabled && reminderAt > new Date()) {
          schedule.push({
            id: 700000000 + (day * 10) + index,
            title: `اقترب موعد صلاة ${prayer.name}`,
            body: `متبقي ${reminderMinutes} دقائق`,
            schedule: { at: reminderAt, allowWhileIdle: true },
            channelId: 'adhan-silent',
            group: PRAYER_NOTIFICATION_GROUP,
            extra: { type: 'pre-prayer', prayerId: prayer.id }
          });
        }
      });
      if (settings.fridayAlKahfReminder && date.getDay() === 5) {
        const at = new Date(date);
        at.setHours(9, 0, 0, 0);
        if (at > new Date()) schedule.push({
          id: 710000000 + day,
          title: 'تذكير يوم الجمعة',
          body: 'لا تنس قراءة سورة الكهف.',
          schedule: { at, allowWhileIdle: true },
          channelId: 'adhan-silent',
          group: PRAYER_NOTIFICATION_GROUP,
          extra: { type: 'friday-kahf' }
        });
      }
      if (settings.morningAzkarReminder) {
        const at = new Date(date);
        at.setHours(6, 30, 0, 0);
        if (at > new Date()) schedule.push({
          id: 720000000 + (day * 2),
          title: 'أذكار الصباح',
          body: 'حان وقت أذكار الصباح.',
          schedule: { at, allowWhileIdle: true },
          channelId: 'adhan-silent',
          group: PRAYER_NOTIFICATION_GROUP,
          extra: { type: 'morning-azkar' }
        });
      }
      if (settings.eveningAzkarReminder) {
        const at = new Date(date);
        at.setHours(17, 0, 0, 0);
        if (at > new Date()) schedule.push({
          id: 720000001 + (day * 2),
          title: 'أذكار المساء',
          body: 'حان وقت أذكار المساء.',
          schedule: { at, allowWhileIdle: true },
          channelId: 'adhan-silent',
          group: PRAYER_NOTIFICATION_GROUP,
          extra: { type: 'evening-azkar' }
        });
      }
    }
    if (schedule.length) await LocalNotifications.schedule({ notifications: schedule });
    await scheduleCurrentNextPrayer();
    const until = new Intl.DateTimeFormat('ar-EG', { dateStyle: 'long', timeZone: activeLocation.timeZone }).format(days[13].date);
    setScheduledUntil(until);
    saveStored('adhan-scheduled-until', until);
    await refreshAndroidPermissions();
  }

  async function scheduleCurrentNextPrayer() {
    const delivered = await LocalNotifications.getDeliveredNotifications();
    const currentNotification = delivered.notifications.filter((item) => item.id === NEXT_PRAYER_NOTIFICATION_ID);
    if (currentNotification.length) {
      await LocalNotifications.removeDeliveredNotifications({ notifications: currentNotification });
    }
    if (!settings.nextPrayerNotification || notificationPermission !== 'granted' || !nextPrayer) return;
    await LocalNotifications.schedule({
      notifications: [{
        id: NEXT_PRAYER_NOTIFICATION_ID,
        title: `الصلاة القادمة: ${nextPrayer.name}`,
        body: `الساعة ${timeText(nextPrayer.time, activeLocation.timeZone)}`,
        channelId: 'next-prayer',
        ongoing: true,
        group: PRAYER_NOTIFICATION_GROUP,
        extra: { type: 'next-prayer-current', prayerId: nextPrayer.id }
      }]
    });
  }

  async function chooseCurrentLocation() {
    try {
      const permission = await Geolocation.requestPermissions();
      if (permission.location !== 'granted' && permission.coarseLocation !== 'granted') throw new Error('لم يتم السماح بالموقع');
      const position = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 15000 });
      setSetting('coordinates', { lat: position.coords.latitude, lon: position.coords.longitude, name: 'موقعي الحالي' });
      showNotice('تم تحديد موقعك وحساب المواقيت محليًا');
    } catch (error) {
      console.error('تعذر تحديد الموقع', error);
      showNotice('مش قادر أحدد موقعك. اختار المدينة يدويًا.');
    }
  }

  async function enableCompass() {
    const orientationApi = window.DeviceOrientationEvent;
    if (!orientationApi) {
      showNotice('جهازك لا يدعم حساس الاتجاه. تقدر تستخدم زاوية القبلة الظاهرة من الشمال.');
      return;
    }
    try {
      if (typeof orientationApi.requestPermission === 'function') {
        const permission = await orientationApi.requestPermission();
        if (permission !== 'granted') throw new Error('لم يتم السماح باستخدام حساس الاتجاه.');
      }
      setCompassHeading(null);
      setCompassEnabled(true);
    } catch (error) {
      console.error('تعذر تفعيل بوصلة القبلة', error);
      showNotice('لم نتمكن من تفعيل البوصلة. اسمح بحساس الاتجاه من إعدادات المتصفح وحاول مرة أخرى.');
    }
  }

  function updatePrayerSettings(prayerId, changes) {
    setSettings((current) => ({
      ...current,
      prayerSettings: { ...current.prayerSettings, [prayerId]: { ...current.prayerSettings[prayerId], ...changes } }
    }));
  }

  function buildSurahUrl(item, number) {
    const available = String(item.surah_list).split(',').map(Number);
    if (!available.includes(number)) throw new Error('السورة غير متاحة لهذا المصحف');
    return `${item.server}${String(number).padStart(3, '0')}.mp3`;
  }

  function makeDownloadItem(reciter, number) {
    const url = buildSurahUrl(reciter.moshaf, number);
    if (!isAllowedAudioUrl(url)) {
      throw new Error('التنزيل متاح فقط للملفات المستضافة على cdn.mp3quran.net.');
    }
    return {
      id: audioDownloadId(reciter.id, number),
      reciterId: String(reciter.id),
      reciterName: reciter.name,
      surah: number,
      url,
      status: 'queued',
      downloadedBytes: 0,
      totalBytes: 0,
      progress: 0,
      error: ''
    };
  }

  function updateDownloads(updater) {
    const updated = typeof updater === 'function' ? updater(downloadsRef.current) : updater;
    downloadsRef.current = updated;
    setDownloads(updated);
    saveStored('quran-downloads', updated);
  }

  async function getAvailableStorageBytes() {
    if (native) {
      const storagePlugin = window.Capacitor?.Plugins?.AppStorage;
      if (!storagePlugin?.getAvailableBytes) throw new Error('تعذر فحص المساحة المتاحة على الجهاز.');
      const result = await storagePlugin.getAvailableBytes();
      const availableBytes = Number(result.availableBytes);
      if (!Number.isFinite(availableBytes) || availableBytes < 0) throw new Error('قيمة المساحة المتاحة غير صالحة.');
      return availableBytes;
    }
    if (!navigator.storage?.estimate) throw new Error('المتصفح لا يدعم فحص مساحة التخزين.');
    const estimate = await navigator.storage.estimate();
    if (!Number.isFinite(estimate.quota) || !Number.isFinite(estimate.usage)) throw new Error('تعذر قراءة مساحة تخزين الموقع.');
    return Math.max(0, estimate.quota - estimate.usage);
  }

  async function estimateDownloadBytes(items) {
    if (!items.length) return 0;
    const indices = [...new Set([0, Math.floor((items.length - 1) / 2), items.length - 1])];
    const samples = await Promise.all(indices.map(async (index) => {
      const response = await fetch(items[index].url, { method: 'HEAD' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const bytes = Number(response.headers.get('content-length'));
      if (!Number.isFinite(bytes) || bytes <= 0) throw new Error('تعذر قراءة حجم ملف الصوت.');
      return bytes;
    }));
    return Math.ceil((samples.reduce((total, bytes) => total + bytes, 0) / samples.length) * items.length);
  }

  async function requestAudioDownloads(items, label) {
    const currentItems = downloadsRef.current;
    const eligible = items.filter((item) => {
      const existing = currentItems.find((saved) => saved.id === item.id);
      return !existing || !['downloaded', 'queued', 'downloading'].includes(existing.status);
    });
    if (!eligible.length) {
      showNotice('السور المطلوبة محمّلة أو موجودة بالفعل في قائمة التنزيل.');
      return;
    }
    try {
      if (!navigator.onLine) throw new Error('اتصل بالإنترنت لبدء التنزيل.');
      const [estimatedBytes, availableBytes] = await Promise.all([
        estimateDownloadBytes(eligible),
        getAvailableStorageBytes()
      ]);
      if (availableBytes < estimatedBytes) {
        showNotice(`المساحة غير كافية. المطلوب تقريبًا ${formatBytes(estimatedBytes)} والمتاح ${formatBytes(availableBytes)}.`);
        return;
      }
      const confirmed = window.confirm(
        `تنزيل ${eligible.length} سورة من ${label}؟\nالحجم التقديري: ${formatBytes(estimatedBytes)} (قد يختلف حسب الملفات).\nالمساحة المتاحة: ${formatBytes(availableBytes)}.\nسيتم الحفظ على هذا الجهاز فقط.`
      );
      if (!confirmed) return;
      updateDownloads((saved) => {
        const byId = new Map(saved.map((item) => [item.id, item]));
        eligible.forEach((item) => {
          const previous = byId.get(item.id);
          byId.set(item.id, { ...item, ...previous, status: 'queued', error: '' });
        });
        return [...byId.values()];
      });
      showNotice('بدأ التنزيل؛ تقدر تتابع التقدم من صفحة التنزيلات.');
      processDownloadQueue();
    } catch (error) {
      console.error('تعذر تقدير التنزيل أو فحص المساحة', error);
      showNotice(`مش قادر أتحقق من الحجم أو المساحة دلوقتي. ${error.message || 'اتأكد من اتصالك وحاول تاني.'}`);
    }
  }

  function webPartRequest(item, offset) {
    const url = new URL(item.url);
    url.searchParams.set('__quran_download_part', item.id);
    url.searchParams.set('__quran_download_offset', String(offset));
    return new Request(url.toString());
  }

  async function listWebDownloadParts(item, cache) {
    const requests = (await cache.keys()).filter((request) => new URL(request.url).searchParams.get('__quran_download_part') === item.id);
    const parts = await Promise.all(requests.map(async (request) => {
      const response = await cache.match(request);
      if (!response) return null;
      return {
        request,
        offset: Number(new URL(request.url).searchParams.get('__quran_download_offset')),
        blob: await response.blob()
      };
    }));
    return parts.filter(Boolean).sort((first, second) => first.offset - second.offset);
  }

  async function removeWebDownloadParts(item, cache) {
    const parts = await listWebDownloadParts(item, cache);
    await Promise.all(parts.map((part) => cache.delete(part.request)));
  }

  async function listNativeDownloadFiles() {
    try {
      const result = await Filesystem.readdir({ path: DOWNLOAD_DIRECTORY, directory: Directory.Data });
      return result.files;
    } catch (error) {
      const message = String(error?.message || error).toLowerCase();
      if (message.includes('does not exist') || message.includes('not found') || message.includes('no such file')) return [];
      throw error;
    }
  }

  async function clearPartialDownload(item) {
    if (native) {
      const files = await listNativeDownloadFiles();
      const partialPath = audioFilePath(item, 'part');
      if (files.some((file) => file.name === `${item.id}.part`)) {
        await Filesystem.deleteFile({ path: partialPath, directory: Directory.Data });
      }
      return;
    }
    const cache = await caches.open(WEB_DOWNLOAD_CACHE);
    await removeWebDownloadParts(item, cache);
  }

  async function finalizeAudioDownload(item, totalBytes, cache) {
    if (native) {
      const partialPath = audioFilePath(item, 'part');
      const finalPath = audioFilePath(item, 'mp3');
      await Filesystem.rename({ from: partialPath, to: finalPath, directory: Directory.Data });
      return { bytes: totalBytes, filePath: finalPath };
    }
    const parts = await listWebDownloadParts(item, cache);
    const blobs = parts.map((part) => part.blob);
    const blob = new Blob(blobs, { type: 'audio/mpeg' });
    if (!blob.size || (totalBytes > 0 && blob.size !== totalBytes)) throw new Error('ملف الصوت لم يكتمل؛ أعد المحاولة لاستكماله.');
    await cache.put(item.url, new Response(blob, { headers: { 'Content-Type': 'audio/mpeg' } }));
    await removeWebDownloadParts(item, cache);
    return { bytes: blob.size, filePath: '' };
  }

  async function downloadAudioItem(item, signal, reportProgress) {
    if (!isAllowedAudioUrl(item.url)) throw new Error('رابط التنزيل غير مسموح.');
    let cache = null;
    let offset = 0;
    let totalBytes = Number(item.totalBytes) || 0;
    let hasNativePartial = false;
    let nativeFiles = [];
    if (native) {
      nativeFiles = await listNativeDownloadFiles();
      const finalFile = nativeFiles.find((file) => file.name === `${item.id}.mp3`);
      if (finalFile) return { bytes: finalFile.size, totalBytes: finalFile.size, filePath: audioFilePath(item, 'mp3') };
      const partialFile = nativeFiles.find((file) => file.name === `${item.id}.part`);
      offset = partialFile?.size || 0;
      hasNativePartial = Boolean(partialFile);
    } else {
      if (!('caches' in window)) throw new Error('التخزين دون إنترنت غير متاح في هذا المتصفح.');
      cache = await caches.open(WEB_DOWNLOAD_CACHE);
      const existing = await cache.match(item.url);
      if (existing) {
        const blob = await existing.blob();
        return { bytes: blob.size, totalBytes: blob.size, filePath: '' };
      }
      let parts = await listWebDownloadParts(item, cache);
      let expectedOffset = 0;
      for (const part of parts) {
        if (part.offset !== expectedOffset) {
          await removeWebDownloadParts(item, cache);
          parts = [];
          expectedOffset = 0;
          break;
        }
        expectedOffset += part.blob.size;
      }
      offset = expectedOffset;
    }

    let response = await fetch(item.url, {
      signal,
      headers: offset > 0 ? { Range: `bytes=${offset}-` } : undefined
    });
    if (response.status === 416) {
      const range = response.headers.get('content-range') || '';
      const remoteSize = Number(range.match(/\/(\d+)$/)?.[1]) || totalBytes;
      if (offset > 0 && remoteSize === offset) return { ...(await finalizeAudioDownload(item, remoteSize, cache)), totalBytes: remoteSize };
      await clearPartialDownload(item);
      offset = 0;
      hasNativePartial = false;
      response = await fetch(item.url, { signal });
    } else if (offset > 0 && response.status !== 206) {
      await clearPartialDownload(item);
      offset = 0;
      hasNativePartial = false;
    }
    if (!response.ok && response.status !== 206) throw new Error(`HTTP ${response.status}`);
    const contentRange = response.headers.get('content-range') || '';
    const rangeTotal = Number(contentRange.match(/\/(\d+)$/)?.[1]);
    const responseLength = Number(response.headers.get('content-length'));
    totalBytes = rangeTotal || (responseLength > 0 ? responseLength + offset : totalBytes);
    let committedBytes = offset;
    let pendingBytes = 0;
    let pendingChunks = [];
    let lastProgressUpdate = 0;
    const commitChunk = async (chunk) => {
      if (!chunk.byteLength) return;
      if (native) {
        const data = arrayBufferToBase64(chunk);
        const path = audioFilePath(item, 'part');
        if (hasNativePartial) await Filesystem.appendFile({ path, data, directory: Directory.Data });
        else {
          await Filesystem.writeFile({ path, data, directory: Directory.Data, recursive: true });
          hasNativePartial = true;
        }
      } else {
        await cache.put(webPartRequest(item, committedBytes), new Response(chunk, { headers: { 'Content-Type': 'audio/mpeg' } }));
      }
      committedBytes += chunk.byteLength;
    };
    const flushPending = async () => {
      if (!pendingBytes) return;
      const merged = new Uint8Array(pendingBytes);
      let cursor = 0;
      pendingChunks.forEach((chunk) => { merged.set(chunk, cursor); cursor += chunk.byteLength; });
      pendingChunks = [];
      pendingBytes = 0;
      await commitChunk(merged);
    };
    const reader = response.body?.getReader();
    if (reader) {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        pendingChunks.push(value);
        pendingBytes += value.byteLength;
        if (pendingBytes >= 1024 * 1024) await flushPending();
        if (Date.now() - lastProgressUpdate > 500) {
          reportProgress(committedBytes + pendingBytes, totalBytes);
          lastProgressUpdate = Date.now();
        }
      }
      await flushPending();
    } else {
      const buffer = new Uint8Array(await response.arrayBuffer());
      for (let cursor = 0; cursor < buffer.length; cursor += 1024 * 1024) {
        await commitChunk(buffer.subarray(cursor, Math.min(cursor + 1024 * 1024, buffer.length)));
        reportProgress(committedBytes, totalBytes);
      }
    }
    if (!committedBytes) throw new Error('ملف الصوت فارغ.');
    const result = await finalizeAudioDownload(item, totalBytes || committedBytes, cache);
    return { ...result, bytes: result.bytes || committedBytes, totalBytes: totalBytes || committedBytes };
  }

  async function processDownloadQueue() {
    if (downloadWorkerRef.current) return;
    downloadWorkerRef.current = true;
    try {
      while (true) {
        const item = downloadsRef.current.find((entry) => entry.status === 'queued');
        if (!item) break;
        const controller = new AbortController();
        activeDownloadRef.current = { id: item.id, controller };
        updateDownloads((saved) => saved.map((entry) => entry.id === item.id ? { ...entry, status: 'downloading', error: '' } : entry));
        let lastSavedProgress = 0;
        try {
          const result = await downloadAudioItem(item, controller.signal, (bytes, total) => {
            if (Date.now() - lastSavedProgress < 700 && bytes < total) return;
            lastSavedProgress = Date.now();
            updateDownloads((saved) => saved.map((entry) => entry.id === item.id ? {
              ...entry,
              downloadedBytes: bytes,
              totalBytes: total || entry.totalBytes,
              progress: total ? Math.min(100, Math.floor((bytes / total) * 100)) : 0
            } : entry));
          });
          updateDownloads((saved) => saved.map((entry) => entry.id === item.id ? {
            ...entry,
            status: 'downloaded',
            downloadedBytes: result.bytes,
            totalBytes: result.totalBytes,
            progress: 100,
            filePath: result.filePath,
            error: ''
          } : entry));
        } catch (error) {
          if (!controller.signal.aborted) {
            console.error(`تعذر تنزيل سورة ${item.surah}`, error);
            const networkLost = !navigator.onLine || error instanceof TypeError;
            updateDownloads((saved) => saved.map((entry) => entry.id === item.id ? {
              ...entry,
              status: networkLost ? 'network-paused' : 'error',
              error: networkLost ? 'انقطع الاتصال؛ سيُستأنف التنزيل تلقائيًا عند عودته.' : 'فشل التنزيل؛ سيُحتفظ بالجزء الذي تم تنزيله.'
            } : entry));
            showNotice(networkLost ? `انقطع الاتصال أثناء تنزيل سورة ${item.surah}؛ سيُستأنف تلقائيًا عند عودته.` : `تعذر تنزيل سورة ${item.surah}. راجع اتصال الإنترنت أو اضغط استئناف.`);
          } else {
            updateDownloads((saved) => saved.map((entry) => entry.id === item.id ? { ...entry, status: 'paused', error: '' } : entry));
          }
        } finally {
          activeDownloadRef.current = null;
        }
      }
    } finally {
      downloadWorkerRef.current = false;
      if (downloadsRef.current.some((item) => item.status === 'queued')) window.setTimeout(() => processDownloadQueue(), 0);
    }
  }

  function pauseAudioDownload(id) {
    const active = activeDownloadRef.current;
    if (active?.id === id) active.controller.abort();
    else updateDownloads((saved) => saved.map((item) => item.id === id && ['queued', 'network-paused'].includes(item.status) ? { ...item, status: 'paused' } : item));
  }

  function resumeAudioDownload(id) {
    updateDownloads((saved) => saved.map((item) => item.id === id && ['paused', 'error', 'network-paused'].includes(item.status) ? { ...item, status: 'queued', error: '' } : item));
    processDownloadQueue();
  }

  async function removeAudioDownload(id) {
    const item = downloadsRef.current.find((entry) => entry.id === id);
    if (!item) return;
    if (activeDownloadRef.current?.id === id) activeDownloadRef.current.controller.abort();
    try {
      await clearPartialDownload(item);
      if (native) {
        const files = await listNativeDownloadFiles();
        if (files.some((file) => file.name === `${item.id}.mp3`)) await Filesystem.deleteFile({ path: audioFilePath(item, 'mp3'), directory: Directory.Data });
      } else {
        const cache = await caches.open(WEB_DOWNLOAD_CACHE);
        await cache.delete(item.url);
      }
      updateDownloads((saved) => saved.filter((entry) => entry.id !== id));
    } catch (error) {
      console.error('تعذر حذف ملف التلاوة', error);
      showNotice('تعذر حذف الملف من مساحة التخزين.');
    }
  }

  async function resolveDownloadedAudio(item) {
    if (native) {
      const result = await Filesystem.getUri({ path: item.filePath || audioFilePath(item, 'mp3'), directory: Directory.Data });
      return Capacitor.convertFileSrc(result.uri);
    }
    const cache = await caches.open(WEB_DOWNLOAD_CACHE);
    const response = await cache.match(item.url);
    if (!response) throw new Error('الملف المحمّل غير موجود في ذاكرة الموقع.');
    const objectUrl = URL.createObjectURL(await response.blob());
    if (audioObjectUrlRef.current) URL.revokeObjectURL(audioObjectUrlRef.current);
    audioObjectUrlRef.current = objectUrl;
    return objectUrl;
  }

  async function resolveNativeDownloadedAudio(item) {
    const result = await Filesystem.getUri({ path: item.filePath || audioFilePath(item, 'mp3'), directory: Directory.Data });
    return result.uri;
  }

  function releaseAudioObjectUrl() {
    if (!audioObjectUrlRef.current) return;
    URL.revokeObjectURL(audioObjectUrlRef.current);
    audioObjectUrlRef.current = null;
  }

  async function playSurah(number, reciter = selectedReciter, queue = null) {
    const item = reciter?.moshaf;
    if (!item) {
      showNotice('اختار قارئًا من قائمة القراء الأول');
      return;
    }
    try {
      const list = queue || String(item.surah_list).split(',').map(Number);
      const url = buildSurahUrl(item, number);
      const localDownload = downloadsRef.current.find((entry) => entry.id === audioDownloadId(reciter.id, number) && entry.status === 'downloaded');
      const playbackUrl = localDownload
        ? native ? await resolveNativeDownloadedAudio(localDownload) : await resolveDownloadedAudio(localDownload)
        : url;
      if (!localDownload || native) releaseAudioObjectUrl();
      setSelectedReciter(reciter);
      setSelectedSurah(number);
      setSurahQueue(list);
      setActiveVoice('');
      fallbackAudioRef.current = false;
      pendingAudioPositionRef.current = String(audioBookmark?.reciterId) === String(reciter.id) && audioBookmark?.surah === number ? Number(audioBookmark.time || 0) : 0;
      setCurrentTime(0);
      if (native) {
        const mediaItems = await Promise.all(list.map(async (surahNumber) => {
          const saved = downloadsRef.current.find((entry) => entry.id === audioDownloadId(reciter.id, surahNumber) && entry.status === 'downloaded');
          const mediaUrl = saved ? await resolveNativeDownloadedAudio(saved) : buildSurahUrl(item, surahNumber);
          return {
            id: `surah-${surahNumber}`,
            url: mediaUrl,
            title: SURAHS[surahNumber - 1]?.name || `سورة ${surahNumber}`,
            artist: reciter.name
          };
        }));
        setHasAudio(true);
        nativePlaybackRef.current = { type: 'quran', reciterId: String(reciter.id), surah: number };
        await MediaPlayer.play({
          items: mediaItems,
          index: list.indexOf(number),
          position: pendingAudioPositionRef.current * 1000,
          rate: speed,
          repeat
        });
        setPlaying(true);
      } else if (audioRef.current) {
        setHasAudio(true);
        audioRef.current.src = playbackUrl;
        audioRef.current.playbackRate = speed;
        await audioRef.current.play();
        setPlaying(true);
      }
    } catch (error) {
      console.error('تعذر تشغيل التلاوة', error);
      showNotice('تعذر تشغيل هذا الملف حاليًا. جرّب قارئًا أو سورة أخرى.');
    }
  }

  async function playAdhan(voice) {
    try {
      releaseAudioObjectUrl();
      setActiveVoice(voice.id);
      setPlaying(false);
      if (native) {
        nativePlaybackRef.current = { type: 'adhan' };
        setHasAudio(true);
        await MediaPlayer.play({
          items: [{
            id: `adhan-${voice.id}`,
            url: `asset:///public/adhans/${voice.file}`,
            title: 'الأذان',
            artist: voice.name
          }],
          index: 0,
          position: 0,
          rate: 1,
          repeat
        });
        setPlaying(true);
      } else if (audioRef.current) {
        setHasAudio(true);
        audioRef.current.src = `/adhans/${voice.file}`;
        audioRef.current.currentTime = 0;
        await audioRef.current.play();
        setPlaying(true);
      }
    } catch (error) {
      console.error('تعذر تشغيل ملف الأذان', error);
      setHasAudio(false);
      nativePlaybackRef.current = null;
      showNotice('تعذر تشغيل ملف الأذان. افحص اتصالك أو جرّب ملفًا آخر.');
    }
  }
  playAdhanRef.current = playAdhan;

  async function handleCustomAdhanFile(file) {
    try {
      releaseAudioObjectUrl();
      setActiveVoice('custom');
      if (native) {
        const extension = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'audio';
        const path = `custom-adhans/${Date.now()}.${extension}`;
        const data = arrayBufferToBase64(new Uint8Array(await file.arrayBuffer()));
        await Filesystem.writeFile({ path, data, directory: Directory.Data, recursive: true });
        const result = await Filesystem.getUri({ path, directory: Directory.Data });
        nativePlaybackRef.current = { type: 'adhan' };
        setCustomAdhanUrl('native-file');
        setHasAudio(true);
        await MediaPlayer.play({
          items: [{ id: 'adhan-custom', url: result.uri, title: 'الأذان', artist: 'ملفك الخاص' }],
          index: 0,
          position: 0,
          rate: 1,
          repeat
        });
        setPlaying(true);
      } else {
        const url = URL.createObjectURL(file);
        setCustomAdhanUrl(url);
        if (audioRef.current) {
          audioRef.current.src = url;
          await audioRef.current.play();
          setPlaying(true);
        }
      }
    } catch (error) {
      console.error('تعذر تشغيل ملف الأذان المختار', error);
      setHasAudio(false);
      showNotice('تعذر حفظ أو تشغيل ملف الأذان المختار.');
    }
  }

  async function seekPlayback(seconds) {
    const time = Math.max(0, Number(seconds) || 0);
    setCurrentTime(time);
    try {
      if (native) await MediaPlayer.seek({ position: Math.floor(time * 1000) });
      else if (audioRef.current) audioRef.current.currentTime = time;
    } catch (error) {
      console.error('تعذر تغيير موضع التلاوة', error);
      showNotice('تعذر تقديم أو تأخير الصوت.');
    }
  }

  function setPlaybackRate(rate) {
    setSpeed(rate);
    if (native) {
      MediaPlayer.setRate({ rate }).catch((error) => {
        console.error('تعذر تغيير سرعة المشغل الأصلي', error);
        showNotice('تعذر تغيير سرعة التشغيل.');
      });
    } else if (audioRef.current) {
      audioRef.current.playbackRate = rate;
    }
  }

  function changeTheme(nextTheme) {
    if (nextTheme === theme) return;
    if (typeof document.startViewTransition === 'function') {
      document.startViewTransition(() => setTheme(nextTheme));
    } else {
      setTheme(nextTheme);
    }
  }

  function toggleRepeat() {
    setRepeat((enabled) => {
      const next = !enabled;
      if (native) {
        MediaPlayer.setRepeat({ enabled: next }).catch((error) => {
          console.error('تعذر تغيير التكرار في المشغل الأصلي', error);
          showNotice('تعذر تغيير إعداد التكرار.');
        });
      }
      return next;
    });
  }

  function stopPlayback() {
    if (native) {
      MediaPlayer.stop().catch((error) => {
        console.error('تعذر إيقاف المشغل الأصلي', error);
        showNotice('تعذر إيقاف الصوت.');
      });
    } else {
      audioRef.current?.pause();
    }
    setPlaying(false);
    setHasAudio(false);
    setActiveVoice('');
    nativePlaybackRef.current = null;
  }

  useEffect(() => {
    if (!native || !settings.adhanEnabled || document.visibilityState !== 'visible') return;
    const duePrayer = prayerRows.find((prayer) => {
      const elapsed = now - prayer.time.getTime();
      return elapsed >= 0 && elapsed < 10000 && !playedPrayerTimesRef.current.has(prayer.time.getTime());
    });
    if (!duePrayer) return;
    const preferences = settings.prayerSettings[duePrayer.id] || {};
    if (!preferences.enabled || preferences.silent) return;
    playedPrayerTimesRef.current.add(duePrayer.time.getTime());
    const voiceId = preferences.voice || (duePrayer.id === 'fajr' ? settings.fajrVoice : settings.defaultVoice);
    playAdhan(ADHANS.find((voice) => voice.id === voiceId) || ADHANS[0]);
  }, [native, now, prayerRows, settings]);

  async function changeSurah(direction) {
    const list = surahQueue.length ? surahQueue : String(selectedMoshaf?.surah_list || '').split(',').map(Number);
    if (!list.length) return;
    const currentIndex = list.indexOf(selectedSurah);
    const next = list[(currentIndex + direction + list.length) % list.length];
    await playSurah(next, selectedReciter, list);
  }

  function handleAudioEnded() {
    if (activeVoice) {
      if (repeat && audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch((error) => console.error('تعذر إعادة التشغيل', error));
        return;
      }
      setPlaying(false);
      setActiveVoice('');
      setHasAudio(false);
      return;
    }
    if (repeat) {
      playSurah(selectedSurah, selectedReciter, surahQueue);
      return;
    }
    changeSurah(1);
  }

  function handleAudioError() {
    if (activeVoice || fallbackAudioRef.current || !selectedSurah) {
      setPlaying(false);
      setHasAudio(false);
      if (activeVoice) showNotice('ملف الصوت مش متاح على الجهاز. اتأكد إن ملف الأذان موجود.');
      return;
    }
    fallbackAudioRef.current = true;
    const audio = audioRef.current;
    if (!audio) return;
    audio.src = `https://cdn.islamic.network/quran/audio-surah/128/ar.alafasy/${selectedSurah}.mp3`;
    audio.play().then(() => {
      setPlaying(true);
      showNotice('القارئ الأساسي غير متاح؛ بنشغّل التلاوة البديلة من Islamic Network.');
    }).catch((error) => {
      console.error('تعذر تشغيل مصدر التلاوة البديل', error);
      setPlaying(false);
      setHasAudio(false);
      showNotice('مصدر التلاوة غير متاح حاليًا. جرّب الاتصال بالإنترنت.');
    });
  }

  async function togglePlayback() {
    if (native) {
      try {
        if (playing) await MediaPlayer.pause();
        else await MediaPlayer.resume();
        setPlaying(!playing);
      } catch (error) {
        console.error('تعذر تغيير حالة المشغل الأصلي', error);
        showNotice('تعذر تشغيل الصوت أو إيقافه مؤقتًا.');
      }
      return;
    }
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      try {
        await audio.play();
        setPlaying(true);
      } catch (error) {
        console.error('تعذر تشغيل الصوت', error);
        showNotice('تعذر تشغيل الصوت. جرّب الضغط على تشغيل مرة أخرى.');
      }
    } else {
      audio.pause();
      setPlaying(false);
    }
  }

  async function installSite() {
    if (installPrompt) {
      const result = await installPrompt.prompt();
      if (result?.outcome === 'accepted') setAppInstalled(true);
      setInstallPrompt(null);
    } else {
      showNotice('من قائمة المتصفح اختار «إضافة إلى الشاشة الرئيسية» لتثبيت الموقع.');
    }
  }

  async function installAvailableApkUpdate() {
    if (!availableApkUpdate || apkUpdateDownloading) return;
    setApkUpdateDownloading(true);
    setApkUpdateProgress(0);
    setApkInstallPermissionRequired(false);
    try {
      if (apkUpdateDownloadedTag !== availableApkUpdate.tag) {
        await ApkInstaller.downloadApk({ url: availableApkUpdate.url });
        setApkUpdateDownloadedTag(availableApkUpdate.tag);
      }
      const result = await ApkInstaller.installDownloadedApk();
      if (result.permissionRequired) {
        setApkInstallPermissionRequired(true);
        showNotice('فعّل «السماح بتثبيت تطبيقات غير معروفة» للتطبيق من الشاشة التي فتحت، ثم ارجع واضغط تثبيت التحديث مرة تانية.');
      }
    } catch (error) {
      console.error('تعذر تنزيل أو بدء تثبيت تحديث Android', error);
      showNotice(error.message || 'تعذر تنزيل التحديث. اتأكد من اتصال الإنترنت وحاول تاني.');
    } finally {
      setApkUpdateDownloading(false);
    }
  }

  async function scheduleTestAdhan() {
    if (!native) {
      showNotice('تنبيه الأذان في الخلفية متاح في تطبيق Android فقط.');
      return;
    }
    try {
      const voice = ADHANS.find((item) => item.id === settings.defaultVoice) || ADHANS[0];
      await LocalNotifications.schedule({
        notifications: [{
          id: 990000001,
          title: 'تجربة الأذان',
          body: 'ده تنبيه تجريبي بعد دقيقة.',
          schedule: { at: new Date(Date.now() + 60000), allowWhileIdle: true },
          channelId: `adhan-${voice.id}`,
          sound: voice.id,
          group: PRAYER_NOTIFICATION_GROUP,
          extra: { prayerId: 'test', voice: voice.file, type: 'adhan' }
        }]
      });
      showNotice('اتحدد اختبار الأذان، هيظهر بعد دقيقة.');
    } catch (error) {
      console.error('تعذر جدولة اختبار الأذان', error);
      showNotice('تعذر جدولة الاختبار. راجع صلاحيات الإشعارات والمنبّهات الدقيقة.');
    }
  }

  async function requestNotificationPermission() {
    try {
      const result = await LocalNotifications.requestPermissions();
      localStorage.setItem('adhan-permission-intro-seen', 'true');
      setPermissionIntroOpen(false);
      await refreshAndroidPermissions();
      if (result.display === 'granted') await scheduleNotifications(false);
      else showNotice('تقدر تسمح بالإشعارات من إعدادات التطبيق في أي وقت.');
    } catch (error) {
      console.error('تعذر طلب صلاحية الإشعارات', error);
      showNotice('تعذر طلب صلاحية الإشعارات من أندرويد.');
    }
  }

  function dismissPermissionIntro() {
    localStorage.setItem('adhan-permission-intro-seen', 'true');
    setPermissionIntroOpen(false);
  }

  async function requestExactAlarmPermission() {
    try {
      const result = await LocalNotifications.changeExactNotificationSetting();
      await refreshAndroidPermissions();
      if (result.exact_alarm === 'granted') await scheduleNotifications(false);
    } catch (error) {
      console.error('تعذر فتح إعداد المنبّهات الدقيقة', error);
      showNotice('افتح إعدادات التطبيق واسمح بالمنبّهات الدقيقة.');
    }
  }

  async function requestBatterySettings() {
    try {
      const plugin = window.Capacitor?.Plugins?.AdhanSettings;
      if (plugin?.openBatterySettings) await plugin.openBatterySettings();
      else showNotice('افتح معلومات التطبيق ← البطارية ← غير مقيّد.');
    } catch (error) {
      console.error('تعذر فتح إعداد البطارية', error);
      showNotice('افتح معلومات التطبيق ← البطارية ← غير مقيّد.');
    }
  }

  function openSurah(number) {
    setSelectedSurah(number);
    setPage('surahs');
  }

  function pickReciter(reciter) {
    setSelectedReciter(reciter);
    setPage('surahs');
  }

  function remainingCountdown() {
    if (!nextPrayer) return '--:--:--';
    const milliseconds = Math.max(0, nextPrayer.time.getTime() - now);
    const hours = Math.floor(milliseconds / 3600000);
    const minutes = Math.floor((milliseconds % 3600000) / 60000);
    const seconds = Math.floor((milliseconds % 60000) / 1000);
    return [hours, minutes, seconds].map((part) => String(part).padStart(2, '0')).join(':');
  }

  const visibleReciters = useMemo(() => {
    if (reciterTab === 'riwayat') return riwayat.filter((entry) => normalizeArabic(entry.reciter.name).includes(normalizeArabic(reciterSearch)));
    return hafsReciters.filter((entry) => {
      const matchesSearch = normalizeArabic(entry.name).includes(normalizeArabic(reciterSearch));
      const matchesLetter = !activeLetter || entry.letter === activeLetter || entry.name.startsWith(activeLetter);
      return matchesSearch && matchesLetter;
    });
  }, [activeLetter, hafsReciters, reciterSearch, reciterTab, riwayat]);

  const foundVerses = useMemo(() => {
    if (!quranSearch.trim() || !quran) return [];
    const query = normalizeArabic(quranSearch);
    const results = [];
    quran.surahs.forEach((item, surahIndex) => item.ayahs.forEach((ayah, ayahIndex) => {
      if (normalizeArabic(ayah.text).includes(query) && results.length < 60) {
        const surah = surahIndex + 1;
        const ayahNumber = ayahIndex + 1;
        results.push({ surah, ayah: ayahNumber, page: pageByAyah.get(`${surah}:${ayahNumber}`), text: ayah.text });
      }
    }));
    return results;
  }, [pageByAyah, quran, quranSearch]);

  function navigateMushafPage(target, direction) {
    const nextPage = Math.min(604, Math.max(1, Number(target) || 1));
    if (nextPage === mushafPage) {
      setMushafPageInput(String(nextPage));
      return;
    }
    if (pageFlipTimerRef.current) window.clearTimeout(pageFlipTimerRef.current);
    setPageFlip(direction);
    setMushafPage(nextPage);
    pageFlipTimerRef.current = window.setTimeout(() => setPageFlip(''), 380);
  }

  function openSurahInMushaf(number) {
    if (pagesData) {
      const targetPage = pageByAyah.get(`${number}:1`);
      if (targetPage) navigateMushafPage(targetPage, targetPage < mushafPage ? 'previous' : 'next');
    } else {
      pendingSurahRef.current = number;
    }
    setPage('mushaf');
  }

  function openAyahInMushaf(ayah) {
    const readingPosition = { surah: ayah.surah, ayah: ayah.number };
    setBookmark(readingPosition);
    saveStored('quran-bookmark', readingPosition);
    pendingSurahRef.current = null;
    if (pagesData) {
      const targetPage = pageByAyah.get(`${ayah.surah}:${ayah.number}`);
      if (targetPage) navigateMushafPage(targetPage, targetPage < mushafPage ? 'previous' : 'next');
    } else {
      pendingAyahRef.current = readingPosition;
    }
    setPage('mushaf');
  }

  async function shareAyahAsImage(ayah) {
    if (!ayah?.text || !ayah.surah || !ayah.number) {
      showNotice('الآية غير متاحة للمشاركة حاليًا.');
      return;
    }
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1080;
      canvas.height = 1500;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Canvas غير متاح لإنشاء صورة الآية.');
      const styles = getComputedStyle(document.documentElement);
      const background = styles.getPropertyValue('--background').trim() || '#071d19';
      const surface = styles.getPropertyValue('--surface').trim() || '#0e2923';
      const accent = styles.getPropertyValue('--accent').trim() || '#d7b86a';
      const textColor = styles.getPropertyValue('--text').trim() || '#f3efe3';
      const gradient = context.createLinearGradient(0, 0, canvas.width, canvas.height);
      gradient.addColorStop(0, background);
      gradient.addColorStop(1, surface);
      context.fillStyle = gradient;
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.strokeStyle = accent;
      context.lineWidth = 3;
      context.strokeRect(34, 34, canvas.width - 68, canvas.height - 68);
      context.textAlign = 'center';
      context.direction = 'rtl';
      context.fillStyle = accent;
      context.font = '700 40px Cairo, sans-serif';
      context.fillText(APP_NAME, canvas.width / 2, 150);
      context.font = '28px Cairo, sans-serif';
      context.fillText('آية من القرآن الكريم', canvas.width / 2, 222);

      let fontSize = 58;
      let lines = [];
      const makeLines = () => {
        context.font = `${fontSize}px Amiri, serif`;
        const words = ayah.text.split(/\s+/);
        const result = [];
        let line = '';
        words.forEach((word) => {
          const candidate = line ? `${line} ${word}` : word;
          if (line && context.measureText(candidate).width > 900) {
            result.push(line);
            line = word;
          } else {
            line = candidate;
          }
        });
        if (line) result.push(line);
        return result;
      };
      lines = makeLines();
      while (lines.length * fontSize * 1.65 > 760 && fontSize > 32) {
        fontSize -= 2;
        lines = makeLines();
      }
      context.fillStyle = textColor;
      context.font = `${fontSize}px Amiri, serif`;
      context.textBaseline = 'middle';
      const lineHeight = fontSize * 1.65;
      const firstLineY = 720 - ((lines.length - 1) * lineHeight) / 2;
      lines.forEach((line, index) => context.fillText(line, canvas.width / 2, firstLineY + index * lineHeight, 940));
      context.textBaseline = 'alphabetic';
      context.fillStyle = accent;
      context.font = '700 34px Cairo, sans-serif';
      context.fillText(`${SURAHS[ayah.surah - 1]?.name || `سورة ${ayah.surah}`} · الآية ${ayah.number}`, canvas.width / 2, 1235);
      context.fillStyle = textColor;
      context.font = '24px Cairo, sans-serif';
      context.fillText('Quran text: Tanzil Project (tanzil.net)', canvas.width / 2, 1320);

      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('تعذر إنشاء ملف صورة الآية.');
      const filename = `آية-${ayah.surah}-${ayah.number}.png`;
      const file = new File([blob], filename, { type: 'image/png' });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'آية من القرآن الكريم' });
      } else {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        showNotice('اتحفظت صورة الآية على جهازك.');
      }
    } catch (error) {
      if (error.name === 'AbortError') return;
      console.error('تعذر مشاركة صورة الآية', error);
      showNotice('تعذر إنشاء صورة الآية أو مشاركتها.');
    }
  }

  function jumpToJuz(number) {
    const start = pagesData?.juzStarts[number - 1];
    const targetPage = start && pageByAyah.get(`${start[0]}:${start[1]}`);
    if (targetPage) navigateMushafPage(targetPage, targetPage < mushafPage ? 'previous' : 'next');
  }

  function Header() {
    return (
      <header className="topbar">
        <button className="brand-button" onClick={() => setPage('home')} aria-label="الرئيسية">
          <Logo small />
          <span><b>{APP_NAME}</b><small>رفيق يومك مع القرآن</small></span>
        </button>
        <div className="header-actions">
          <button className="icon-button" onClick={() => setSettingsOpen(true)} aria-label="الإعدادات">⚙</button>
          {!appInstalled && <button className="install-small" onClick={installSite}>تثبيت التطبيق</button>}
        </div>
      </header>
    );
  }

  function PrayerStrip() {
    const nextIndex = prayerRows.findIndex((item) => item.time > now);
    const previousPrayerTime = nextIndex > 0
      ? prayerRows[nextIndex - 1]?.time.getTime()
      : prayerRows[prayerRows.length - 1]?.time.getTime() - 86400000;
    const nextPrayerTime = nextPrayer?.time.getTime();
    const interval = nextPrayerTime - previousPrayerTime;
    const progress = interval > 0 ? Math.max(0, Math.min(1, (now - previousPrayerTime) / interval)) : 0;
    const countdownAngle = `${Math.round(progress * 360)}deg`;
    return (
      <section className="prayer-strip">
        <div className="prayer-strip-heading">
          <span className="eyebrow">مواقيت الصلاة · {settings.coordinates?.name || settings.city?.name}</span>
          <button className="text-button" onClick={() => setPage('prayer')}>كل المواقيت ←</button>
        </div>
        <div className="prayer-times">
          {prayerRows.map((item) => <button key={item.id} className={`prayer-time${nextPrayer?.id === item.id ? ' next-prayer' : ''}`} onClick={() => setPage('prayer')}>
            <span>{item.name}</span><b>{timeText(item.time, activeLocation.timeZone)}</b>
          </button>)}
        </div>
        <div className="countdown-row">
          <span>الصلاة القادمة: <b>{nextPrayer?.name || '—'}</b></span>
          <span className="countdown-ring" style={{ '--countdown-angle': countdownAngle }}>
            <strong dir="ltr">{remainingCountdown()}</strong>
          </span>
        </div>
      </section>
    );
  }

  function HomePage() {
    const audioReciter = audioBookmark && hafsReciters.find((item) => String(item.id) === String(audioBookmark.reciterId));
    return (
      <div className="page home-page">
        <section className="hero-panel pattern-bg">
          <div className="hero-copy">
            <span className="eyebrow">نُورٌ عَلَى نُورٍ</span>
            <h1>كل يوم،<br /><em>خطوة أقرب.</em></h1>
            <p>افتح صفحة، استمع لتلاوة، وخلي وقت الصلاة دايمًا قدامك.</p>
            <div className="hero-actions">
              <button className="button button-gold" onClick={() => setPage('mushaf')}>اقرأ القرآن <span>←</span></button>
              <button className="button button-outline" onClick={() => setPage('reciters')}>استمع للتلاوات</button>
            </div>
          </div>
          <div className="hero-ornament" aria-hidden="true"><Logo /></div>
          <div className="hero-verse">﴿ وَاذْكُر رَّبَّكَ إِذَا نَسِيتَ ﴾<small>سورة الكهف · ٢٤</small></div>
        </section>
        <div className="hijri-date-card"><span>التاريخ الهجري</span><b>{hijriDate}</b></div>
        <PrayerStrip />
        <div className="section-heading">
          <div><span className="eyebrow">ابدأ رحلتك</span><h2>وجهتك اليوم</h2></div>
          <button className="text-button" onClick={() => setSettingsOpen(true)}>اختار شكل التطبيق ⚙</button>
        </div>
        <div className="feature-grid">
          <button className="feature-card feature-reciter" onClick={() => setPage('reciters')}><span className="feature-icon">♫</span><span className="feature-title">أصوات تحبها</span><small>١٠٠ قارئ · رواية حفص</small><span className="feature-arrow">←</span></button>
          <button className="feature-card feature-mushaf" onClick={() => setPage('mushaf')}><span className="feature-icon">۞</span><span className="feature-title">مصحفك معك</span><small>النص العثماني كاملًا</small><span className="feature-arrow">←</span></button>
          <button className="feature-card feature-prayer" onClick={() => setPage('prayer')}><span className="feature-icon">☼</span><span className="feature-title">على موعد الصلاة</span><small>حساب محلي لموقعك</small><span className="feature-arrow">←</span></button>
        </div>
        <section className="islamic-events-card">
          <div className="section-heading section-heading-tight"><div><span className="eyebrow">على التقويم الهجري</span><h2>مناسبات قادمة</h2></div></div>
          <div className="islamic-events-list">{upcomingEvents.map((event) => <article key={`${event.name}-${event.date}`}><span className="event-date">{event.date}</span><b>{event.name}</b></article>)}</div>
          <small className="event-date-note">المواعيد تقديرية حسب تقويم أم القرى وقد تختلف حسب رؤية الهلال.</small>
        </section>
        <div className="section-heading section-heading-tight">
          <div><span className="eyebrow">ختمتك مستنياك</span><h2>آخر موضع قراءة</h2></div>
          <button className="text-button" onClick={() => setPage('mushaf')}>تابع القراءة ←</button>
        </div>
        <button className="continue-card" onClick={() => setPage('mushaf')}>
          <span className="continue-medallion">۞</span><span><small>{SURAHS[bookmark.surah - 1]?.name || 'الفاتحة'}</small><b>الآية {bookmark.ayah} · صفحة {bookmark.page || mushafPage}</b></span><span className="continue-progress"><i /></span><span className="arrow-circle">←</span>
        </button>
        <section className="daily-ayah-card">
          <div className="section-heading section-heading-tight"><div><span className="eyebrow">من المصحف المحلي</span><h2>آية اليوم</h2></div></div>
          {dailyVerse ? <>
            <blockquote dir="rtl">{dailyVerse.text}</blockquote>
            <div className="daily-ayah-actions"><small>{SURAHS[dailyVerse.surah - 1]?.name} · الآية {dailyVerse.number}</small><button className="button button-outline" onClick={() => openAyahInMushaf(dailyVerse)}>اقرأ في المصحف</button><button className="button button-gold" onClick={() => shareAyahAsImage(dailyVerse)}>شاركها كصورة</button></div>
            <small className="tanzil-credit">النص: <a href="https://tanzil.net" target="_blank" rel="noreferrer">Tanzil Project</a></small>
          </> : <div className="skeleton-lines" aria-label="جاري تحميل آية اليوم"><i /><i /><i /></div>}
        </section>
        {audioReciter && <button className="continue-card audio-continue-card" onClick={() => playSurah(audioBookmark.surah, audioReciter)}>
          <span className="continue-medallion">♫</span><span><small>استكمل استماعك · {audioReciter.name}</small><b>{SURAHS[audioBookmark.surah - 1]?.name} · {formatDuration(audioBookmark.time)}</b></span><span className="continue-progress"><i /></span><span className="arrow-circle">▶</span>
        </button>}
      </div>
    );
  }

  function RecitersPage() {
    const letters = [...new Set(hafsReciters.map((reciter) => reciter.letter).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ar'));
    return (
      <div className="page">
        <div className="page-title"><span className="eyebrow">أصوات من أنحاء العالم الإسلامي</span><h1>القرّاء</h1><p>اختر صوتًا يرافق تلاوتك. المصاحف كاملة برواية حفص.</p></div>
        <div className="segmented">
          <button className={reciterTab === 'hafs' ? 'selected' : ''} onClick={() => setReciterTab('hafs')}>حفص كامل · ١٠٠</button>
          <button className={reciterTab === 'riwayat' ? 'selected' : ''} onClick={() => setReciterTab('riwayat')}>روايات أخرى · {riwayat.length}</button>
        </div>
        <label className="search-field"><span>⌕</span><input value={reciterSearch} onChange={(event) => setReciterSearch(event.target.value)} placeholder="ابحث عن اسم القارئ..." /></label>
        {reciterTab === 'hafs' && <div className="letters-filter"><button className={!activeLetter ? 'active' : ''} onClick={() => setActiveLetter('')}>الكل</button>{letters.map((letter) => <button key={letter} className={activeLetter === letter ? 'active' : ''} onClick={() => setActiveLetter(letter)}>{letter}</button>)}</div>}
        <div className="reciter-grid">
          {visibleReciters.map((entry) => {
            const reciter = reciterTab === 'riwayat' ? entry.reciter : entry;
            const moshaf = reciterTab === 'riwayat' ? entry : entry.moshaf;
            const favoriteId = reciterTab === 'riwayat' ? `${reciter.id}-${moshaf.id}` : reciter.id;
            return <article className="reciter-card" key={`${reciter.id}-${moshaf.id}`}>
              <button className={`favorite-button${isFavorite('r', favoriteId) ? ' favorite-on' : ''}`} onClick={() => toggleFavorite('r', favoriteId)} aria-label="إضافة للمفضلة">♡</button>
              <button className="reciter-main" onClick={() => pickReciter({ ...reciter, moshaf })}>
                <span className="avatar">{reciter.name.trim().charAt(0)}</span>
                <span className="reciter-details"><b>{reciter.name}</b><small>{moshaf.name || 'حفص عن عاصم'} · {reciterTab === 'riwayat' ? 'رواية أخرى' : '١١٤ سورة'}</small></span>
                <span className="play-disc">▶</span>
              </button>
            </article>;
          })}
        </div>
        {visibleReciters.length === 0 && <div className="empty-state">ملقيناش قارئ بالاسم ده.</div>}
        <p className="source-note">قائمة القراء من MP3Quran.net، ويتم تحديثها وحفظها على جهازك.</p>
      </div>
    );
  }

  function SurahsPage() {
    const available = String(selectedMoshaf?.surah_list || '').split(',').map(Number);
    const downloadSourceAllowed = Boolean(selectedMoshaf?.server && isAllowedAudioUrl(selectedMoshaf.server));
    const downloadedForReciter = downloads.filter((item) => String(item.reciterId) === String(selectedReciter?.id) && item.status === 'downloaded').length;
    return (
      <div className="page">
        <div className="page-title"><span className="eyebrow">المصحف الصوتي</span><h1>السور</h1><p>{selectedReciter ? `تلاوة القارئ ${selectedReciter.name}` : 'اختار قارئًا عشان تسمع السور بصوته.'}</p></div>
        {!selectedReciter && <button className="button button-gold" onClick={() => setPage('reciters')}>اختيار قارئ</button>}
        {selectedReciter && <div className="selected-reciter"><span className="avatar">{selectedReciter.name.charAt(0)}</span><div><b>{selectedReciter.name}</b><small>{selectedMoshaf?.name} · {available.length} سورة</small></div><button className="text-button" onClick={() => setPage('reciters')}>تغيير</button></div>}
        {selectedReciter && <section className="download-reciter-card">
          <div><b>استمع بدون إنترنت</b><small>{downloadedForReciter} من {available.length} سورة محفوظة · الحجم تقديري من عينات الملفات.</small></div>
          <button className="button button-gold" disabled={!downloadSourceAllowed} onClick={() => requestAudioDownloads(available.map((number) => makeDownloadItem(selectedReciter, number)), selectedReciter.name)}>تحميل كل السور</button>
          <p>المصحف الكامل قد يحتاج مساحة كبيرة، وربما يصل إلى عدة جيجابايت. تأكد من المساحة والإنترنت قبل البدء.</p>
          {!downloadSourceAllowed && <small className="download-error">التنزيل متاح فقط عندما يكون خادم المصحف cdn.mp3quran.net.</small>}
          <button className="text-button" onClick={() => setPage('downloads')}>فتح التنزيلات ←</button>
        </section>}
        <div className="surah-list">
          {SURAHS.filter((item) => !selectedReciter || available.includes(item.number)).map((item) => (
            <article key={item.number} className={`surah-row${selectedSurah === item.number ? ' surah-current' : ''}`}>
              <button className="surah-open" onClick={() => { if (selectedReciter) { setSelectedSurah(item.number); playSurah(item.number); } else openSurahInMushaf(item.number); }}>
                <span className="surah-number">{String(item.number).padStart(3, '0')}</span><span className="surah-name">{item.name}<small>سورة {item.number < 87 ? 'مكية' : 'مدنية'}</small></span>
              </button>
              <button className={`favorite-button${isFavorite('s', item.number) ? ' favorite-on' : ''}`} onClick={() => toggleFavorite('s', item.number)} aria-label="إضافة للمفضلة">♡</button>
              {selectedReciter && <button className="play-small" onClick={() => playSurah(item.number)}>▶</button>}
              {selectedReciter && (() => {
                const saved = downloads.find((entry) => entry.id === audioDownloadId(selectedReciter.id, item.number));
                const canDownload = downloadSourceAllowed && !['downloaded', 'queued', 'downloading'].includes(saved?.status);
                return saved?.status === 'downloaded'
                  ? <span className="downloaded-badge" title="متاحة دون إنترنت">✓</span>
                  : <button className="download-surah-button" disabled={!canDownload} onClick={() => {
                    if (saved && ['paused', 'error', 'network-paused'].includes(saved.status)) resumeAudioDownload(saved.id);
                    else requestAudioDownloads([makeDownloadItem(selectedReciter, item.number)], selectedReciter.name);
                  }} aria-label={saved?.status === 'downloading' ? 'قيد التنزيل' : saved?.status === 'queued' ? 'في قائمة التنزيل' : 'تنزيل السورة'}>
                    {saved?.status === 'downloading' ? `${saved.progress || 0}%` : saved?.status === 'queued' ? '…' : ['paused', 'error', 'network-paused'].includes(saved?.status) ? '↻' : '↓'}
                  </button>;
              })()}
            </article>
          ))}
        </div>
      </div>
    );
  }

  function MushafPage() {
    const pageSurahs = [...new Set(pageAyahs.map((ayah) => ayah.surah))];
    const currentMushafSurah = mushafPageData?.start.surah || selectedSurah;
    const juzOptions = Array.from({ length: 30 }, (_, index) => index + 1);
    const onMushafTouchEnd = (event) => {
      if (mushafTouchStartRef.current === null) return;
      const deltaX = event.changedTouches[0].clientX - mushafTouchStartRef.current;
      mushafTouchStartRef.current = null;
      if (Math.abs(deltaX) < 55) return;
      navigateMushafPage(mushafPage + (deltaX < 0 ? 1 : -1), deltaX < 0 ? 'next' : 'previous');
    };
    return (
      <div className="page mushaf-page" ref={mushafRef}>
        <div className="page-title mushaf-title"><span className="eyebrow">مصحف المدينة · النص العثماني</span><h1>اقرأ على مهل</h1><p>صفحة {mushafPage} من 604 · اقلب بالسحب أو أزرار التنقل.</p></div>
        <div className="mushaf-controls">
          <button className="button button-outline" disabled={mushafPage <= 1} onClick={() => navigateMushafPage(mushafPage - 1, 'previous')}>الصفحة السابقة</button>
          <select aria-label="الانتقال إلى سورة" value={currentMushafSurah} onChange={(event) => openSurahInMushaf(Number(event.target.value))}>{SURAHS.map((item) => <option key={item.number} value={item.number}>{item.name}</option>)}</select>
          <button className="button button-outline" disabled={mushafPage >= 604} onClick={() => navigateMushafPage(mushafPage + 1, 'next')}>الصفحة التالية</button>
          <label className="mushaf-page-jump">رقم الصفحة<input type="number" min="1" max="604" value={mushafPageInput} onChange={(event) => setMushafPageInput(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') navigateMushafPage(mushafPageInput, Number(mushafPageInput) < mushafPage ? 'previous' : 'next'); }} /></label>
          <button className="button button-outline" onClick={() => navigateMushafPage(mushafPageInput, Number(mushafPageInput) < mushafPage ? 'previous' : 'next')}>اذهب</button>
          <label className="mushaf-juz-select">الجزء<select aria-label="الانتقال إلى جزء" value={mushafPageData?.juz || 1} onChange={(event) => jumpToJuz(Number(event.target.value))}>{juzOptions.map((juz) => <option key={juz} value={juz}>الجزء {juz}</option>)}</select></label>
          <label className="font-control">حجم الخط <input type="range" min="20" max="42" value={fontSize} onChange={(event) => { setFontSize(Number(event.target.value)); saveStored('quran-font-size', Number(event.target.value)); }} /></label>
        </div>
        <div
          className={`mushaf-sheet${pageFlip ? ` page-flip-${pageFlip}` : ''}`}
          onTouchStart={(event) => { mushafTouchStartRef.current = event.touches[0].clientX; }}
          onTouchEnd={onMushafTouchEnd}
          onTouchCancel={() => { mushafTouchStartRef.current = null; }}
          aria-live="polite"
        >
          <div className="mushaf-page-heading"><span>الجزء {mushafPageData?.juz || '—'}</span><b>{pageSurahs.map((number) => SURAHS[number - 1]?.name).filter(Boolean).join(' · ') || 'المصحف الشريف'}</b><span>صفحة {mushafPage}</span></div>
          {pagesData ? <div className="quran-text" style={{ fontSize: `${fontSize}px` }}>
            {pageAyahs.map((ayah) => <React.Fragment key={`${ayah.surah}:${ayah.number}`}>
              {ayah.number === 1 && <div className="mushaf-surah-name"><span>۞</span><h2>{SURAHS[ayah.surah - 1]?.name}</h2><span>۞</span></div>}
              <span>{ayah.text} </span><span className="ayah-marker">۞{ayah.number}۞</span>{' '}
            </React.Fragment>)}
          </div> : <div className="skeleton-lines" aria-label="جاري تحميل نص المصحف"><i /><i /><i /><i /></div>}
          <div className="mushaf-bottom">
            <button className={`button ${mushafBookmark === mushafPage ? 'button-gold' : 'button-outline'}`} onClick={() => { setMushafBookmark(mushafPage); saveStored('mushaf-page-bookmark', mushafPage); showNotice(`اتحفظت الصفحة ${mushafPage} في العلامات`); }}>احفظ علامة الصفحة</button>
            {mushafBookmark && mushafBookmark !== mushafPage && <button className="button button-outline" onClick={() => navigateMushafPage(mushafBookmark, mushafBookmark < mushafPage ? 'previous' : 'next')}>اذهب للعلامة · {mushafBookmark}</button>}
            <button className="button button-outline" disabled={!pageAyahs[0]} onClick={() => shareAyahAsImage(pageAyahs[0])}>شارك آية من الصفحة</button>
            {selectedReciter && <button className="button button-gold" onClick={() => playSurah(pageAyahs[0]?.surah || selectedSurah)}>استمع للسورة ♫</button>}
          </div>
          <div className="mushaf-pagination">
            <button className="button button-outline" disabled={mushafPage <= 1} onClick={() => navigateMushafPage(mushafPage - 1, 'previous')}>← السابقة</button>
            <span>{mushafPage} / 604</span>
            <button className="button button-outline" disabled={mushafPage >= 604} onClick={() => navigateMushafPage(mushafPage + 1, 'next')}>التالية →</button>
          </div>
        </div>
        <div className="search-section">
          <h2>ابحث في القرآن</h2>
          <label className="search-field"><span>⌕</span><input value={quranSearch} onChange={(event) => setQuranSearch(event.target.value)} placeholder="اكتب كلمة من الآية..." /></label>
          {quranSearch && <div className="search-results">{foundVerses.map((result) => <button key={`${result.surah}-${result.ayah}`} onClick={() => { if (result.page) navigateMushafPage(result.page, result.page < mushafPage ? 'previous' : 'next'); mushafRef.current?.scrollIntoView({ behavior: 'smooth' }); }}><span>{result.text}</span><small>{SURAHS[result.surah - 1].name} · آية {result.ayah} · صفحة {result.page || '—'}</small></button>)}{foundVerses.length === 0 && <small>مفيش نتائج مطابقة.</small>}</div>}
        </div>
        <p className="tanzil-credit">Quran text: <a href="https://tanzil.net" target="_blank" rel="noreferrer">Tanzil Project (tanzil.net)</a> · تقسيم الصفحات من بيانات Tanzil؛ العرض نصّي وليس صور المصحف المطبوعة.</p>
      </div>
    );
  }

  function PrayerPage() {
    const calculationMethodName = CALCULATION_METHODS.find((item) => item.id === settings.calculationMethod)?.name || CALCULATION_METHODS[0].name;
    const compassAngle = compassHeading === null ? qiblaBearing : (qiblaBearing - compassHeading + 360) % 360;
    return (
      <div className="page">
        <div className="page-title"><span className="eyebrow">حساب محلي · {calculationMethodName}</span><h1>مواقيت الصلاة</h1><p>المواقيت بتتحسب على جهازك من غير الاعتماد على أي خدمة مواقيت خارجية.</p></div>
        <div className="prayer-location">
          <span className="location-pin">⌖</span><div><b>{activeLocation.name || settings.city?.name}</b><small>طريقة الحساب: {calculationMethodName}</small></div>
          <button className="button button-outline" onClick={chooseCurrentLocation}>استخدم موقعي</button>
          <select aria-label="اختيار المدينة" value={settings.city?.name || CITIES[0].name} onChange={(event) => { const city = CITIES.find((item) => item.name === event.target.value); setSettings((current) => ({ ...current, city, coordinates: null })); }}>{CITIES.map((city) => <option key={city.name}>{city.name}</option>)}</select>
        </div>
        <div className="prayer-list">{prayerRows.map((prayer, index) => <article key={prayer.id} className={`prayer-detail-card${nextPrayer?.id === prayer.id ? ' prayer-detail-next' : ''}`}><span className="prayer-number">0{index + 1}</span><span className="prayer-detail-name">{prayer.name}<small>{nextPrayer?.id === prayer.id ? `متبقي ${remainingCountdown()}` : 'على توقيت موقعك'}</small></span><b>{timeText(prayer.time, activeLocation.timeZone)}</b></article>)}</div>
        <section className="qibla-card">
          <div className="qibla-card-heading"><div><span className="eyebrow">اتجاه مكة المكرمة</span><h2>بوصلة القبلة</h2></div><b>{Math.round(qiblaBearing)}° <small>من الشمال</small></b></div>
          <div className="compass-dial" aria-label={`اتجاه القبلة ${Math.round(qiblaBearing)} درجة`}>
            <span className="compass-north">شمال</span>
            <div className="compass-needle" style={{ transform: `translate(-50%, -50%) rotate(${compassAngle}deg)` }}><i>▲</i></div>
            <span className="compass-center" />
          </div>
          <p>{compassHeading === null ? compassEnabled ? 'بانتظار إشارة حساس الاتجاه. من غيره، الزاوية محسوبة من الشمال.' : 'فعّل حساس الاتجاه لتحريك المؤشر مع جهازك. من غيره، الزاوية محسوبة من الشمال.' : `اتجاه الجهاز ${Math.round(compassHeading)}° — لفّ الجهاز حتى يشير المؤشر للقبلة.`} ابعد عن المعادن عشان تحسّن دقة البوصلة.</p>
          <button className="button button-outline" onClick={() => { if (compassEnabled) { setCompassEnabled(false); setCompassHeading(null); } else enableCompass(); }}>{compassEnabled ? 'إيقاف البوصلة' : 'تشغيل بوصلة الجهاز'}</button>
        </section>
        <div className="notice-card"><span>◷</span><p>{native ? `الأذان متجدول لحد ${scheduledUntil || 'جاري الحساب'}.` : 'الأذان في وقته بالظبط والتطبيق مقفول شغال في تطبيق الأندرويد فقط. على الموقع يشتغل والصفحة مفتوحة.'}</p></div>
        {native && <section className="adhan-checklist">
          <div className="section-heading section-heading-tight"><div><span className="eyebrow">إعداد الجهاز</span><h2>تأكد إن الأذان هيوصل</h2></div></div>
          <div className="checklist-item"><span><b>إشعارات التطبيق</b><small>{notificationPermission === 'granted' ? 'مسموح' : notificationPermission === 'denied' ? 'مقفول' : 'جارٍ التحقق'}</small></span><button className="button button-outline" onClick={requestNotificationPermission}>إعداد الإشعارات</button></div>
          <div className="checklist-item"><span><b>المنبّهات الدقيقة</b><small>{exactAlarmPermission === 'granted' ? 'مسموح' : exactAlarmPermission === 'denied' ? 'مقفول' : 'جارٍ التحقق'}</small></span><button className="button button-outline" onClick={requestExactAlarmPermission}>إعداد المنبّهات</button></div>
          <div className="checklist-item"><span><b>البطارية غير مقيّدة</b><small>{batteryUnrestricted === null ? 'جارٍ التحقق' : batteryUnrestricted ? 'مفعّل' : 'غير مفعّل'}</small></span><button className="button button-outline" onClick={requestBatterySettings}>إعداد البطارية</button></div>
          <p className="checklist-note">على أجهزة Xiaomi وOppo وRealme وHuawei، فعّل «التشغيل التلقائي / Autostart» واختر «بدون قيود / No restrictions» من إعدادات البطارية.</p>
        </section>}
        <button className="button button-outline test-adhan-button" onClick={scheduleTestAdhan}>جرّب الأذان بعد دقيقة</button>
        <button className="button button-gold" onClick={() => { setPage('adhan'); setAdhanPageTab('settings'); }}>إعداد تنبيهات الصلاة</button>
      </div>
    );
  }

  function AdhanPage() {
    return (
      <div className="page">
        <div className="page-title"><span className="eyebrow">صوت يذكّرك باللقاء</span><h1>الأذان والتنبيهات</h1><p>اختار صوتك، واضبط كل صلاة بالطريقة اللي تناسبك.</p></div>
        {!native && <div className="notice-card web-only-notice"><span>ⓘ</span><p>الأذان في وقته بالظبط والتطبيق مقفول شغال في تطبيق الأندرويد فقط. على الموقع يشتغل والصفحة مفتوحة.</p></div>}
        <div className="segmented"><button className={adhanPageTab === 'voices' ? 'selected' : ''} onClick={() => setAdhanPageTab('voices')}>أصوات الأذان</button><button className={adhanPageTab === 'settings' ? 'selected' : ''} onClick={() => setAdhanPageTab('settings')}>إعداد كل صلاة</button></div>
        {adhanPageTab === 'voices' ? <>
          <div className="voice-list">{ADHANS.map((voice, index) => <article className="voice-card" key={voice.id}>
            <span className="voice-index">0{index + 1}</span><div className="voice-info"><b>{voice.name}</b><small>من مكتبة aladhan.com</small></div>
            <button className="button button-outline" onClick={() => playAdhan(voice)}>▶ معاينة</button>
            <button className={`button ${settings.defaultVoice === voice.id ? 'button-gold' : 'button-outline'}`} onClick={() => { setSetting('defaultVoice', voice.id); showNotice(`تم اختيار ${voice.name} كصوت افتراضي`); }}>اختيار</button>
          </article>)}</div>
          <div className="own-audio-card"><div><b>أذانك الخاص</b><small>اختار ملف صوتي من جهازك للمعاينة</small></div><label className="button button-outline">اختيار ملف<input type="file" accept="audio/*" hidden onChange={(event) => { const file = event.target.files?.[0]; if (file) handleCustomAdhanFile(file); }} /></label>{customAdhanUrl && <span className="success-text">الملف جاهز للمعاينة على هذا الجهاز.</span>}</div>
          <p className="rights-note">أصوات الأذان معروضة مع أسماء المؤذنين. حقوق الصوت لأصحابها، ونحذف أي ملف عند طلب صاحبه.</p>
        </> : <>
          <label className="master-toggle"><span><b>تفعيل تنبيهات الصلاة</b><small>تذكير لمواعيد الصلاة على الجهاز</small></span><input type="checkbox" checked={settings.adhanEnabled} onChange={(event) => setSetting('adhanEnabled', event.target.checked)} /></label>
          <div className="prayer-settings-list">{PRAYERS.map((prayer) => {
            const item = settings.prayerSettings[prayer.id] || {};
            return <article className="prayer-setting-card" key={prayer.id}>
              <div className="setting-card-title"><b>{prayer.name}</b><label><input type="checkbox" checked={item.enabled} onChange={(event) => updatePrayerSettings(prayer.id, { enabled: event.target.checked })} /> مفعّل</label></div>
              <div className="setting-card-controls">
                <label>الصوت<select value={item.voice || (prayer.id === 'fajr' ? settings.fajrVoice : settings.defaultVoice)} onChange={(event) => updatePrayerSettings(prayer.id, { voice: event.target.value })}>{ADHANS.map((voice) => <option key={voice.id} value={voice.id}>{voice.name}</option>)}</select></label>
                <label>تقديم/تأخير (دقيقة)<input type="number" min="-30" max="30" value={item.offset || 0} onChange={(event) => updatePrayerSettings(prayer.id, { offset: Number(event.target.value) })} /></label>
                <label className="inline-check"><input type="checkbox" checked={item.silent || false} onChange={(event) => updatePrayerSettings(prayer.id, { silent: event.target.checked })} /> إشعار صامت</label>
              </div>
            </article>;
          })}</div>
          <section className="reminder-settings">
            <h2>تنبيهات إضافية</h2>
            <label className="reminder-row"><span><b>إشعار الصلاة القادمة</b><small>إشعار صامت ثابت بموعد الصلاة التالية</small></span><input type="checkbox" checked={settings.nextPrayerNotification} onChange={(event) => setSetting('nextPrayerNotification', event.target.checked)} /></label>
            <label className="reminder-row"><span><b>تذكير قبل الصلاة</b><small>إشعار صامت قبل الموعد المحدد</small></span><select value={settings.prePrayerReminderMinutes} onChange={(event) => setSetting('prePrayerReminderMinutes', Number(event.target.value))}><option value="0">إيقاف</option><option value="5">٥ دقائق</option><option value="10">١٠ دقائق</option><option value="15">١٥ دقيقة</option></select></label>
            <label className="reminder-row"><span><b>تذكير سورة الكهف</b><small>صباح يوم الجمعة</small></span><input type="checkbox" checked={settings.fridayAlKahfReminder} onChange={(event) => setSetting('fridayAlKahfReminder', event.target.checked)} /></label>
            <label className="reminder-row"><span><b>أذكار الصباح</b><small>تذكير يومي الساعة ٦:٣٠ صباحًا</small></span><input type="checkbox" checked={settings.morningAzkarReminder} onChange={(event) => setSetting('morningAzkarReminder', event.target.checked)} /></label>
            <label className="reminder-row"><span><b>أذكار المساء</b><small>تذكير يومي الساعة ٥ مساءً</small></span><input type="checkbox" checked={settings.eveningAzkarReminder} onChange={(event) => setSetting('eveningAzkarReminder', event.target.checked)} /></label>
          </section>
          <div className="battery-card"><b>خلي الأذان يوصل في معاده</b><p>على أندرويد، اختار «غير مقيّد» لاستخدام البطارية للتطبيق. ده بيساعد النظام ما يوقفش التنبيهات بالخلفية.</p><button className="button button-outline" onClick={async () => {
            const plugin = window.Capacitor?.Plugins?.AdhanSettings;
            if (plugin?.openBatterySettings) await plugin.openBatterySettings();
            else showNotice('افتح إعدادات التطبيق في أندرويد ← البطارية ← غير مقيّد.');
          }}>إعدادات البطارية</button></div>
          <button className="button button-gold" onClick={() => scheduleNotifications().catch((error) => { console.error(error); showNotice('تعذر جدولة التنبيهات.'); })}>حدّث مواعيد الأذان للأسبوع</button>
        </>}
      </div>
    );
  }

  function FavoritesPage() {
    const reciterIds = new Set(favorites.filter((item) => item.startsWith('r-')).map((item) => item.slice(2)));
    const surahIds = favorites.filter((item) => item.startsWith('s-')).map((item) => Number(item.slice(2)));
    const favoriteReciters = hafsReciters.filter((entry) => reciterIds.has(String(entry.id)));
    return <div className="page"><div className="page-title"><span className="eyebrow">اختياراتك الخاصة</span><h1>المفضلة</h1><p>كل اللي حفظته في مكان واحد.</p></div>
      {favoriteReciters.length === 0 && surahIds.length === 0 ? <div className="empty-state">لسه مفيش عناصر في المفضلة. احفظ قارئ أو سورة عشان تلاقيهم هنا.</div> : <>
        {favoriteReciters.length > 0 && <><h2 className="minor-heading">القرّاء</h2><div className="reciter-grid">{favoriteReciters.map((reciter) => <button className="reciter-card favorite-card" key={reciter.id} onClick={() => pickReciter(reciter)}><span className="avatar">{reciter.name.charAt(0)}</span><b>{reciter.name}</b><span>▶</span></button>)}</div></>}
        {surahIds.length > 0 && <><h2 className="minor-heading">السور</h2><div className="surah-list">{surahIds.map((id) => <article key={id} className="favorite-surah"><button onClick={() => openSurah(id)}>{SURAHS[id - 1]?.name}<span>←</span></button><button className="favorite-button favorite-on" aria-label="إزالة من المفضلة" onClick={() => toggleFavorite('s', id)}>♡</button></article>)}</div></>}
      </>}
    </div>;
  }

  function azkarItemKey(category, item) {
    return `${category.id}:${item.id}`;
  }

  function toggleAzkarFavorite(key) {
    const updated = azkarFavorites.includes(key)
      ? azkarFavorites.filter((item) => item !== key)
      : [...azkarFavorites, key];
    setAzkarFavorites(updated);
    saveStored('azkar-favorites', updated);
  }

  function countAzkarRepeat(category, item) {
    const key = azkarItemKey(category, item);
    const target = Math.max(1, Number(item.count) || 1);
    const current = Math.min(target, Number(azkarProgress[key]) || 0);
    if (current >= target) return;
    const next = current + 1;
    const updated = { ...azkarProgress, [key]: next };
    setAzkarProgress(updated);
    saveStored('azkar-progress', updated);
    navigator.vibrate?.(next === target ? [35, 40, 35] : 18);
  }

  function playTasbihClick() {
    if (!tasbihSound) return;
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) {
      showNotice('الصوت القصير غير مدعوم على هذا الجهاز.');
      return;
    }
    const context = new AudioContextConstructor();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = 880;
    gain.gain.value = 0.035;
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.onended = () => context.close().catch((error) => console.error('تعذر إغلاق الصوت القصير', error));
    oscillator.start();
    oscillator.stop(context.currentTime + 0.035);
  }

  function incrementTasbih() {
    if (!tasbihCycleMode && tasbihCount >= tasbihTarget) return;
    const cycleGoal = Number(tasbihCycleTarget) === 99 ? 99 : 33;
    const reached = tasbihCycleMode ? tasbihCount + 1 >= cycleGoal : tasbihCount + 1 >= tasbihTarget;
    const nextCount = tasbihCycleMode && reached ? 0 : tasbihCount + 1;
    setTasbihCount(nextCount);
    saveStored('tasbih-count', nextCount);
    if (tasbihCycleMode && reached) {
      const nextCycles = tasbihCycles + 1;
      setTasbihCycles(nextCycles);
      saveStored('tasbih-cycles', nextCycles);
    }
    const today = localDateKey();
    const currentStats = tasbihStats.date === today ? tasbihStats : { date: today, todayCount: 0, allTimeCount: tasbihStats.allTimeCount };
    const nextStats = { ...currentStats, todayCount: currentStats.todayCount + 1, allTimeCount: currentStats.allTimeCount + 1 };
    setTasbihStats(nextStats);
    saveStored('tasbih-stats', nextStats);
    navigator.vibrate?.(reached ? [50, 35, 50] : 15);
    playTasbihClick();
  }

  function AzkarPage() {
    const selectedQuickFilter = AZKAR_QUICK_FILTERS.find((item) => item.id === azkarCategory);
    const categoryList = azkarData || [];
    let visibleCategories = [];
    if (azkarCategory === 'favorites') {
      visibleCategories = categoryList.map((category) => ({
        ...category,
        array: category.array.filter((item) => azkarFavorites.includes(azkarItemKey(category, item)))
      })).filter((category) => category.array.length > 0);
    } else if (selectedQuickFilter) {
      visibleCategories = categoryList.filter((category) => category.category.includes(selectedQuickFilter.match));
    } else if (azkarCategory.startsWith('category:')) {
      const categoryId = Number(azkarCategory.slice('category:'.length));
      visibleCategories = categoryList.filter((category) => category.id === categoryId);
    }
    const availableCategories = categoryList.filter((category) => category.category.includes(azkarCategorySearch.trim()));

    return (
      <div className="page azkar-page">
        <div className="page-title"><span className="eyebrow">حصن المسلم · بدون إنترنت</span><h1>الأذكار</h1><p>النصوص من ملف الأذكار العربي، وكل ذكر له عدّاد تكرار مستقل.</p></div>
        <div className="azkar-filter-row">
          {AZKAR_QUICK_FILTERS.map((item) => <button key={item.id} className={`azkar-filter${azkarCategory === item.id ? ' selected' : ''}`} onClick={() => setAzkarCategory(item.id)}>{item.title}</button>)}
          <button className={`azkar-filter${azkarCategory === 'favorites' ? ' selected' : ''}`} onClick={() => setAzkarCategory('favorites')}>المفضلة · {azkarFavorites.length}</button>
        </div>
        <details className="azkar-category-picker">
          <summary>كل موضوعات الأذكار · {categoryList.length || 132} موضوعًا</summary>
          <label className="search-field"><span>⌕</span><input value={azkarCategorySearch} onChange={(event) => setAzkarCategorySearch(event.target.value)} placeholder="ابحث عن موضوع..." /></label>
          <div className="azkar-category-list">{availableCategories.map((category) => <button key={category.id} className={azkarCategory === `category:${category.id}` ? 'selected' : ''} onClick={() => setAzkarCategory(`category:${category.id}`)}>{category.category}<small>{category.array.length} ذكر</small></button>)}</div>
        </details>
        {!azkarData ? <div className="skeleton-lines" aria-label="جاري تحميل الأذكار"><i /><i /><i /><i /></div> : visibleCategories.length === 0 ? <div className="empty-state">{azkarCategory === 'favorites' ? 'لسه مفيش أذكار محفوظة في المفضلة.' : 'مفيش أذكار في الموضوع ده.'}</div> : visibleCategories.map((category) => {
          const totals = category.array.reduce((total, item) => {
            const target = Math.max(1, Number(item.count) || 1);
            const current = Math.min(target, Number(azkarProgress[azkarItemKey(category, item)]) || 0);
            return { target: total.target + target, current: total.current + current };
          }, { target: 0, current: 0 });
          const percent = totals.target ? Math.round((totals.current / totals.target) * 100) : 0;
          return <section className="azkar-category-section" key={category.id}>
            <div className="azkar-progress-heading"><div><span className="eyebrow">تقدم الموضوع</span><h2>{category.category}</h2></div><b>{totals.current} / {totals.target}</b></div>
            <div className="azkar-progress-track"><i style={{ width: `${percent}%` }} /></div>
            <div className="azkar-list">{category.array.map((item) => {
              const key = azkarItemKey(category, item);
              const target = Math.max(1, Number(item.count) || 1);
              const current = Math.min(target, Number(azkarProgress[key]) || 0);
              const done = current >= target;
              const favorite = azkarFavorites.includes(key);
              return <article className={`azkar-card${done ? ' azkar-card-done' : ''}`} key={key}>
                <button className={`favorite-button${favorite ? ' favorite-on' : ''}`} onClick={() => toggleAzkarFavorite(key)} aria-label={favorite ? 'إزالة الذكر من المفضلة' : 'إضافة الذكر للمفضلة'}>{favorite ? '♥' : '♡'}</button>
                <p className="azkar-text" dir="rtl">{item.text}</p>
                <button className="azkar-count-button" disabled={done} onClick={() => countAzkarRepeat(category, item)}>
                  <b>{done ? 'تمّ الذكر' : `${current} / ${target}`}</b><small>{done ? 'اكتمل العدد' : `اضغط للتكرار · باقي ${target - current}`}</small>
                </button>
              </article>;
            })}</div>
          </section>;
        })}
        <p className="source-note">بيانات الأذكار العربية من Islamic Pro — مرخصة MIT. لا يتم تحميل أي صوت أو بيانات من الإنترنت.</p>
      </div>
    );
  }

  function TasbihPage() {
    const target = tasbihCycleMode ? Number(tasbihCycleTarget) : tasbihTarget;
    const progress = Math.min(100, Math.round((tasbihCount / target) * 100));
    return (
      <div className="page tasbih-page">
        <div className="page-title"><span className="eyebrow">عدادك محفوظ على الجهاز</span><h1>السبحة</h1><p>اختار الذكر والهدف، واضغط على الدائرة للعدّ.</p></div>
        <div className="tasbih-presets">{TASBIH_PRESETS.map((text) => <button key={text} className={tasbihText === text ? 'selected' : ''} onClick={() => { setTasbihText(text); saveStored('tasbih-text', text); }}>{text}</button>)}</div>
        <div className="tasbih-custom"><input value={tasbihCustomText} onChange={(event) => setTasbihCustomText(event.target.value)} placeholder="اكتب ذكرًا خاصًا..." /><button className="button button-outline" onClick={() => { const text = tasbihCustomText.trim(); if (!text) { showNotice('اكتب الذكر الأول.'); return; } setTasbihText(text); saveStored('tasbih-text', text); saveStored('tasbih-custom-text', text); }}>استخدم الذكر</button></div>
        <section className="tasbih-counter-card">
          <span className="eyebrow">{tasbihText}</span>
          <button className={`tasbih-counter${!tasbihCycleMode && tasbihCount >= target ? ' tasbih-complete' : ''}`} onClick={incrementTasbih} disabled={!tasbihCycleMode && tasbihCount >= target} aria-label={`العدد ${tasbihCount}، اضغط للتسبيح`}>
            <span>{tasbihCount}</span><small>{tasbihCycleMode ? `من ${target} · ${tasbihCycles} دورة` : `من ${target}`}</small>
          </button>
          <div className="tasbih-progress-track"><i style={{ width: `${progress}%` }} /></div>
          <div className="tasbih-controls">
            <label><input type="checkbox" checked={tasbihCycleMode} onChange={(event) => { setTasbihCycleMode(event.target.checked); saveStored('tasbih-cycle-mode', event.target.checked); setTasbihCount(0); saveStored('tasbih-count', 0); }} /> وضع دورة ٣٣ / ٩٩</label>
            {tasbihCycleMode ? <select aria-label="عدد التسبيحات في الدورة" value={tasbihCycleTarget} onChange={(event) => { const value = Number(event.target.value); setTasbihCycleTarget(value); saveStored('tasbih-cycle-target', value); setTasbihCount(0); saveStored('tasbih-count', 0); }}><option value="33">٣٣</option><option value="99">٩٩</option></select> : <label>الهدف<input type="number" min="1" max="9999" value={tasbihTarget} onChange={(event) => { const value = Math.max(1, Math.min(9999, Number(event.target.value) || 1)); setTasbihTarget(value); saveStored('tasbih-target', value); }} /></label>}
            <label><input type="checkbox" checked={tasbihSound} onChange={(event) => { setTasbihSound(event.target.checked); saveStored('tasbih-sound', event.target.checked); }} /> صوت نقر اختياري</label>
          </div>
          <button className="button button-outline" onClick={() => { setTasbihCount(0); setTasbihCycles(0); saveStored('tasbih-count', 0); saveStored('tasbih-cycles', 0); }}>تصفير العداد</button>
        </section>
        <div className="tasbih-totals"><article><small>اليوم</small><b>{tasbihStats.date === localDateKey() ? tasbihStats.todayCount : 0}</b></article><article><small>الإجمالي</small><b>{tasbihStats.allTimeCount}</b></article></div>
      </div>
    );
  }

  function MorePage() {
    return <div className="page more-page">
      <div className="page-title"><span className="eyebrow">أدواتك اليومية</span><h1>المزيد</h1><p>مساحة الأذكار والسبحة ومعلومات التطبيق.</p></div>
      <div className="feature-grid more-grid">
        <button className="feature-card feature-reciter" onClick={() => setPage('downloads')}><span className="feature-icon">↓</span><span className="feature-title">التنزيلات</span><small>{downloads.filter((item) => item.status === 'downloaded').length} سورة متاحة دون إنترنت</small><span className="feature-arrow">←</span></button>
        <button className="feature-card feature-mushaf" onClick={() => setPage('azkar')}><span className="feature-icon">◉</span><span className="feature-title">الأذكار</span><small>حصن المسلم · تعمل بدون إنترنت</small><span className="feature-arrow">←</span></button>
        <button className="feature-card feature-prayer" onClick={() => setPage('tasbih')}><span className="feature-icon">✿</span><span className="feature-title">السبحة</span><small>عداد الذكر مع حفظ الإحصائيات</small><span className="feature-arrow">←</span></button>
        <button className="feature-card feature-reciter" onClick={() => setPage('about')}><span className="feature-icon">ⓘ</span><span className="feature-title">عن التطبيق والمصادر</span><small>المطوّر وحقوق المحتوى</small><span className="feature-arrow">←</span></button>
      </div>
    </div>;
  }

  function DownloadsPage() {
    const savedItems = downloads.filter((item) => item.status === 'downloaded');
    const usedBytes = savedItems.reduce((sum, item) => sum + (Number(item.downloadedBytes) || Number(item.totalBytes) || 0), 0);
    const queuedCount = downloads.filter((item) => ['queued', 'downloading', 'paused', 'error', 'network-paused'].includes(item.status)).length;
    const statusLabels = { queued: 'في قائمة الانتظار', downloading: 'جارٍ التنزيل', paused: 'متوقف مؤقتًا', error: 'تعذر التنزيل', 'network-paused': 'بانتظار عودة الاتصال', downloaded: 'محفوظ دون إنترنت' };
    return <div className="page downloads-page">
      <div className="page-title"><span className="eyebrow">ملفات محلية على جهازك</span><h1>التنزيلات</h1><p>الملفات من cdn.mp3quran.net فقط. يمكن استئناف التنزيلات بعد انقطاع الاتصال.</p></div>
      <div className="download-summary">
        <article><small>السور المحفوظة</small><b>{savedItems.length}</b></article>
        <article><small>المساحة المستخدمة</small><b>{formatBytes(usedBytes)}</b></article>
        <article><small>في قائمة التنزيل</small><b>{queuedCount}</b></article>
      </div>
      {downloads.some((item) => ['paused', 'error'].includes(item.status)) && <button className="button button-outline" onClick={() => updateDownloads((items) => items.map((item) => ['paused', 'error'].includes(item.status) ? { ...item, status: 'queued', error: '' } : item))}>استئناف التنزيلات المتوقفة</button>}
      {downloads.length === 0 ? <div className="empty-state">مفيش تنزيلات لسه. اختار قارئًا وافتح صفحة السور لتنزيل سورة أو المصحف كاملًا.</div> : <div className="downloads-list">
        {downloads.map((item) => {
          const progress = Math.max(0, Math.min(100, Number(item.progress) || 0));
          const status = statusLabels[item.status] || 'جاهز';
          return <article className={`download-item download-${item.status}`} key={item.id}>
            <div className="download-item-heading"><span className="surah-number">{String(item.surah).padStart(3, '0')}</span><div><b>{SURAHS[item.surah - 1]?.name || `سورة ${item.surah}`}</b><small>{item.reciterName} · {status}</small></div><b className="download-percent">{item.status === 'downloaded' ? '✓' : `${progress}%`}</b></div>
            <div className="download-progress"><i style={{ width: `${progress}%` }} /></div>
            {item.error && <small className="download-error">{item.error}</small>}
            <div className="download-item-actions">
              {['queued', 'downloading'].includes(item.status) && <button className="button button-outline" onClick={() => pauseAudioDownload(item.id)}>إيقاف مؤقت</button>}
              {['paused', 'error', 'network-paused'].includes(item.status) && <button className="button button-gold" onClick={() => resumeAudioDownload(item.id)}>استئناف</button>}
              <button className="text-button" onClick={() => removeAudioDownload(item.id)}>{item.status === 'downloaded' ? 'حذف الملف' : 'إلغاء التنزيل'}</button>
            </div>
          </article>;
        })}
      </div>}
    </div>;
  }

  function AboutPage() {
    return <div className="page about-page"><div className="about-card">
      <div className="about-logo"><Logo /></div><h1>{APP_NAME}</h1><p className="developer-line">تصميم وتطوير: {DEVELOPER_NAME}</p>
      <div className="contact-buttons"><a className="contact-button whatsapp" href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noreferrer"><span>◉</span> واتساب</a><a className="contact-button telegram" href={`https://t.me/${TELEGRAM_USERNAME}`} target="_blank" rel="noreferrer"><span>➤</span> تيليجرام</a></div>
      <div className="credits"><h2>المصادر</h2><ul><li>الصوتيات: <a href="https://mp3quran.net" target="_blank" rel="noreferrer">MP3Quran.net</a></li><li>النص القرآني: <a href="https://tanzil.net" target="_blank" rel="noreferrer">Tanzil Project</a></li><li>الأذكار: <a href="https://github.com/YousefAsalya/Islamic-Pro-azkar-API" target="_blank" rel="noreferrer">Islamic Pro — ترخيص MIT</a></li><li>حساب المواقيت: Adhan library</li><li>المؤذنون: مشاري راشد العفاسي، أحمد النفيس، حافظ مصطفى أوزجان، كارل جينكينز (Mass for Peace)، منصور الزهراني.</li><li>ملفات الأذان من <a href="https://aladhan.com/download-adhans" target="_blank" rel="noreferrer">aladhan.com/download-adhans</a>.</li></ul></div>
      {!appInstalled && <a className="download-apk" href={APK_URL} download>تحميل تطبيق أندرويد APK ↓</a>}
      <p className="rights-note">التلاوات متاحة مجانًا، والقرّاء وملفات الصوت مملوكة لأصحابها.</p>
    </div></div>;
  }

  function SettingsPanel() {
    if (!settingsOpen) return null;
    return <div className="modal-backdrop" onClick={() => setSettingsOpen(false)}><section className="settings-modal" onClick={(event) => event.stopPropagation()}>
      <div className="modal-heading"><div><span className="eyebrow">خليها على ذوقك</span><h2>الإعدادات والمظهر</h2></div><button className="icon-button" onClick={() => setSettingsOpen(false)}>×</button></div>
      <h3>اختار ثيمك</h3><div className="theme-grid">{THEMES.map((item) => <button key={item.id} className={`theme-preview theme-${item.id}${theme === item.id ? ' theme-active' : ''}`} onClick={() => changeTheme(item.id)}><span className="theme-topline"><Logo small /><span>{item.icon}</span></span><span className="theme-card-sample"><i /><i /><i /></span><b>{item.name}</b><small>{item.hint}</small></button>)}</div>
      <h3>الموقع</h3><div className="settings-city"><select value={settings.city?.name || CITIES[0].name} onChange={(event) => { const city = CITIES.find((item) => item.name === event.target.value); setSettings((current) => ({ ...current, city, coordinates: null })); }}>{CITIES.map((city) => <option key={city.name}>{city.name}</option>)}</select><button className="button button-outline" onClick={chooseCurrentLocation}>موقعي الحالي</button></div>
      <h3>حساب مواقيت الصلاة</h3>
      <div className="settings-prayer-options">
        <label>طريقة الحساب<select value={settings.calculationMethod || 'Egyptian'} onChange={(event) => setSettings((current) => ({ ...current, calculationMethod: event.target.value }))}>{CALCULATION_METHODS.map((method) => <option key={method.id} value={method.id}>{method.name}</option>)}</select></label>
        <label>المذهب لحساب العصر<select value={settings.asrSchool || 'shafi'} onChange={(event) => setSettings((current) => ({ ...current, asrSchool: event.target.value }))}><option value="shafi">الشافعي (ظل = 1)</option><option value="hanafi">الحنفي (ظل = 2)</option></select></label>
      </div>
      <h3>حجم خط المصحف</h3>
      <label className="settings-font-control"><span>حجم الخط · {fontSize}px</span><input type="range" min="20" max="42" value={fontSize} onChange={(event) => { const value = Number(event.target.value); setFontSize(value); saveStored('quran-font-size', value); }} /></label>
      {!appInstalled && <div className="install-area"><button className="button button-gold" onClick={installSite}>تثبيت التطبيق / Install app</button><a className="button button-outline" href={APK_URL} download>تحميل APK للأندرويد</a></div>}
    </section></div>;
  }

  function FullPlayerPanel() {
    if (!playerOpen) return null;
    const title = activeVoice ? 'الأذان' : surah?.name || 'تلاوة القرآن الكريم';
    const subtitle = activeVoice ? ADHANS.find((item) => item.id === activeVoice)?.name || 'ملفك الخاص' : selectedReciter?.name || 'القرآن الكريم';
    return <div className="full-player-backdrop">
      <button className="full-player-close" onClick={() => setPlayerOpen(false)} aria-label="إغلاق المشغل">⌄</button>
      <div className="full-player-content">
        <span className="eyebrow">مشغّل القرآن الكريم</span>
        <div className={`full-player-art${playing ? ' is-playing' : ''}`}><Logo /></div>
        <h1>{title}</h1><p>{subtitle}</p>
        <div className="full-waveform-wrap">
          <div className={`full-waveform${playing ? ' waveform-playing' : ''}`}>{Array.from({ length: 64 }, (_, index) => <i key={index} style={{ height: `${10 + ((index * 13 + 5) % 46)}px` }} />)}</div>
          <input type="range" min="0" max={duration || 0} value={Math.min(currentTime, duration || 0)} onChange={(event) => {
            const value = Number(event.target.value);
            seekPlayback(value);
          }} aria-label="تقديم أو تأخير التلاوة" />
        </div>
        <div className="full-player-time"><span>{formatDuration(currentTime)}</span><span>{formatDuration(duration)}</span></div>
        <div className="full-player-controls">
          <button onClick={toggleRepeat} className={repeat ? 'control-active' : ''} aria-label="تكرار السورة">↻</button>
          <button onClick={() => changeSurah(-1)} disabled={Boolean(activeVoice)} aria-label="السورة السابقة">⏮</button>
          <button className="full-play-button" onClick={togglePlayback} aria-label={playing ? 'إيقاف مؤقت' : 'تشغيل'}>{playing ? 'Ⅱ' : '▶'}</button>
          <button onClick={() => changeSurah(1)} disabled={Boolean(activeVoice)} aria-label="السورة التالية">⏭</button>
          <select value={speed} onChange={(event) => setPlaybackRate(Number(event.target.value))} aria-label="سرعة التشغيل"><option value="0.75">0.75x</option><option value="1">1x</option><option value="1.25">1.25x</option><option value="1.5">1.5x</option></select>
        </div>
        <label className="sleep-timer">مؤقّت النوم
          <select value={sleepMinutes} onChange={(event) => setSleepMinutes(Number(event.target.value))}><option value="0">إيقاف</option><option value="15">١٥ دقيقة</option><option value="30">٣٠ دقيقة</option><option value="45">٤٥ دقيقة</option><option value="60">ساعة</option></select>
        </label>
      </div>
    </div>;
  }

  const NAV_ITEMS = [
    { id: 'home', title: 'الرئيسية', icon: '⌂' },
    { id: 'reciters', title: 'القرّاء', icon: '♫' },
    { id: 'mushaf', title: 'المصحف', icon: '۞' },
    { id: 'prayer', title: 'الصلاة', icon: '◷' },
    { id: 'favorites', title: 'المفضلة', icon: '♡' }
  ];
  const pages = { home: HomePage, reciters: RecitersPage, surahs: SurahsPage, mushaf: MushafPage, prayer: PrayerPage, adhan: AdhanPage, favorites: FavoritesPage, downloads: DownloadsPage, azkar: AzkarPage, tasbih: TasbihPage, more: MorePage, about: AboutPage };
  const CurrentPage = pages[page] || HomePage;

  return (
    <div className={`app-shell theme-layout-${theme}`}>
      <div className="ambient ambient-one" /><div className="ambient ambient-two" />
      <Header />
      {androidNative && availableApkUpdate && <section className="apk-update-banner" dir="rtl" aria-live="polite">
        <div className="apk-update-copy">
          <span className="eyebrow">تحديث جديد متاح</span>
          <h2>القرآن الكريم — إصدار {availableApkUpdate.versionName}</h2>
          {apkInstallPermissionRequired && <p>فعّل السماح بتثبيت التطبيقات من هذا المصدر في إعدادات Android، ثم ارجع واضغط التثبيت مرة أخرى.</p>}
        </div>
        <button className="button button-gold" onClick={installAvailableApkUpdate} disabled={apkUpdateDownloading}>
          {apkUpdateDownloading ? 'جارٍ تنزيل التحديث…' : apkInstallPermissionRequired || apkUpdateDownloadedTag === availableApkUpdate.tag ? 'متابعة التثبيت' : 'تثبيت التحديث'}
        </button>
        {apkUpdateDownloading && <div className="apk-update-progress" role="progressbar" aria-valuenow={apkUpdateProgress} aria-valuemin="0" aria-valuemax="100">
          <span style={{ width: `${apkUpdateProgress}%` }} />
          <small>{apkUpdateProgress}%</small>
        </div>}
      </section>}
      {!native && pwaUpdateAvailable && <button className="pwa-update-banner" onClick={() => updateServiceWorkerRef.current?.(true)}>
        ↻ تحديث جديد، اضغط للتحديث
      </button>}
      <main className="main-content"><div key={page} className="page-transition-shell">{CurrentPage()}</div></main>
      <footer className="site-footer">
        <Logo small /><span>{APP_NAME}</span><a href="#" onClick={(event) => { event.preventDefault(); setPage('about'); }}>عن التطبيق والمصادر</a><span>تصميم وتطوير: {DEVELOPER_NAME}</span>
      </footer>
      <nav className="bottom-nav" aria-label="التنقل الرئيسي">{NAV_ITEMS.map((item) => <button key={item.id} className={page === item.id || (page === 'surahs' && item.id === 'reciters') || (page === 'adhan' && item.id === 'prayer') ? 'nav-active' : ''} onClick={() => setPage(item.id)}><span>{item.icon}</span><small>{item.title}</small></button>)}<button className={['about', 'more', 'azkar', 'tasbih', 'downloads'].includes(page) ? 'nav-active' : ''} onClick={() => setPage('more')}><span>⋯</span><small>المزيد</small></button></nav>
      {hasAudio && <section className="mini-player"><button className={`mini-cover${playing ? ' is-playing' : ''}`} onClick={() => setPlayerOpen(true)}>♫</button><button className="mini-info mini-info-button" onClick={() => setPlayerOpen(true)}><b>{activeVoice ? 'الأذان' : surah?.name}</b><small>{activeVoice ? ADHANS.find((item) => item.id === activeVoice)?.name || 'ملفك الخاص' : selectedReciter?.name}</small></button><button className="mini-control" onClick={() => changeSurah(-1)} disabled={Boolean(activeVoice)}>⏮</button><button className="mini-control play-main" onClick={togglePlayback}>{playing ? 'Ⅱ' : '▶'}</button><button className="mini-control" onClick={() => changeSurah(1)} disabled={Boolean(activeVoice)}>⏭</button><button className="mini-control" onClick={() => { toggleRepeat(); showNotice(repeat ? 'التكرار متوقف' : 'التكرار مفعّل'); }}>{repeat ? '🔁' : '↻'}</button><select className="speed-select" value={speed} onChange={(event) => setPlaybackRate(Number(event.target.value))} aria-label="سرعة التشغيل"><option value="0.75">0.75x</option><option value="1">1x</option><option value="1.25">1.25x</option><option value="1.5">1.5x</option></select><button className="mini-close" onClick={stopPlayback}>×</button><div className="mini-progress"><span>{formatDuration(currentTime)}</span><input type="range" min="0" max={duration || 0} value={Math.min(currentTime, duration || 0)} onChange={(event) => seekPlayback(Number(event.target.value))} /><span>{formatDuration(duration)}</span><i className={`waveform${playing ? ' waveform-playing' : ''}`} aria-hidden="true">{Array.from({ length: 28 }, (_, index) => <b key={index} style={{ height: `${5 + ((index * 7) % 18)}px` }} />)}</i></div></section>}
      <audio ref={audioRef} onTimeUpdate={() => {
        if (!audioRef.current) return;
        const time = audioRef.current.currentTime;
        setCurrentTime(time);
        if (!activeVoice && selectedReciter && Date.now() - lastAudioSaveRef.current > 3000) {
          const position = { reciterId: selectedReciter.id, surah: selectedSurah, time, speed };
          setAudioBookmark(position);
          saveStored('audio-playback-position', position);
          lastAudioSaveRef.current = Date.now();
        }
      }} onLoadedMetadata={() => {
        if (!audioRef.current) return;
        setDuration(audioRef.current.duration || 0);
        if (pendingAudioPositionRef.current > 0) {
          audioRef.current.currentTime = Math.min(pendingAudioPositionRef.current, Math.max(0, audioRef.current.duration - 1));
          pendingAudioPositionRef.current = 0;
        }
      }} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={handleAudioEnded} onError={handleAudioError} />
      {settingsOpen && SettingsPanel()}
      {playerOpen && FullPlayerPanel()}
      {permissionIntroOpen && <div className="modal-backdrop permission-intro-backdrop"><section className="settings-modal permission-intro">
        <span className="permission-icon">◷</span><span className="eyebrow">تنبيه الصلاة</span><h2>اسمح للتطبيق يوصّلك الأذان</h2>
        <p>هنستخدم الإشعارات عشان نذكّرك بمواعيد الصلاة. المواقيت بتتحسب على جهازك، ومش محتاجة إنترنت. تقدر تغيّر الإعدادات أو توقف التنبيهات في أي وقت.</p>
        <div className="install-area"><button className="button button-gold" onClick={requestNotificationPermission}>السماح بالإشعارات</button><button className="button button-outline" onClick={dismissPermissionIntro}>مش دلوقتي</button></div>
      </section></div>}
      {notice && <div className="toast" role="status">{notice}</div>}
    </div>
  );
}

export default App;
