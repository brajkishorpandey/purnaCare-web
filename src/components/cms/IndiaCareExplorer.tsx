'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { buildDirectorySeoPath } from '@/lib/directorySeo';
import type { SiteLocale } from '@/lib/i18n';
import { isCampusPhotoSrc, resolveProfileImageSrc } from '@/lib/profileImage';

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

type HospitalCard = {
  id: string;
  slug?: string;
  displayName?: string;
  primarySpecialty?: string | null;
  hospitalType?: string | null;
  shortDescription?: string | null;
  avatarKey?: string | null;
  ratingAvg?: number;
  ratingCount?: number;
  isFeatured?: boolean;
  location?: {
    city?: string | null;
    state?: string | null;
    country?: string | null;
  };
  hospitalMeta?: {
    imageUrl?: string | null;
    photoCount?: number;
    website?: string | null;
    accreditations?: string[];
    hasFreeOption?: boolean;
  };
};

type ExplorerCopy = {
  badge: string;
  heading: string;
  subheading: string;
  browseAllBtn: string;
  placeholder: string;
  searchBtn: string;
  citiesLabel: string;
  allCities: string;
  loadingLabel: string;
  showingCount: (shown: number, total: number) => string;
  resetFilter: string;
  noMatches: string;
  freeReviewBadge: string;
  viewEnquireBtn: string;
  websiteBtn: string;
  tabs: Record<string, string>;
};

