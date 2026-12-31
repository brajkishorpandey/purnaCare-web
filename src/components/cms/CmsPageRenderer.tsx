import Link from 'next/link';
import {
  CmsPage,
  CmsSection,
  CmsSiteSettings,
  PublicRole,
  resolveMediaUrl,
  safeHref,
} from '@/lib/cms';
import { SiteLocale, getDictionary, localePath } from '@/lib/i18n';
import { CmsDataTableClient } from './CmsDataTableClient';
import { CmsIcon } from './CmsIcon';

type AnyObj = Record<string, unknown>;

function str(val: unknown): string {
  return typeof val === 'string' ? val : '';
}

function arr(val: unknown): AnyObj[] {
  return Array.isArray(val) ? (val as AnyObj[]) : [];
}

function strArr(val: unknown): string[] {
  return Array.isArray(val) ? val.map((item) => String(item)) : [];
}

function cta(
  val: unknown,
  locale: SiteLocale = 'en',
): { label: string; href: string } | null {
  if (!val || typeof val !== 'object' || Array.isArray(val)) return null;
  const record = val as AnyObj;
  const dict = getDictionary(locale);
  const rawLabel = str(record.label).trim();
  const rawHref = str(record.href).trim();
  if (!rawLabel || !rawHref) return null;
  const safe =
    safeHref(rawHref) === '/medical-tourism'
      ? '/treatment-in-india'
      : safeHref(rawHref);
  const label = rawLabel.replace(
    /Medical Tourism/gi,
    dict.nav.treatmentInIndia,
  );
  return { label, href: localePath(locale, safe) };
}

const ROLE_DESCRIPTIONS: Record<
  string,
  { icon: string; desc: string; i18n?: Partial<Record<SiteLocale, string>> }