const EXPLORER_COPY: Record<SiteLocale, ExplorerCopy> = {
  en: {
    badge: 'Interactive Hospital Finder · 0% Commission',
    heading: 'Search & Compare Top Hospitals Across India',
    subheading:
      'Open full hospital details, real campus photo slideshows, official websites, ENT & specialty lists, and send direct enquiries with zero sign-in required.',
    browseAllBtn: 'Browse All Indian Hospitals →',
    placeholder:
      'Search hospital name, city, Cardiology, ENT, Oncology, Ayurveda…',
    searchBtn: 'Search Hospitals',
    citiesLabel: 'Cities:',
    allCities: 'All Cities',
    loadingLabel: 'Loading matching Indian hospitals…',
    showingCount: (s, t) =>
      `Showing ${s} of ${t} matching Indian hospital${t === 1 ? '' : 's'}`,
    resetFilter: 'Reset filter',
    noMatches:
      'No hospitals matched that combination. Try resetting the city or specialty filter above.',
    freeReviewBadge: 'Free Review',
    viewEnquireBtn: 'View & Enquire →',
    websiteBtn: 'Website ↗',
    tabs: {
      all: 'All Flagships',
      free: 'Free Review / Consult',
      Cardiology: 'Cardiology',
      Oncology: 'Oncology',
      Orthopedics: 'Orthopedics',
      ENT: 'ENT',
      ayush: 'Ayurveda & AYUSH',
      Ophthalmology: 'Eye Care',
      Neurosciences: 'Neurosciences',
    },
  },
  cn: {
    badge: '印度医院智能检索 · 0% 佣金直连',
    heading: '检索并对比印度各大权威旗舰医院',
    subheading:
      '无需注册登录，即可查看医院完整介绍、真实院区多图轮播、官方网站、耳鼻喉科（ENT）与重点专科列表，并直接向医院发送咨询。',
    browseAllBtn: '浏览全部印度认证医院 →',
    placeholder: '搜索医院名称、城市（如新德里、莫哈里）、心脏科、耳鼻喉科、肿瘤科…',
    searchBtn: '搜索医院',
    citiesLabel: '热门城市：',
    allCities: '全部城市',
    loadingLabel: '正在加载匹配的印度认证医院…',
    showingCount: (s, t) => `当前展示 ${s} / 共 ${t} 家匹配的印度认证医院`,
    resetFilter: '重置筛选',
    noMatches: '未找到符合该组合的医院，请尝试重置上方的城市或专科筛选。',
    freeReviewBadge: '免费病历评估',
    viewEnquireBtn: '查看详情与咨询 →',
    websiteBtn: '官方网站 ↗',
    tabs: {
      all: '全部旗舰医院',
      free: '免费病历评估 / 问诊',
      Cardiology: '心脏科',
      Oncology: '肿瘤科',
      Orthopedics: '骨科与关节',
      ENT: '耳鼻喉科 (ENT)',
      ayush: '阿育吠陀与自然疗法',
      Ophthalmology: '眼科',
      Neurosciences: '神经科学',
    },
  },
  hi: {
    badge: 'इंटरैक्टिव अस्पताल खोजक · 0% कमीशन',
    heading: 'भारत के शीर्ष मान्यता प्राप्त अस्पतालों को खोजें और तुलना करें',
    subheading:
      'बिना लॉगिन के अस्पताल का पूरा विवरण, वास्तविक कैंपस फ़ोटो स्लाइडशो, आधिकारिक वेबसाइट, ENT व विशेषज्ञता सूची देखें और सीधे पूछताछ भेजें।',
    browseAllBtn: 'सभी भारतीय अस्पताल देखें →',
    placeholder: 'अस्पताल का नाम, शहर, कार्डियोलॉजी, ENT, कैंसर, आयुर्वेद खोजें…',
    searchBtn: 'अस्पताल खोजें',
    citiesLabel: 'शहर:',
    allCities: 'सभी शहर',
    loadingLabel: 'भारतीय अस्पताल लोड हो रहे हैं…',
    showingCount: (s, t) => `${t} में से ${s} भारतीय अस्पताल प्रदर्शित`,
    resetFilter: 'फ़िल्टर रीसेट करें',
    noMatches: 'इस संयोजन से कोई अस्पताल नहीं मिला। कृपया फ़िल्टर रीसेट करें।',
    freeReviewBadge: 'निःशुल्क समीक्षा',
    viewEnquireBtn: 'विवरण व पूछताछ →',
    websiteBtn: 'वेबसाइट ↗',
    tabs: {
      all: 'सभी प्रमुख अस्पताल',
      free: 'निःशुल्क समीक्षा / परामर्श',
      Cardiology: 'हृदय रोग',
      Oncology: 'कैंसर रोग',
      Orthopedics: 'हड्डी एवं जोड़',
      ENT: 'कान-नाक-गला (ENT)',
      ayush: 'आयुर्वेद एवं आयुष',
      Ophthalmology: 'नेत्र चिकित्सा',
      Neurosciences: 'न्यूरोसाइंसेज़',
    },
  },
  es: {
    badge: 'Buscador Interactivo de Hospitales · 0% Comisión',
    heading: 'Busque y Compare los Mejores Hospitales de India',
    subheading:
      'Vea detalles completos, galerías de fotos reales, sitios web oficiales, especialidades (incl. ORL/ENT) y envíe consultas directas sin iniciar sesión.',
    browseAllBtn: 'Ver Todos los Hospitales de India →',
    placeholder: 'Buscar hospital, ciudad, Cardiología, ORL, Oncología, Ayurveda…',
    searchBtn: 'Buscar Hospitales',
    citiesLabel: 'Ciudades:',
    allCities: 'Todas las Ciudades',
    loadingLabel: 'Cargando hospitales acreditados de India…',
    showingCount: (s, t) => `Mostrando ${s} de ${t} hospitales en India`,
    resetFilter: 'Restablecer filtro',
    noMatches: 'No se encontraron hospitales con esa combinación.',
    freeReviewBadge: 'Revisión Gratis',
    viewEnquireBtn: 'Ver y Consultar →',
    websiteBtn: 'Web Oficial ↗',
    tabs: {
      all: 'Todos',
      free: 'Revisión / Consulta Gratis',
      Cardiology: 'Cardiología',
      Oncology: 'Oncología',
      Orthopedics: 'Ortopedia',
      ENT: 'ORL (ENT)',
      ayush: 'Ayurveda y AYUSH',
      Ophthalmology: 'Oftalmología',
      Neurosciences: 'Neurociencias',
    },
  },
  fr: {
    badge: 'Recherche Interactive d’Hôpitaux · 0% Commission',
    heading: 'Recherchez et Comparez les Meilleurs Hôpitaux en Inde',
    subheading:
      'Consultez les profils complets, photos réelles du campus, sites officiels, spécialités (dont ORL/ENT) et envoyez une demande directe sans connexion.',
    browseAllBtn: 'Voir Tous les Hôpitaux en Inde →',
    placeholder: 'Rechercher hôpital, ville, Cardiologie, ORL, Oncologie, Ayurveda…',
    searchBtn: 'Rechercher',
    citiesLabel: 'Villes :',
    allCities: 'Toutes les Villes',
    loadingLabel: 'Chargement des hôpitaux indiens…',
    showingCount: (s, t) => `Affichage de ${s} sur ${t} hôpitaux en Inde`,
    resetFilter: 'Réinitialiser',
    noMatches: 'Aucun hôpital ne correspond à ces critères.',
    freeReviewBadge: 'Avis Gratuit',
    viewEnquireBtn: 'Voir & Contacter →',
    websiteBtn: 'Site Web ↗',
    tabs: {
      all: 'Tous',
      free: 'Avis / Consultation Gratuite',
      Cardiology: 'Cardiologie',
      Oncology: 'Oncologie',
      Orthopedics: 'Orthopédie',
      ENT: 'ORL (ENT)',
      ayush: 'Ayurveda & AYUSH',
      Ophthalmology: 'Ophtalmologie',
      Neurosciences: 'Neurosciences',
    },
  },
  de: {
    badge: 'Interaktive Kliniksuche · 0% Provision',
    heading: 'Spitzenkliniken in Ganz Indien Suchen & Vergleichen',
    subheading:
      'Vollständige Klinikprofile, echte Campus-Fotogalerien, offizielle Websites, HNO- & Fachabteilungen sowie Direktanfragen ohne Login.',
    browseAllBtn: 'Alle Kliniken in Indien ansehen →',
    placeholder: 'Klinikname, Stadt, Kardiologie, HNO, Onkologie, Ayurveda…',
    searchBtn: 'Kliniken suchen',
    citiesLabel: 'Städte:',
    allCities: 'Alle Städte',
    loadingLabel: 'Indische Kliniken werden geladen…',
    showingCount: (s, t) => `${s} von ${t} passenden Kliniken in Indien`,
    resetFilter: 'Filter zurücksetzen',
    noMatches: 'Keine Kliniken für diese Auswahl gefunden.',
    freeReviewBadge: 'Gratis-Prüfung',
    viewEnquireBtn: 'Profil & Anfrage →',
    websiteBtn: 'Website ↗',
    tabs: {
      all: 'Alle Kliniken',
      free: 'Gratis-Befundprüfung',
      Cardiology: 'Kardiologie',
      Oncology: 'Onkologie',
      Orthopedics: 'Orthopädie',
      ENT: 'HNO (ENT)',
      ayush: 'Ayurveda & AYUSH',
      Ophthalmology: 'Augenheilkunde',
      Neurosciences: 'Neuromedizin',
    },
  },
  nl: {
    badge: 'Interactieve Ziekenhuiszoeker · 0% Commissie',
    heading: 'Zoek & Vergelijk Topziekenhuizen in Heel India',
    subheading:
      'Bekijk volledige profielen, echte campusfoto’s, officiële websites, KNO- & specialismenlijsten en stuur directe aanvragen zonder inloggen.',
    browseAllBtn: 'Bekijk Alle Indiase Ziekenhuizen →',
    placeholder: 'Zoek ziekenhuis, stad, Cardiologie, KNO, Oncologie, Ayurveda…',
    searchBtn: 'Ziekenhuizen Zoeken',
    citiesLabel: 'Steden:',
    allCities: 'Alle Steden',
    loadingLabel: 'Indiase ziekenhuizen laden…',
    showingCount: (s, t) => `${s} van ${t} Indiase ziekenhuizen getoond`,
    resetFilter: 'Filter wissen',
    noMatches: 'Geen ziekenhuizen gevonden voor deze combinatie.',
    freeReviewBadge: 'Gratis Beoordeling',
    viewEnquireBtn: 'Bekijk & Vraag Aan →',
    websiteBtn: 'Website ↗',
    tabs: {
      all: 'Alle Ziekenhuizen',
      free: 'Gratis Beoordeling',
      Cardiology: 'Cardiologie',
      Oncology: 'Oncologie',
      Orthopedics: 'Orthopedie',
      ENT: 'KNO (ENT)',
      ayush: 'Ayurveda & AYUSH',
      Ophthalmology: 'Oogheelkunde',
      Neurosciences: 'Neurologie',
    },
  },
  ar: {
    badge: 'باحث المستشفيات التفاعلي · بدون عمولة 0%',
    heading: 'ابحث وقارن بين أفضل المستشفيات المعتمدة في الهند',
    subheading:
      'اطّلع على تفاصيل المستشفى الكاملة، وعروض صور المباني الحقيقية، والمواقع الرسمية، وتخصصات الأنف والأذن والحنجرة، وأرسل استفسارك مباشرة بدون تسجيل دخول.',
    browseAllBtn: 'تصفح جميع مستشفيات الهند ←',
    placeholder: 'ابحث باسم المستشفى، المدينة، القلب، أنف وأذن وحنجرة، الأورام…',
    searchBtn: 'البحث عن المستشفيات',
    citiesLabel: 'المدن:',
    allCities: 'جميع المدن',
    loadingLabel: 'جارٍ تحميل المستشفيات الهندية المطابقة…',
    showingCount: (s, t) => `عرض ${s} من أصل ${t} مستشفى في الهند`,
    resetFilter: 'إعادة ضبط الفلتر',
    noMatches: 'لا توجد مستشفيات مطابقة لهذا الاختيار.',
    freeReviewBadge: 'مراجعة مجانية',
    viewEnquireBtn: 'التفاصيل والاستفسار ←',
    websiteBtn: 'الموقع الرسمي ↗',
    tabs: {
      all: 'جميع المستشفيات',
      free: 'مراجعة / استشارة مجانية',
      Cardiology: 'أمراض القلب',
      Oncology: 'الأورام',
      Orthopedics: 'العظام والمفاصل',
      ENT: 'أنف وأذن وحنجرة (ENT)',
      ayush: 'الأيورفيدا والطب التكاملي',
      Ophthalmology: 'طب العيون',
      Neurosciences: 'الأعصاب',
    },
  },
  sv: {
    badge: 'Interaktiv Sjukhussökning · 0% Provision',
    heading: 'Sök & Jämför Toppsjukhus i Hela Indien',
    subheading:
      'Se fullständiga sjukhusprofiler, äkta campusfoton, officiella webbplatser, ÖNH- & specialistlistor och skicka direktförfrågningar utan inloggning.',
    browseAllBtn: 'Visa Alla Indiska Sjukhus →',
    placeholder: 'Sök sjukhus, stad, Kardiologi, ÖNH, Onkologi, Ayurveda…',
    searchBtn: 'Sök Sjukhus',
    citiesLabel: 'Städer:',
    allCities: 'Alla Städer',
    loadingLabel: 'Laddar matchande indiska sjukhus…',
    showingCount: (s, t) => `Visar ${s} av ${t} indiska sjukhus`,
    resetFilter: 'Återställ filter',
    noMatches: 'Inga sjukhus matchade denna kombination.',
    freeReviewBadge: 'Fri Bedömning',
    viewEnquireBtn: 'Visa & Fråga →',
    websiteBtn: 'Webbplats ↗',
    tabs: {
      all: 'Alla Sjukhus',
      free: 'Fri Bedömning / Konsultation',
      Cardiology: 'Kardiologi',
      Oncology: 'Onkologi',
      Orthopedics: 'Ortopedi',
      ENT: 'ÖNH (ENT)',
      ayush: 'Ayurveda & AYUSH',
      Ophthalmology: 'Ögonvård',
      Neurosciences: 'Neurovetenskap',
    },
  },
};