> = {
  PATIENT: {
    icon: 'heart',
    desc: 'Organize care preferences, medical travel context, and location details free of charge.',
    i18n: {
      cn: '免费管理个人就医偏好、跨境诊疗需求与所在城市信息，并可向指定医护角色发布护理需求。',
      hi: 'अपनी उपचार प्राथमिकताएँ, चिकित्सा यात्रा विवरण और स्थान जानकारी निःशुल्क प्रबंधित करें।',
      es: 'Organice sus preferencias de salud, viajes médicos y ubicación de forma gratuita.',
      fr: 'Organisez gratuitement vos préférences de soins, déplacements médicaux et coordonnées.',
      de: 'Verwalten Sie Behandlungspräferenzen, Gesundheitsreisen und Standortdaten kostenlos.',
      nl: 'Beheer uw zorgvoorkeuren, medische reisplannen en locatiegegevens volledig gratis.',
      ar: 'نظّم تفضيلات الرعاية الصحية وتفاصيل السفر العلاجي وموقعك مجاناً بالكامل.',
      sv: 'Hantera vårdpreferenser, medicinska resor och platsuppgifter helt kostnadsfritt.',
    },
  },
  HOSPITAL: {
    icon: 'hospital',
    desc: 'Present departments, international patient desks, and optional indicative package ranges.',
    i18n: {
      cn: '展示重点临床科室、真实院区图集、国际患者服务部、官方网站及参考治疗套餐。',
      hi: 'विभाग, अंतर्राष्ट्रीय रोगी सहायता डेस्क, फ़ोटो गैलरी और वैकल्पिक पैकेज विवरण प्रदर्शित करें।',
      es: 'Presente departamentos, atención a pacientes internacionales, fotos y tarifas orientativas.',
      fr: 'Présentez vos services cliniques, bureau international, galerie photos et tarifs indicatifs.',
      de: 'Präsentieren Sie Fachabteilungen, International Patient Desk, Fotos und Richtpreise.',
      nl: 'Presenteer afdelingen, internationale patiëntenbalie, fotogalerij en richtprijzen.',
      ar: 'اعرض الأقسام الطبية ومكتب المرضى الدوليين وصور المستشفى والباقات العلاجية التقريبية.',
      sv: 'Presentera kliniker, internationell patientmottagning, fotogalleri och prisindikationer.',
    },
  },
  DOCTOR: {
    icon: 'stethoscope',
    desc: 'Share specialties, languages spoken, consultation modes, and optional fee context.',
    i18n: {
      cn: '展示临床专科特长、问诊语言、线上/线下会诊方式及透明参考诊金，拓展全球患者。',
      hi: 'विशेषज्ञताएँ, भाषाएँ, परामर्श माध्यम और वैकल्पिक शुल्क जानकारी साझा करें।',
      es: 'Comparta especialidades, idiomas, modalidades de consulta y honorarios orientativos.',
      fr: 'Partagez vos spécialités, langues parlées, modes de consultation et honoraires indicatifs.',
      de: 'Teilen Sie Fachgebiete, Sprachen, Sprechstundenoptionen und Honorarhinweise.',
      nl: 'Deel specialismen, gesproken talen, consultopties en indicatieve tarieven.',
      ar: 'شارك التخصصات الطبية واللغات وطرق الاستشارة والرسوم التقريبية بشفافية.',
      sv: 'Dela specialiteter, språk, konsultationsformer och valfria arvodesuppgifter.',
    },
  },
  NURSE: {
    icon: 'activity',
    desc: 'Outline clinical bedside skills and optional hourly, shift, weekly, or monthly rates.',
    i18n: {
      cn: '展示重症及术后临床护理技能，提供按小时、班次、按周或按月的自由执业参考报价。',
      hi: 'क्लिनिकल नर्सिंग कौशल और वैकल्पिक प्रति घंटा, शिफ़्ट, साप्ताहिक या मासिक शुल्क दर्ज करें।',
      es: 'Detalle habilidades clínicas y tarifas opcionales por hora, turno, semana o mes.',
      fr: 'Détaillez vos compétences cliniques et tarifs horaires, par garde, hebdomadaires ou mensuels.',
      de: 'Beschreiben Sie Pflegekompetenzen sowie optionale Stunden-, Schicht- oder Monatssätze.',
      nl: 'Beschrijf verpleegkundige vaardigheden en optionele uur-, dienst-, week- of maandtarieven.',
      ar: 'وضّح مهارات التمريض السريري والأسعار الاختيارية بالساعة أو المناوبة أو الأسبوع أو الشهر.',
      sv: 'Beskriv kliniska omvårdnadskompetenser samt tim-, skift-, vecko- eller månadsarvoden.',
    },
  },
  CAREGIVER: {
    icon: 'hand-heart',
    desc: 'Support recovery routines, elder care, companionship, and non-clinical daily needs.',
    i18n: {
      cn: '提供术后日常康复协助、老年居家照护、陪护陪伴及日常生活起居支持，免费接单。',
      hi: 'रिकवरी दिनचर्या, बुज़ुर्गों की देखभाल, साथ और दैनिक घरेलू सहायता सेवाएँ प्रदान करें।',
      es: 'Apoye rutinas de recuperación, cuidado de mayores, compañía y asistencia diaria.',
      fr: 'Accompagnez la convalescence, l’aide aux seniors et les besoins quotidiens à domicile.',
      de: 'Unterstützen Sie Genesungsalltag, Seniorenbetreuung, Begleitung und häusliche Pflege.',
      nl: 'Ondersteun herstelroutines, ouderenzorg, gezelschap en dagelijkse hulp aan huis.',
      ar: 'قدّم دعم التعافي اليومي ورعاية كبار السن والمرافقة والمساعدة المنزلية اليومية.',
      sv: 'Stöd återhämtning, äldreomsorg, sällskap och dagliga praktiska behov i hemmet.',
    },
  },
  PHYSIOTHERAPIST: {
    icon: 'activity',
    desc: 'Detail mobility, orthopedic, neuro, or home-visit rehabilitation support.',
    i18n: {
      cn: '展示骨科术后康复、神经康复、运动功能恢复及上门物理治疗服务，直连康复患者。',
      hi: 'मोबिलिटी, ऑर्थोपेडिक, न्यूरो या होम-विज़िट फ़िज़ियोथेरेपी पुनर्वास सेवाएँ साझा करें।',
      es: 'Detalle rehabilitación motora, ortopédica, neurológica o fisioterapia a domicilio.',
      fr: 'Présentez vos soins de rééducation motrice, orthopédique, neurologique ou à domicile.',
      de: 'Beschreiben Sie Mobilitäts-, Orthopädie-, Neuro- oder Hausbesuchs-Physiotherapie.',
      nl: 'Beschrijf mobiliteits-, orthopedische, neurologische of fysiotherapie aan huis.',
      ar: 'اعرض خدمات التأهيل الحركي والعظمي والعصبي وجلسات العلاج الطبيعي المنزلية.',
      sv: 'Beskriv rörlighets-, ortopedisk, neurologisk eller hembesöksbaserad fysioterapi.',
    },
  },
  MEDICAL_TOURISM_FACILITATOR: {
    icon: 'globe',
    desc: 'Coordinate appointments, travel logistics, and patient accompaniment across borders.',
  },
  TRAVEL_AGENCY: {
    icon: 'plane',
    desc: 'Assist travelling patients and families with itineraries, visas, and airport transfers.',
  },
  HOTEL: {
    icon: 'bed',
    desc: 'Describe recovery-friendly, quiet, accessible stays near treatment centers.',
  },
  AMBULANCE: {
    icon: 'ambulance',
    desc: 'List patient transport readiness, local transfers, and non-emergency mobility options.',
  },
  VOLUNTEER: {
    icon: 'users',
    desc: 'Offer compassionate language help, local guidance, or community support.',
  },
};

function sectionBgStyle(tone: string): React.CSSProperties {
  switch (tone) {
    case 'surface':
      return { backgroundColor: 'var(--cms-surface)' };
    case 'tint':
      return { backgroundColor: 'var(--cms-tint)' };
    case 'brand':
      return {
        background:
          'linear-gradient(135deg, var(--cms-primary-dark) 0%, var(--cms-primary) 58%, var(--cms-secondary) 100%)',
        color: '#ffffff',
      };
    case 'default':
    default:
      return { backgroundColor: 'var(--cms-bg)' };
  }
}

export function CmsPageRenderer({
  page,
  settings,
  roles,
  locale = 'en',
  afterHero,
}: {
  page: CmsPage;
  settings: CmsSiteSettings;
  roles: PublicRole[];
  locale?: SiteLocale;
  afterHero?: React.ReactNode;
}) {
  let heroRendered = false;
  return (
    <div className="flex flex-col">
      {page.sections.map((section) => {
        const showAfter = !heroRendered && section.type === 'HERO';
        if (showAfter) heroRendered = true;
        return (
          <div key={section.id} id={`section-${section.id}`}>
            <SectionBlock
              section={section}
              settings={settings}
              roles={roles}
              pageSlug={page.isHome ? 'home' : page.slug}
              locale={locale}
            />
            {showAfter && afterHero ? afterHero : null}
          </div>
        );
      })}
      {!heroRendered && afterHero ? afterHero : null}
    </div>
  );
}

function SectionBlock({
  section,
  settings,
  roles,
  pageSlug,
  locale,
}: {
  section: CmsSection;
  settings: CmsSiteSettings;
  roles: PublicRole[];
  pageSlug: string;
  locale: SiteLocale;
}) {
  const c = section.content || {};
  const isBrand = section.bgTone === 'brand';
  const style = sectionBgStyle(section.bgTone);

  switch (section.type) {
    case 'HERO':
      return (
        <HeroSection
          content={c}
          style={style}
          pageSlug={pageSlug}
          locale={locale}
        />
      );
    case 'STATS':
      return <StatsSection content={c} style={style} />;
    case 'FEATURE_GRID':
      return <FeatureGridSection content={c} style={style} locale={locale} />;
    case 'IMAGE_TEXT':
      return <ImageTextSection content={c} style={style} locale={locale} />;
    case 'STEPS':
      return <StepsSection content={c} style={style} />;
    case 'ROLE_SHOWCASE':
      return (
        <RoleShowcaseSection
          content={c}
          style={style}
          roles={roles}
          locale={locale}
        />
      );
    case 'FAQ':
      return <FaqSection content={c} style={style} />;
    case 'RICH_TEXT':
      return <RichTextSection content={c} style={style} />;
    case 'CONTACT_INFO':
      return (
        <ContactInfoSection
          content={c}
          style={style}
          settings={settings}
          locale={locale}
        />
      );
    case 'CTA_BANNER':
      return (
        <CtaBannerSection
          content={c}
          style={style}
          isBrand={isBrand}
          locale={locale}
        />
      );
    case 'DATA_TABLE':
      return (
        <CmsDataTableClient content={c} style={style} locale={locale} />
      );
    default:
      return null;
  }
}

function SectionHeading({
  eyebrow,
  heading,
  subheading,
  centered = false,
}: {
  eyebrow?: string;
  heading?: string;
  subheading?: string;
  centered?: boolean;
}) {
  if (!eyebrow && !heading && !subheading) return null;
  return (
    <div className={centered ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}>
      {eyebrow ? (
        <p
          className="text-xs font-semibold uppercase tracking-[0.18em]"
          style={{ color: 'var(--cms-primary)' }}
        >
          {eyebrow}
        </p>
      ) : null}
      {heading ? (
        <h2 className="cms-heading mt-2.5 text-3xl font-semibold leading-tight sm:text-4xl">
          {heading}
        </h2>
      ) : null}
      {subheading ? (
        <p className="mt-3.5 text-base leading-relaxed" style={{ color: 'var(--cms-muted)' }}>
          {subheading}
        </p>
      ) : null}
    </div>
  );
}