const QUICK_FILTER_IDS = [
  'all',
  'free',
  'Cardiology',
  'Oncology',
  'Orthopedics',
  'ENT',
  'ayush',
  'Ophthalmology',
  'Neurosciences',
] as const;

const TOP_CITIES = [
  'New Delhi',
  'Gurugram',
  'Noida',
  'Chandigarh',
  'Mohali',
  'Panchkula',
  'Mumbai',
  'Bengaluru',
  'Chennai',
  'Hyderabad',
  'Kolkata',
  'Pune',
  'Ahmedabad',
  'Kochi',
  'Jaipur',
  'Coimbatore',
  'Lucknow',
];

function safeWebUrl(raw?: string | null): string | null {
  if (!raw || !raw.trim()) return null;
  const s = /^https?:\/\//i.test(raw.trim())
    ? raw.trim()
    : `https://${raw.trim()}`;
  try {
    const u = new URL(s);
    return u.protocol === 'https:' || u.protocol === 'http:'
      ? u.toString()
      : null;
  } catch {
    return null;
  }
}

export function IndiaCareExplorer() {
  const { locale, href } = useLocale();
  const copy = EXPLORER_COPY[locale] ?? EXPLORER_COPY.en;
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [city, setCity] = useState('');
  const [items, setItems] = useState<HospitalCard[]>([]);
  const [total, setTotal] = useState<number>(158);
  const [loading, setLoading] = useState(true);

  const loadHospitals = useCallback(
    async (filterId: string, cityVal: string) => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          role: 'HOSPITAL',
          countryCodes: 'IN',
          sort: 'featured_rating',
          limit: '8',
          lang: locale,
        });
        if (cityVal) params.set('cityNames', cityVal);
        if (filterId === 'free') params.set('freeConsult', 'true');
        else if (filterId === 'ayush')
          params.set(
            'hospitalType',
            'Ayurveda & Integrative Medicine,Ayurveda & Eye Specialty,Ayurveda & Yoga / Naturopathy,Yoga & Naturopathy,Homoeopathy',
          );
        else if (filterId !== 'all') params.set('specialty', filterId);

        const res = await fetch(
          `${API_URL}/directory/search?${params.toString()}`,
          {
            cache: 'no-store',
          },
        );
        if (!res.ok) return;
        const data = (await res.json()) as {
          items?: HospitalCard[];
          total?: number;
        };
        setItems(data.items ?? []);
        setTotal(data.total ?? 0);
      } catch {
        setItems([]);
      } finally {
        setLoading(false);
      }
    },
    [locale],
  );

  useEffect(() => {
    void loadHospitals(activeFilter, city);
  }, [activeFilter, city, loadHospitals]);

  function onSearch(e: FormEvent) {
    e.preventDefault();
    router.push(
      href(
        buildDirectorySeoPath({
          role: 'HOSPITAL',
          countries: ['IN'],
          query: query.trim(),
        }),
      ),
    );
  }

  return (
    <section
      className="border-y bg-gradient-to-b from-teal-50/70 via-white to-white py-10 sm:py-12"
      style={{ borderColor: 'var(--cms-border)' }}
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white"
              style={{ backgroundColor: 'var(--cms-primary)' }}
            >
              {copy.badge}
            </span>
            <h2 className="cms-heading mt-3 text-2xl font-bold text-slate-900 sm:text-3xl">
              {copy.heading}
            </h2>
            <p className="mt-1.5 text-sm" style={{ color: 'var(--cms-muted)' }}>
              {copy.subheading}
            </p>
          </div>
          <Link
            href={href(
              buildDirectorySeoPath({
                role: 'HOSPITAL',
                countries: ['IN'],
              }),
            )}
            className="shrink-0 rounded-full border bg-white px-5 py-2.5 text-xs font-bold shadow-xs transition hover:border-[var(--cms-primary)]"
            style={{
              borderColor: 'var(--cms-border)',
              color: 'var(--cms-primary)',
            }}
          >
            {copy.browseAllBtn}
          </Link>
        </div>

        {/* Search Form */}
        <form
          onSubmit={onSearch}
          className="mt-5 flex flex-col gap-2.5 rounded-2xl border bg-white p-2.5 shadow-sm sm:flex-row"
          style={{ borderColor: 'var(--cms-border)' }}
        >
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={copy.placeholder}
            className="w-full flex-1 rounded-xl px-4 py-2.5 text-sm outline-none"
          />
          <button
            type="submit"
            className="shrink-0 rounded-xl px-6 py-2.5 text-sm font-bold text-white shadow-xs transition hover:opacity-95"
            style={{ backgroundColor: 'var(--cms-primary)' }}
          >
            {copy.searchBtn}
          </button>
        </form>

        {/* Specialty Tabs */}
        <div className="mt-4 flex flex-wrap gap-2">
          {QUICK_FILTER_IDS.map((id) => {
            const active = activeFilter === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveFilter(id)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'border-[var(--cms-primary)] bg-[var(--cms-primary)] text-white shadow-xs'
                    : 'bg-white text-slate-700 hover:bg-slate-50'
                }`}
                style={active ? undefined : { borderColor: 'var(--cms-border)' }}
              >
                {copy.tabs[id] || id}
              </button>
            );
          })}
        </div>

        {/* City Quick Filter Pills */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span
            className="mr-1 text-[11px] font-bold uppercase tracking-wider"
            style={{ color: 'var(--cms-muted)' }}
          >
            {copy.citiesLabel}
          </span>
          <button
            type="button"
            onClick={() => setCity('')}
            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
              city === ''
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {copy.allCities}
          </button>
          {TOP_CITIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCity(city === c ? '' : c)}
              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                city === c
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        {/* Live Count Bar */}
        <div
          className="mt-5 flex items-center justify-between text-xs font-medium"
          style={{ color: 'var(--cms-muted)' }}
        >
          <span>
            {loading ? copy.loadingLabel : copy.showingCount(items.length, total)}
          </span>
          {activeFilter !== 'all' || city ? (
            <button
              type="button"
              onClick={() => {
                setActiveFilter('all');
                setCity('');
              }}
              className="font-semibold underline"
              style={{ color: 'var(--cms-primary)' }}
            >
              {copy.resetFilter}
            </button>
          ) : null}
        </div>

        {/* Live Hospital Cards Grid */}
        {loading ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((k) => (
              <div
                key={k}
                className="h-72 animate-pulse rounded-2xl border bg-slate-100"
                style={{ borderColor: 'var(--cms-border)' }}
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div
            className="mt-4 rounded-2xl border bg-white p-8 text-center text-sm"
            style={{
              borderColor: 'var(--cms-border)',
              color: 'var(--cms-muted)',
            }}
          >
            {copy.noMatches}
          </div>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {items.map((it) => {
              const img = resolveProfileImageSrc(
                it.avatarKey,
                it.hospitalMeta?.imageUrl,
              );
              const detailHref = href(`/directory/${it.slug || it.id}`);
              const web = safeWebUrl(it.hospitalMeta?.website);
              const photoCount = it.hospitalMeta?.photoCount ?? 0;
              return (
                <article
                  key={it.id}
                  className="flex flex-col overflow-hidden rounded-2xl border bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
                  style={{ borderColor: 'var(--cms-border)' }}
                >
                  <Link
                    href={detailHref}
                    className="relative block h-36 w-full overflow-hidden bg-slate-100"
                  >
                    {img && isCampusPhotoSrc(img) ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={img}
                        alt={it.displayName || 'Hospital'}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div
                        className="flex h-full w-full items-center justify-center text-2xl font-bold text-white"
                        style={{ backgroundColor: 'var(--cms-primary)' }}
                      >
                        {(it.displayName || 'H').slice(0, 1)}
                      </div>
                    )}
                    {it.hospitalMeta?.hasFreeOption ? (
                      <span className="absolute left-2 top-2 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
                        {copy.freeReviewBadge}
                      </span>
                    ) : null}
                    {photoCount > 1 ? (
                      <span className="absolute bottom-2 right-2 rounded-full bg-slate-900/75 px-2 py-0.5 text-[10px] font-semibold text-white">
                        📷 {photoCount}
                      </span>
                    ) : null}
                  </Link>

                  <div className="flex flex-1 flex-col p-3.5">
                    <p
                      className="truncate text-[11px] font-semibold"
                      style={{ color: 'var(--cms-primary)' }}
                    >
                      {it.hospitalType || 'Multi-Specialty Hospital'}
                    </p>
                    <Link
                      href={detailHref}
                      className="mt-1 line-clamp-2 text-sm font-bold text-slate-900 hover:underline"
                    >
                      {it.displayName}
                    </Link>
                    <p
                      className="mt-1 text-xs"
                      style={{ color: 'var(--cms-muted)' }}
                    >
                      {[it.location?.city, it.location?.state]
                        .filter(Boolean)
                        .join(', ')}
                    </p>

                    <div
                      className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-[11px]"
                      style={{ borderColor: 'var(--cms-border)' }}
                    >
                      <Link
                        href={detailHref}
                        className="font-bold hover:underline"
                        style={{ color: 'var(--cms-primary)' }}
                      >
                        {copy.viewEnquireBtn}
                      </Link>
                      {web ? (
                        <a
                          href={web}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-slate-600 hover:text-slate-900 hover:underline"
                        >
                          {copy.websiteBtn}
                        </a>
                      ) : null}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