function HeroSection({
  content,
  style,
  locale = 'en',
}: {
  content: AnyObj;
  style: React.CSSProperties;
  pageSlug?: string;
  locale?: SiteLocale;
}) {
  const dict = getDictionary(locale);
  const layout = str(content.layout) || 'split';
  const eyebrow = str(content.eyebrow);
  const badgeText = str(content.badgeText);
  const headline = str(content.headline).replace(
    /Medical Tourism/gi,
    dict.nav.treatmentInIndia,
  );
  const subheadline = str(content.subheadline).replace(
    /Medical Tourism/gi,
    dict.nav.treatmentInIndia,
  );
  const primary = cta(content.primaryCta, locale);
  const secondary = cta(content.secondaryCta, locale);
  const imageUrl = resolveMediaUrl(str(content.imageUrl));
  const imageAlt = str(content.imageAlt);

  if (layout === 'centered' || !imageUrl) {
    return (
      <section className="relative overflow-hidden border-b" style={{ ...style, borderColor: 'var(--cms-border)' }}>
        <div
          className="pointer-events-none absolute -top-24 left-1/2 h-72 w-[48rem] -translate-x-1/2 rounded-full opacity-25 blur-3xl"
          style={{ background: 'radial-gradient(circle, var(--cms-accent) 0%, transparent 70%)' }}
          aria-hidden="true"
        />
        <div className="relative mx-auto max-w-4xl px-4 py-16 text-center sm:px-6 sm:py-22">
          {badgeText ? (
            <span
              className="mb-4 inline-flex items-center gap-2 rounded-full border bg-white/80 px-4 py-1.5 text-xs font-semibold shadow-sm"
              style={{ borderColor: 'var(--cms-border)', color: 'var(--cms-primary-dark)' }}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: 'var(--cms-accent)' }}
              />
              {badgeText}
            </span>
          ) : null}
          {eyebrow ? (
            <p
              className="text-xs font-semibold uppercase tracking-[0.2em]"
              style={{ color: 'var(--cms-primary)' }}
            >
              {eyebrow}
            </p>
          ) : null}
          <h1 className="cms-heading mt-3 text-4xl font-semibold leading-[1.1] sm:text-5xl">
            {headline}
          </h1>
          {subheadline ? (
            <p
              className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed"
              style={{ color: 'var(--cms-muted)' }}
            >
              {subheadline}
            </p>
          ) : null}
          {primary || secondary ? (
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              {primary ? (
                <Link
                  href={primary.href}
                  className="px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95"
                  style={{
                    backgroundColor: 'var(--cms-primary)',
                    borderRadius: 'var(--cms-btn-radius)',
                  }}
                >
                  {primary.label}
                </Link>
              ) : null}
              {secondary ? (
                <Link
                  href={secondary.href}
                  className="border bg-white px-6 py-3.5 text-sm font-semibold transition hover:opacity-85"
                  style={{
                    borderColor: 'var(--cms-border)',
                    color: 'var(--cms-primary-dark)',
                    borderRadius: 'var(--cms-btn-radius)',
                  }}
                >
                  {secondary.label}
                </Link>
              ) : null}
            </div>
          ) : null}
        </div>
      </section>
    );
  }

  return (
    <section
      className="relative overflow-hidden border-b"
      style={{ ...style, borderColor: 'var(--cms-border)' }}
    >
      <div
        className="pointer-events-none absolute right-[-6rem] top-[-6rem] h-96 w-96 rounded-full opacity-20 blur-3xl"
        style={{ background: 'radial-gradient(circle, var(--cms-accent) 0%, transparent 70%)' }}
        aria-hidden="true"
      />
      <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:py-20">
        <div className="lg:col-span-6">
          {badgeText ? (
            <span
              className="mb-5 inline-flex items-center gap-2 rounded-full border bg-white px-3.5 py-1.5 text-xs font-semibold shadow-sm"
              style={{ borderColor: 'var(--cms-border)', color: 'var(--cms-primary-dark)' }}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: 'var(--cms-accent)' }}
              />
              {badgeText}
            </span>
          ) : null}
          {eyebrow ? (
            <p
              className="text-xs font-semibold uppercase tracking-[0.2em]"
              style={{ color: 'var(--cms-primary)' }}
            >
              {eyebrow}
            </p>
          ) : null}
          <h1 className="cms-heading mt-3 text-4xl font-semibold leading-[1.08] sm:text-5xl">
            {headline}
          </h1>
          {subheadline ? (
            <p className="mt-5 text-lg leading-relaxed" style={{ color: 'var(--cms-muted)' }}>
              {subheadline}
            </p>
          ) : null}
          {primary || secondary ? (
            <div className="mt-8 flex flex-wrap gap-3">
              {primary ? (
                <Link
                  href={primary.href}
                  className="px-6 py-3.5 text-sm font-semibold text-white shadow-md transition hover:-translate-y-0.5 hover:opacity-95"
                  style={{
                    backgroundColor: 'var(--cms-primary)',
                    borderRadius: 'var(--cms-btn-radius)',
                  }}
                >
                  {primary.label}
                </Link>
              ) : null}
              {secondary ? (
                <Link
                  href={secondary.href}
                  className="border bg-white px-6 py-3.5 text-sm font-semibold transition hover:bg-[var(--cms-tint)]"
                  style={{
                    borderColor: 'var(--cms-border)',
                    color: 'var(--cms-primary-dark)',
                    borderRadius: 'var(--cms-btn-radius)',
                  }}
                >
                  {secondary.label}
                </Link>
              ) : null}
            </div>
          ) : null}

          <div
            className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold"
            style={{ color: 'var(--cms-muted)' }}
          >
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              {dict.home.trustFree}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              {dict.home.trustPrivacy}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              {dict.home.trust2fa}
            </span>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div
            className="relative overflow-hidden border bg-white p-2.5 shadow-2xl"
            style={{
              borderColor: 'var(--cms-border)',
              borderRadius: 'calc(var(--cms-image-radius) + 0.375rem)',
            }}
          >
            <div
              className="aspect-[16/10] w-full overflow-hidden"
              style={{ borderRadius: 'var(--cms-image-radius)' }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageUrl}
                alt={imageAlt || headline}
                className="h-full w-full object-cover"
              />
            </div>
            <div
              className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-xs"
              style={{ backgroundColor: 'var(--cms-bg)' }}
            >
              <span
                className="font-bold"
                style={{ color: 'var(--cms-primary-dark)' }}
              >
                {dict.home.photoCaption}
              </span>
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-semibold text-emerald-800">
                {dict.home.zeroCommission}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function StatsSection({ content, style }: { content: AnyObj; style: React.CSSProperties }) {
  const items = arr(content.items);
  return (
    <section className="border-b py-14 sm:py-16" style={{ ...style, borderColor: 'var(--cms-border)' }}>
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow={str(content.eyebrow)}
          heading={str(content.heading)}
          centered
        />
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((item, idx) => (
            <div
              key={idx}
              className="border p-6 text-center shadow-sm"
              style={{
                backgroundColor: 'var(--cms-bg)',
                borderColor: 'var(--cms-border)',
                borderRadius: 'var(--cms-card-radius)',
              }}
            >
              <p
                className="cms-heading text-4xl font-semibold"
                style={{ color: 'var(--cms-primary)' }}
              >
                {str(item.value)}
              </p>
              <p className="mt-2 text-sm font-semibold">{str(item.label)}</p>
              {str(item.detail) ? (
                <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--cms-muted)' }}>
                  {str(item.detail)}
                </p>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function FeatureGridSection({
  content,
  style,
  locale = 'en',
}: {
  content: AnyObj;
  style: React.CSSProperties;
  locale?: SiteLocale;
}) {
  const items = arr(content.items);
  const cols = Number(content.columns) === 2 ? 'md:grid-cols-2' : 'md:grid-cols-2 lg:grid-cols-3';

  return (
    <section className="py-16 sm:py-20" style={style}>
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow={str(content.eyebrow)}
          heading={str(content.heading)}
          subheading={str(content.subheading)}
        />
        <div className={`mt-10 grid gap-5 ${cols}`}>
          {items.map((item, idx) => {
            const rawHref = str(item.href);
            const normalizedHref =
              safeHref(rawHref) === '/medical-tourism'
                ? '/treatment-in-india'
                : safeHref(rawHref);
            return (
              <article
                key={idx}
                className="flex flex-col border bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                style={{
                  borderColor: 'var(--cms-border)',
                  borderRadius: 'var(--cms-card-radius)',
                  backgroundColor: 'var(--cms-surface)',
                }}
              >
                <span
                  className="inline-flex h-11 w-11 items-center justify-center rounded-2xl"
                  style={{
                    backgroundColor: 'var(--cms-tint)',
                    color: 'var(--cms-primary)',
                  }}
                >
                  <CmsIcon name={str(item.icon)} className="h-5 w-5" />
                </span>
                <h3 className="mt-5 text-lg font-semibold leading-snug">
                  {str(item.title)}
                </h3>
                <p
                  className="mt-2.5 flex-1 text-sm leading-relaxed"
                  style={{ color: 'var(--cms-muted)' }}
                >
                  {str(item.description)}
                </p>
                {rawHref ? (
                  <Link
                    href={localePath(locale, normalizedHref)}
                    className="mt-4 inline-flex items-center gap-1 text-sm font-semibold hover:underline"
                    style={{ color: 'var(--cms-primary)' }}
                  >
                    <span>{str(item.linkLabel) || '→'}</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                ) : null}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function ImageTextSection({
  content,
  style,
  locale = 'en',
}: {
  content: AnyObj;
  style: React.CSSProperties;
  locale?: SiteLocale;
}) {
  const imageUrl = resolveMediaUrl(str(content.imageUrl));
  const imageAlt = str(content.imageAlt);
  const imageLeft = str(content.imagePosition) !== 'right';
  const body = strArr(content.body);
  const bullets = strArr(content.bullets);
  const action = cta(content.cta, locale);

  return (
    <section className="border-y py-16 sm:py-20" style={{ ...style, borderColor: 'var(--cms-border)' }}>
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-14">
        <div className={`lg:col-span-6 ${imageLeft ? 'lg:order-1' : 'lg:order-2'}`}>
          {imageUrl ? (
            <div
              className="overflow-hidden border bg-white p-2 shadow-lg"
              style={{
                borderColor: 'var(--cms-border)',
                borderRadius: 'calc(var(--cms-image-radius) + 0.375rem)',
              }}
            >
              <div
                className="aspect-[4/3] w-full overflow-hidden"
                style={{ borderRadius: 'var(--cms-image-radius)' }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageUrl}
                  alt={imageAlt || str(content.heading)}
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          ) : null}
        </div>
        <div className={`lg:col-span-6 ${imageLeft ? 'lg:order-2' : 'lg:order-1'}`}>
          <SectionHeading
            eyebrow={str(content.eyebrow)}
            heading={str(content.heading)}
          />
          <div className="mt-4 space-y-3.5 text-base leading-relaxed" style={{ color: 'var(--cms-muted)' }}>
            {body.map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
          </div>
          {bullets.length ? (
            <ul className="mt-6 space-y-2.5 text-sm">
              {bullets.map((bullet, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span
                    className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white"
                    style={{ backgroundColor: 'var(--cms-primary)' }}
                  >
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                      <path d="M5 13l4 4L19 7" />
                    </svg>
                  </span>
                  <span className="leading-relaxed">{bullet}</span>
                </li>
              ))}
            </ul>
          ) : null}
          {action ? (
            <div className="mt-7">
              <Link
                href={action.href}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:opacity-95"
                style={{
                  backgroundColor: 'var(--cms-primary)',
                  borderRadius: 'var(--cms-btn-radius)',
                }}
              >
                <span>{action.label}</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function StepsSection({ content, style }: { content: AnyObj; style: React.CSSProperties }) {
  const items = arr(content.items);
  return (
    <section className="py-16 sm:py-20" style={style}>
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow={str(content.eyebrow)}
          heading={str(content.heading)}
          subheading={str(content.subheading)}
          centered
        />
        <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item, idx) => (
            <div
              key={idx}
              className="relative border p-6 shadow-sm"
              style={{
                backgroundColor: 'var(--cms-surface)',
                borderColor: 'var(--cms-border)',
                borderRadius: 'var(--cms-card-radius)',
              }}
            >
              <span
                className="inline-flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold text-white"
                style={{ backgroundColor: 'var(--cms-secondary)' }}
              >
                {str(item.number) || String(idx + 1).padStart(2, '0')}
              </span>
              <h3 className="mt-4 text-lg font-semibold">{str(item.title)}</h3>
              <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--cms-muted)' }}>
                {str(item.description)}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function RoleShowcaseSection({
  content,
  style,
  roles,
  locale = 'en',
}: {
  content: AnyObj;
  style: React.CSSProperties;
  roles: PublicRole[];
  locale?: SiteLocale;
}) {
  const dict = getDictionary(locale);
  const action = cta(content.cta, locale);
  const displayRoles = roles.length
    ? roles
    : Object.keys(ROLE_DESCRIPTIONS).map((code) => ({
        code,
        label: code
          .split('_')
          .map((part) => part[0] + part.slice(1).toLowerCase())
          .join(' '),
      }));

  return (
    <section className="border-y py-16 sm:py-20" style={{ ...style, borderColor: 'var(--cms-border)' }}>
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading
            eyebrow={str(content.eyebrow)}
            heading={str(content.heading)}
            subheading={str(content.subheading)}
          />
          {action ? (
            <Link
              href={action.href}
              className="shrink-0 border px-5 py-2.5 text-sm font-semibold transition hover:bg-[var(--cms-tint)]"
              style={{
                borderColor: 'var(--cms-primary)',
                color: 'var(--cms-primary-dark)',
                borderRadius: 'var(--cms-btn-radius)',
              }}
            >
              {action.label}
            </Link>
          ) : null}
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {displayRoles.map((role) => {
            const meta = ROLE_DESCRIPTIONS[role.code] ?? {
              icon: 'users',
              desc: 'Active community registration role with tailored profile fields.',
            };
            const roleKey = role.code as keyof typeof dict.roles;
            const localizedRoleTitle = dict.roles[roleKey] || role.label;
            return (
              <Link
                key={role.code}
                href={`${localePath(locale, '/auth/sign-up')}?role=${encodeURIComponent(role.code)}`}
                className="group flex items-start gap-3.5 border bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-[var(--cms-primary)] hover:shadow-md"
                style={{
                  borderColor: 'var(--cms-border)',
                  borderRadius: 'var(--cms-card-radius)',
                }}
              >
                <span
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
                  style={{ backgroundColor: 'var(--cms-primary)' }}
                >
                  <CmsIcon name={meta.icon} className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold">{localizedRoleTitle}</h3>
                    <span
                      className="text-xs font-semibold opacity-80 transition group-hover:translate-x-0.5 group-hover:opacity-100"
                      style={{ color: 'var(--cms-primary)' }}
                    >
                      {dict.nav.joinFree}{' '}
                      {dict.meta.dir === 'rtl' ? '←' : '→'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--cms-muted)' }}>
                    {meta.i18n?.[locale] || meta.desc}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function FaqSection({ content, style }: { content: AnyObj; style: React.CSSProperties }) {
  const items = arr(content.items);
  return (
    <section className="py-16 sm:py-20" style={style}>
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <SectionHeading
          eyebrow={str(content.eyebrow)}
          heading={str(content.heading)}
          subheading={str(content.subheading)}
          centered
        />
        <div className="mt-10 space-y-3">
          {items.map((item, idx) => (
            <details
              key={idx}
              className="group border bg-white p-5 shadow-sm open:shadow-md"
              style={{
                borderColor: 'var(--cms-border)',
                borderRadius: 'var(--cms-card-radius)',
                backgroundColor: 'var(--cms-surface)',
              }}
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-semibold">
                <span>{str(item.question)}</span>
                <span
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm transition group-open:rotate-45"
                  style={{
                    backgroundColor: 'var(--cms-tint)',
                    color: 'var(--cms-primary-dark)',
                  }}
                >
                  +
                </span>
              </summary>
              <p
                className="mt-3 text-sm leading-relaxed"
                style={{ color: 'var(--cms-muted)' }}
              >
                {str(item.answer)}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function RichTextSection({ content, style }: { content: AnyObj; style: React.CSSProperties }) {
  const heading = str(content.heading);
  const paragraphs = strArr(content.paragraphs);
  return (
    <section className="py-14 sm:py-20" style={style}>
      <article className="mx-auto max-w-3xl px-4 sm:px-6">
        {heading ? (
          <h2 className="cms-heading text-3xl font-semibold sm:text-4xl">{heading}</h2>
        ) : null}
        <div className="mt-6 space-y-4 text-base leading-relaxed" style={{ color: 'var(--cms-muted)' }}>
          {paragraphs.map((block, idx) =>
            block.startsWith('## ') ? (
              <h3
                key={idx}
                className="cms-heading pt-4 text-2xl font-semibold"
                style={{ color: 'var(--cms-ink)' }}
              >
                {block.slice(3)}
              </h3>
            ) : (
              <p key={idx}>{block}</p>
            ),
          )}
        </div>
      </article>
    </section>
  );
}

function ContactInfoSection({
  content,
  style,
  settings,
  locale = 'en',
}: {
  content: AnyObj;
  style: React.CSSProperties;
  settings: CmsSiteSettings;
  locale?: SiteLocale;
}) {
  const cards = arr(content.cards);
  const emergencyNotice = str(content.emergencyNotice);

  return (
    <section className="py-14 sm:py-20" style={style}>
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <SectionHeading
          heading={str(content.heading)}
          subheading={str(content.subheading)}
          centered
        />

        <div
          className="mt-10 grid gap-5 border p-6 shadow-sm md:grid-cols-3"
          style={{
            backgroundColor: 'var(--cms-bg)',
            borderColor: 'var(--cms-border)',
            borderRadius: 'var(--cms-card-radius)',
          }}
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--cms-primary)' }}>
              Community Email
            </p>
            <p className="mt-1.5 text-sm font-semibold">
              {settings.contactEmail || 'Not configured'}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--cms-primary)' }}>
              Phone Desk
            </p>
            <p className="mt-1.5 text-sm font-semibold">
              {settings.contactPhone || 'Email preferred'}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--cms-primary)' }}>
              Coverage
            </p>
            <p className="mt-1.5 text-sm font-semibold">
              {settings.contactAddress || 'Global remote community'}
            </p>
          </div>
        </div>

        {emergencyNotice ? (
          <div className="mt-6 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm leading-relaxed text-amber-950">
            {emergencyNotice}
          </div>
        ) : null}

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {cards.map((card, idx) => (
            <div
              key={idx}
              className="flex flex-col border bg-white p-6 shadow-sm"
              style={{
                borderColor: 'var(--cms-border)',
                borderRadius: 'var(--cms-card-radius)',
                backgroundColor: 'var(--cms-surface)',
              }}
            >
              <span
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl"
                style={{
                  backgroundColor: 'var(--cms-tint)',
                  color: 'var(--cms-primary)',
                }}
              >
                <CmsIcon name={str(card.icon)} className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-base font-semibold">{str(card.title)}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed" style={{ color: 'var(--cms-muted)' }}>
                {str(card.detail)}
              </p>
              {str(card.href) ? (
                <Link
                  href={localePath(locale, safeHref(str(card.href)))}
                  className="mt-4 inline-flex items-center gap-1 text-sm font-semibold hover:underline"
                  style={{ color: 'var(--cms-primary)' }}
                >
                  Open page →
                </Link>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function CtaBannerSection({
  content,
  style,
  isBrand,
  locale = 'en',
}: {
  content: AnyObj;
  style: React.CSSProperties;
  isBrand: boolean;
  locale?: SiteLocale;
}) {
  const primary = cta(content.primaryCta, locale);
  const secondary = cta(content.secondaryCta, locale);

  return (
    <section className="py-16 sm:py-20" style={style}>
      <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
        {str(content.eyebrow) ? (
          <p
            className="text-xs font-semibold uppercase tracking-[0.2em]"
            style={{ color: isBrand ? 'rgba(255,255,255,0.75)' : 'var(--cms-primary)' }}
          >
            {str(content.eyebrow)}
          </p>
        ) : null}
        <h2 className="cms-heading mt-3 text-3xl font-semibold sm:text-4xl">
          {str(content.heading)}
        </h2>
        {str(content.subheading) ? (
          <p
            className="mx-auto mt-4 max-w-2xl text-base leading-relaxed"
            style={{ color: isBrand ? 'rgba(255,255,255,0.85)' : 'var(--cms-muted)' }}
          >
            {str(content.subheading)}
          </p>
        ) : null}
        {primary || secondary ? (
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            {primary ? (
              <Link
                href={primary.href}
                className="px-6 py-3.5 text-sm font-semibold shadow-sm transition hover:opacity-95"
                style={{
                  backgroundColor: isBrand ? '#ffffff' : 'var(--cms-primary)',
                  color: isBrand ? 'var(--cms-primary-dark)' : '#ffffff',
                  borderRadius: 'var(--cms-btn-radius)',
                }}
              >
                {primary.label}
              </Link>
            ) : null}
            {secondary ? (
              <Link
                href={secondary.href}
                className="border px-6 py-3.5 text-sm font-semibold transition hover:opacity-90"
                style={{
                  borderColor: isBrand ? 'rgba(255,255,255,0.4)' : 'var(--cms-border)',
                  color: isBrand ? '#ffffff' : 'var(--cms-primary-dark)',
                  borderRadius: 'var(--cms-btn-radius)',
                }}
              >
                {secondary.label}
              </Link>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
