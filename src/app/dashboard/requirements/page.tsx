'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { api, SessionUser } from '@/lib/api';

type RequirementCategory =
  | 'NURSING_CARE'
  | 'PHYSIOTHERAPY'
  | 'DOCTOR_CONSULTATION'
  | 'ELDERLY_CAREGIVER'
  | 'TREATMENT_IN_INDIA'
  | 'HOSPITAL_SURGERY'
  | 'RECOVERY_STAY_TRAVEL'
  | 'OTHER_CARE';

type SummaryPayload = {
  isPatient: boolean;
  providerRoles: string[];
  targetableRoles: string[];
  myOpenCount: number;
  myTotalCount: number;
  matchingOpenBoardCount: number;
  myResponsesCount: number;
};

type PatientResponseItem = {
  id: string;
  providerUserId: string;
  providerRole: string;
  providerName: string;
  professionalTitle: string | null;
  primarySpecialty: string | null;
  experienceYears: number | null;
  ratingAvg: number;
  ratingCount: number;
  location: string;
  message: string;
  availability: string | null;
  indicativeFee: string | null;
  patientNote: string | null;
  providerEmail: string | null;
  providerPhone: string | null;
  createdAt: string;
};

type MyRequirementItem = {
  id: string;
  title: string;
  category: RequirementCategory;
  description: string;
  targetRoles: string[];
  countryCode: string;
  stateName: string | null;
  cityName: string | null;
  treatmentInIndia: boolean;
  urgency: string;
  preferredStart: string | null;
  scheduleNote: string | null;
  shareEmail: boolean;
  sharePhone: boolean;
  status: 'OPEN' | 'CLOSED' | 'HIDDEN';
  closedAt: string | null;
  createdAt: string;
  responseCount: number;
  responses: PatientResponseItem[];
};

type BoardRequirementItem = {
  id: string;
  title: string;
  category: RequirementCategory;
  description: string;
  targetRoles: string[];
  matchingViewerRoles: string[];
  countryCode: string;
  stateName: string | null;
  cityName: string | null;
  treatmentInIndia: boolean;
  urgency: string;
  preferredStart: string | null;
  scheduleNote: string | null;
  status: 'OPEN';
  createdAt: string;
  patientName: string;
  patientOriginCountry: string;
  patientEmail: string | null;
  patientPhone: string | null;
  totalResponsesCount: number;
  canApproach: boolean;
  myResponse: {
    id: string;
    providerRole: string;
    message: string;
    availability: string | null;
    indicativeFee: string | null;
    shareEmail: boolean;
    sharePhone: boolean;
    patientNote: string | null;
    createdAt: string;
  } | null;
};

type SentResponseHistoryItem = {
  id: string;
  requirementId: string;
  requirementTitle: string;
  category: RequirementCategory;
  requirementStatus: 'OPEN' | 'CLOSED' | 'HIDDEN';
  canApproach: boolean;
  patientName: string;
  location: string;
  patientEmail: string | null;
  patientPhone: string | null;
  providerRole: string;
  message: string;
  availability: string | null;
  indicativeFee: string | null;
  patientNote: string | null;
  updatedAt: string;
};

const CATEGORY_OPTIONS: Array<{ value: RequirementCategory; label: string }> = [
  { value: 'PHYSIOTHERAPY', label: 'Physiotherapy & Rehabilitation' },
  { value: 'NURSING_CARE', label: 'Home / Freelance Registered Nursing' },
  { value: 'ELDERLY_CAREGIVER', label: 'Elderly & Daily Home Caregiver' },
  { value: 'DOCTOR_CONSULTATION', label: 'Doctor / Specialist Consultation' },
  {
    value: 'TREATMENT_IN_INDIA',
    label: 'Treatment in India (Hospital / Second Opinion)',
  },
  { value: 'HOSPITAL_SURGERY', label: 'Hospital Admission / Surgery Quote' },
  {
    value: 'RECOVERY_STAY_TRAVEL',
    label: 'Recovery Stay, Medical Travel & Transport',
  },
  { value: 'OTHER_CARE', label: 'Other Care Support' },
];

const PROVIDER_ROLES_INFO: Array<{ code: string; label: string }> = [
  { code: 'NURSE', label: 'Registered Nurse (Freelance / Shift)' },
  { code: 'PHYSIOTHERAPIST', label: 'Physiotherapist' },
  { code: 'DOCTOR', label: 'Doctor / Specialist' },
  { code: 'CAREGIVER', label: 'Elderly / Home Caregiver' },
  { code: 'HOSPITAL', label: 'Hospital / Clinic' },
  {
    code: 'MEDICAL_TOURISM_FACILITATOR',
    label: 'International Care Coordinator',
  },
  { code: 'HOTEL', label: 'Recovery Hotel / Stay' },
  { code: 'TRAVEL_AGENCY', label: 'Medical Travel Desk' },
  { code: 'AMBULANCE', label: 'Patient Transport / Ambulance' },
  { code: 'VOLUNTEER', label: 'Healthcare Volunteer' },
];

function roleLabel(code: string): string {
  return (
    PROVIDER_ROLES_INFO.find((r) => r.code === code)?.label ||
    code.replaceAll('_', ' ')
  );
}

function categoryLabel(cat: RequirementCategory): string {
  return CATEGORY_OPTIONS.find((c) => c.value === cat)?.label || cat;
}

export default function CareRequirementsPage() {
  const router = useRouter();
  const { href } = useLocale();

  const [user, setUser] = useState<SessionUser | null>(null);
  const [summary, setSummary] = useState<SummaryPayload | null>(null);
  const [myRequirements, setMyRequirements] = useState<MyRequirementItem[]>([]);
  const [boardItems, setBoardItems] = useState<BoardRequirementItem[]>([]);
  const [sentResponses, setSentResponses] = useState<SentResponseHistoryItem[]>(
    [],
  );

  // Filters for provider board
  const [filterCategory, setFilterCategory] = useState<string>('');
  const [filterQuery, setFilterQuery] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'primary' | 'history'>('primary');

  // Patient publish form state
  const [title, setTitle] = useState('');
  const [category, setCategory] =
    useState<RequirementCategory>('PHYSIOTHERAPY');
  const [description, setDescription] = useState('');
  const [targetRoles, setTargetRoles] = useState<string[]>([
    'PHYSIOTHERAPIST',
    'NURSE',
  ]);
  const [countryCode, setCountryCode] = useState('');
  const [stateName, setStateName] = useState('');
  const [cityName, setCityName] = useState('');
  const [treatmentInIndia, setTreatmentInIndia] = useState(false);
  const [urgency, setUrgency] = useState<'URGENT' | 'WITHIN_7_DAYS' | 'FLEXIBLE'>(
    'WITHIN_7_DAYS',
  );
  const [preferredStart, setPreferredStart] = useState('');
  const [scheduleNote, setScheduleNote] = useState('');
  const [shareEmail, setShareEmail] = useState(false);
  const [sharePhone, setSharePhone] = useState(false);

  // Provider response drawer state
  const [openRespondId, setOpenRespondId] = useState<string | null>(null);
  const [respMessage, setRespMessage] = useState('');
  const [respAvailability, setRespAvailability] = useState('');
  const [respFee, setRespFee] = useState('');
  const [respShareEmail, setRespShareEmail] = useState(true);
  const [respSharePhone, setRespSharePhone] = useState(false);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadAll = useCallback(
    async (cat = filterCategory, q = filterQuery) => {
      const [me, sum] = await Promise.all([
        api<SessionUser>('/me'),
        api<SummaryPayload>('/requirements/summary'),
      ]);
      setUser(me);
      setSummary(sum);

      if (sum.isPatient) {
        const mine = await api<{ requirements: MyRequirementItem[] }>(
          '/me/requirements',
        );
        setMyRequirements(mine.requirements);
      }

      if (sum.providerRoles.length > 0) {
        const params = new URLSearchParams();
        if (cat) params.set('category', cat);
        if (q.trim()) params.set('q', q.trim());
        const qs = params.toString();
        const [board, sent] = await Promise.all([
          api<{ items: BoardRequirementItem[] }>(
            `/requirements/board${qs ? `?${qs}` : ''}`,
          ),
          api<{ responses: SentResponseHistoryItem[] }>(
            '/me/requirement-responses',
          ),
        ]);
        setBoardItems(board.items);
        setSentResponses(sent.responses);
      }
    },
    [filterCategory, filterQuery],
  );

  useEffect(() => {
    loadAll()
      .catch(() => {
        router.push(href('/auth/login'));
      })
      .finally(() => setLoading(false));
  }, [loadAll, router, href]);

  const enabledTargetRoleOptions = summary?.targetableRoles?.length
    ? PROVIDER_ROLES_INFO.filter((r) =>
        summary.targetableRoles.includes(r.code),
      )
    : PROVIDER_ROLES_INFO;

  const enabledCategoryOptions = CATEGORY_OPTIONS.filter((opt) => {
    if (opt.value !== 'RECOVERY_STAY_TRAVEL') return true;
    if (!summary?.targetableRoles?.length) return true;
    return ['HOTEL', 'TRAVEL_AGENCY', 'AMBULANCE'].some((c) =>
      summary.targetableRoles.includes(c),
    );
  });

  function filterEnabledPresetRoles(codes: string[]): string[] {
    if (!summary?.targetableRoles?.length) return codes;
    return codes.filter((c) => summary.targetableRoles.includes(c));
  }

  function applyQuickPreset(preset: 'physio' | 'nurse' | 'team' | 'elder' | 'india') {
    if (preset === 'physio') {
      setCategory('PHYSIOTHERAPY');
      setTargetRoles(filterEnabledPresetRoles(['PHYSIOTHERAPIST']));
      setTreatmentInIndia(false);
      if (!title)
        setTitle('Looking for Home-Visit Physiotherapist for Mobility Rehab');
    } else if (preset === 'nurse') {
      setCategory('NURSING_CARE');
      setTargetRoles(filterEnabledPresetRoles(['NURSE']));
      setTreatmentInIndia(false);
      if (!title)
        setTitle('Looking for Freelance Registered Nurse for Post-Surgery Care');
    } else if (preset === 'team') {
      setCategory('NURSING_CARE');
      setTargetRoles(
        filterEnabledPresetRoles(['NURSE', 'DOCTOR', 'PHYSIOTHERAPIST']),
      );
      setTreatmentInIndia(false);
      if (!title)
        setTitle('Post-Discharge Home Nursing, Doctor Review & Physiotherapy');
    } else if (preset === 'elder') {
      setCategory('ELDERLY_CAREGIVER');
      setTargetRoles(filterEnabledPresetRoles(['CAREGIVER', 'NURSE']));
      setTreatmentInIndia(false);
      if (!title)
        setTitle('Looking for Compassionate Daily Elderly Caregiver');
    } else if (preset === 'india') {
      setCategory('TREATMENT_IN_INDIA');
      setTargetRoles(
        filterEnabledPresetRoles([
          'HOSPITAL',
          'DOCTOR',
          'MEDICAL_TOURISM_FACILITATOR',
        ]),
      );
      setTreatmentInIndia(true);
      setCountryCode('IN');
      if (!title)
        setTitle(
          'Looking for Treatment in India — Specialist Second Opinion & Package Quote',
        );
    }
  }

  function toggleTargetRole(code: string) {
    setTargetRoles((prev) =>
      prev.includes(code) ? prev.filter((r) => r !== code) : [...prev, code],
    );
  }

  async function publishRequirement(e: FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');
    if (targetRoles.length === 0) {
      setError('Please select at least one target role that can view your requirement.');
      return;
    }
    setSubmitting(true);
    try {
      await api('/me/requirements', {
        method: 'POST',
        body: JSON.stringify({
          title,
          category,
          description,
          targetRoles,
          countryCode: countryCode.trim() || undefined,
          stateName: stateName.trim() || undefined,
          cityName: cityName.trim() || undefined,
          treatmentInIndia,
          urgency,
          preferredStart: preferredStart.trim() || undefined,
          scheduleNote: scheduleNote.trim() || undefined,
          shareEmail,
          sharePhone,
        }),
      });
      setTitle('');
      setDescription('');
      setPreferredStart('');
      setScheduleNote('');
      setMessage(
        'Published! Your care requirement is now visible ONLY to verified members holding your selected role(s).',
      );
      await loadAll();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to publish requirement.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function toggleStatus(req: MyRequirementItem) {
    const nextStatus = req.status === 'OPEN' ? 'CLOSED' : 'OPEN';
    setError('');
    setMessage('');
    try {
      await api(`/me/requirements/${req.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setMessage(
        nextStatus === 'CLOSED'
          ? 'Requirement closed. It is now hidden from the job board and no provider can approach you.'
          : 'Requirement reopened for your selected target roles.',
      );
      await loadAll();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to update status.',
      );
    }
  }

  function startRespond(item: BoardRequirementItem) {
    setOpenRespondId(item.id);
    setRespMessage(item.myResponse?.message || '');
    setRespAvailability(item.myResponse?.availability || '');
    setRespFee(item.myResponse?.indicativeFee || '');
    setRespShareEmail(item.myResponse?.shareEmail ?? true);
    setRespSharePhone(item.myResponse?.sharePhone ?? false);
  }

  async function submitProviderResponse(e: FormEvent, requirementId: string) {
    e.preventDefault();
    setError('');
    setMessage('');
    setSubmitting(true);
    try {
      await api(`/requirements/${requirementId}/responses`, {
        method: 'POST',
        body: JSON.stringify({
          message: respMessage,
          availability: respAvailability.trim() || undefined,
          indicativeFee: respFee.trim() || undefined,
          shareEmail: respShareEmail,
          sharePhone: respSharePhone,
        }),
      });
      setOpenRespondId(null);
      setMessage('Your consultation and availability have been sent to the patient.');
      await loadAll();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to submit consultation.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <p className="text-sm" style={{ color: 'var(--cms-muted)' }}>
          Loading Care Requirements workspace…
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p
            className="text-xs font-bold uppercase tracking-[0.18em]"
            style={{ color: 'var(--cms-primary)' }}
          >
            {summary?.isPatient
              ? 'PATIENT CARE REQUIREMENTS · STRICT ROLE PRIVACY'
              : 'ROLE-MATCHED OPEN PATIENT REQUIREMENTS · 0% COMMISSION'}
          </p>
          <h1 className="cms-heading mt-1 text-3xl font-semibold sm:text-4xl">
            {summary?.isPatient
              ? 'Post & Manage Your Care Requirements'
              : 'Open Patient Care Requirements for Your Role'}
          </h1>
          <p
            className="mt-2 max-w-3xl text-sm leading-relaxed"
            style={{ color: 'var(--cms-muted)' }}
          >
            {summary?.isPatient
              ? 'Publish what you need—Physiotherapy, Freelance Nursing, Elderly Caregiver, Doctor Consultation, or Treatment in India—and attach the exact roles allowed to view it. While OPEN, only those selected roles can consult you. Once you CLOSE a requirement, no one can approach you.'
              : `Logged in as ${summary?.providerRoles.join(', ').replaceAll('_', ' ')}. You only see OPEN requirements where the patient specifically attached your role. Always conduct mutual due diligence directly.`}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href={href('/dashboard')}
            className="rounded-full border bg-white px-4 py-2 text-xs font-semibold"
            style={{ borderColor: 'var(--cms-border)' }}
          >
            ← Back to Dashboard
          </Link>
          <Link
            href={href('/directory')}
            className="rounded-full px-4 py-2 text-xs font-semibold text-white"
            style={{ backgroundColor: 'var(--cms-primary)' }}
          >
            Search Care Directory
          </Link>
        </div>
      </div>

      {error ? (
        <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      ) : null}
      {message ? (
        <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {message}
        </div>
      ) : null}

      {/* Hiring & Verification Guideline Callout */}
      <div
        className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-xs leading-relaxed"
        style={{
          backgroundColor: 'var(--cms-tint)',
          borderColor: 'var(--cms-border)',
          color: 'var(--cms-ink)',
        }}
      >
        <p>
          <strong>Hiring Guideline:</strong> If you are hiring any{' '}
          <strong>Nurse</strong>, <strong>Doctor</strong>,{' '}
          <strong>Physiotherapist</strong>, or <strong>Caregiver</strong>, always
          check their <strong>star ratings</strong>,{' '}
          <strong>patient comments</strong>,{' '}
          <strong>years of clinical experience</strong>, and{' '}
          <strong>original professional certificates & council licenses</strong>{' '}
          before engaging their services.
        </p>
        <Link
          href={href('/safety')}
          className="shrink-0 rounded-full bg-white px-3.5 py-1.5 font-bold shadow-2xs transition hover:underline"
          style={{ color: 'var(--cms-primary-dark)' }}
        >
          Read Full Verification Guidelines →
        </Link>
      </div>

      {/* ===================================================================== */}
      {/* PATIENT VIEW: PUBLISH CARE REQUIREMENT + MANAGE OPEN / CLOSED POSTS  */}
      {/* ===================================================================== */}
      {summary?.isPatient ? (
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <section className="lg:col-span-5">
            <form
              onSubmit={publishRequirement}
              className="space-y-4 rounded-3xl border bg-white p-6 shadow-sm"
              style={{ borderColor: 'var(--cms-border)' }}
            >
              <div>
                <h2 className="cms-heading text-xl font-semibold">
                  Publish a New Care Requirement
                </h2>
                <p
                  className="mt-1 text-xs leading-relaxed"
                  style={{ color: 'var(--cms-muted)' }}
                >
                  Quick presets (click one to pre-fill target roles):
                </p>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => applyQuickPreset('physio')}
                    className="rounded-full border px-3 py-1 text-xs font-semibold transition hover:bg-[var(--cms-tint)]"
                    style={{ borderColor: 'var(--cms-border)' }}
                  >
                    + Physiotherapist
                  </button>
                  <button
                    type="button"
                    onClick={() => applyQuickPreset('nurse')}
                    className="rounded-full border px-3 py-1 text-xs font-semibold transition hover:bg-[var(--cms-tint)]"
                    style={{ borderColor: 'var(--cms-border)' }}
                  >
                    + Freelance Nurse
                  </button>
                  <button
                    type="button"
                    onClick={() => applyQuickPreset('team')}
                    className="rounded-full border px-3 py-1 text-xs font-semibold transition hover:bg-[var(--cms-tint)]"
                    style={{ borderColor: 'var(--cms-border)' }}
                  >
                    + Nurse, Doctor & Physio
                  </button>
                  <button
                    type="button"
                    onClick={() => applyQuickPreset('elder')}
                    className="rounded-full border px-3 py-1 text-xs font-semibold transition hover:bg-[var(--cms-tint)]"
                    style={{ borderColor: 'var(--cms-border)' }}
                  >
                    + Elderly Caregiver
                  </button>
                  <button
                    type="button"
                    onClick={() => applyQuickPreset('india')}
                    className="rounded-full border px-3 py-1 text-xs font-semibold transition hover:bg-[var(--cms-tint)]"
                    style={{
                      borderColor: 'var(--cms-primary)',
                      color: 'var(--cms-primary-dark)',
                    }}
                  >
                    + Treatment in India
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider">
                  Requirement Title *
                </label>
                <input
                  required
                  minLength={6}
                  maxLength={160}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Need Home Physiotherapist & Registered Nurse after Knee Surgery"
                  className="mt-1 w-full rounded-xl border px-3.5 py-2.5 text-sm"
                  style={{ borderColor: 'var(--cms-border)' }}
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider">
                  Care Category *
                </label>
                <select
                  value={category}
                  onChange={(e) => {
                    const val = e.target.value as RequirementCategory;
                    setCategory(val);
                    if (val === 'TREATMENT_IN_INDIA') {
                      setTreatmentInIndia(true);
                      if (!countryCode) setCountryCode('IN');
                    }
                  }}
                  className="mt-1 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm"
                  style={{ borderColor: 'var(--cms-border)' }}
                >
                  {enabledCategoryOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider">
                  Attach Target Roles (Visible ONLY to selected roles) *
                </label>
                <p
                  className="mt-0.5 text-[11px]"
                  style={{ color: 'var(--cms-muted)' }}
                >
                  Other roles and other patients will NOT be able to view or respond to this post.
                </p>
                <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {enabledTargetRoleOptions.map((role) => {
                    const checked = targetRoles.includes(role.code);
                    return (
                      <label
                        key={role.code}
                        className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                          checked
                            ? 'border-[var(--cms-primary)] bg-[var(--cms-tint)] font-semibold text-[var(--cms-primary-dark)]'
                            : 'hover:bg-slate-50'
                        }`}
                        style={
                          checked
                            ? undefined
                            : { borderColor: 'var(--cms-border)' }
                        }
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleTargetRole(role.code)}
                          className="h-3.5 w-3.5 accent-[var(--cms-primary)]"
                        />
                        <span>{role.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider">
                  Care Requirement Details *
                </label>
                <textarea
                  required
                  minLength={15}
                  maxLength={3000}
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the care support needed, patient recovery stage, preferred language, shift duration, or hospital specialty (do not post passport or bank details)…"
                  className="mt-1 w-full rounded-xl border px-3.5 py-2.5 text-sm"
                  style={{ borderColor: 'var(--cms-border)' }}
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-bold uppercase">
                    Country ISO2
                  </label>
                  <input
                    maxLength={2}
                    value={countryCode}
                    onChange={(e) =>
                      setCountryCode(e.target.value.toUpperCase())
                    }
                    placeholder={
                      (user as { countryCode?: string } | null)?.countryCode ||
                      'IN'
                    }
                    className="mt-1 w-full rounded-xl border px-3 py-2 text-sm uppercase"
                    style={{ borderColor: 'var(--cms-border)' }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase">
                    State
                  </label>
                  <input
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    placeholder="Optional (uses profile)"
                    className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
                    style={{ borderColor: 'var(--cms-border)' }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase">
                    City
                  </label>
                  <input
                    value={cityName}
                    onChange={(e) => setCityName(e.target.value)}
                    placeholder="e.g. New Delhi"
                    className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
                    style={{ borderColor: 'var(--cms-border)' }}
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase">
                    Urgency
                  </label>
                  <select
                    value={urgency}
                    onChange={(e) =>
                      setUrgency(
                        e.target.value as 'URGENT' | 'WITHIN_7_DAYS' | 'FLEXIBLE',
                      )
                    }
                    className="mt-1 w-full rounded-xl border bg-white px-3 py-2 text-sm"
                    style={{ borderColor: 'var(--cms-border)' }}
                  >
                    <option value="URGENT">Urgent (Immediate / 24–48h)</option>
                    <option value="WITHIN_7_DAYS">Within 7 Days</option>
                    <option value="FLEXIBLE">Flexible / Planning Ahead</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase">
                    Shift / Schedule Note
                  </label>
                  <input
                    value={scheduleNote}
                    onChange={(e) => setScheduleNote(e.target.value)}
                    placeholder="e.g. 12h day shift or 1h daily visit"
                    className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
                    style={{ borderColor: 'var(--cms-border)' }}
                  />
                </div>
              </div>

              <div
                className="space-y-2 rounded-2xl border p-3.5 text-xs"
                style={{
                  backgroundColor: 'var(--cms-bg)',
                  borderColor: 'var(--cms-border)',
                }}
              >
                <label className="flex items-center gap-2 font-medium">
                  <input
                    type="checkbox"
                    checked={treatmentInIndia}
                    onChange={(e) => setTreatmentInIndia(e.target.checked)}
                    className="accent-[var(--cms-primary)]"
                  />
                  <span>
                    This requirement is for <strong>Treatment in India</strong>
                  </span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={shareEmail}
                    onChange={(e) => setShareEmail(e.target.checked)}
                    className="accent-[var(--cms-primary)]"
                  />
                  <span>
                    Show my email to targeted roles while requirement is OPEN
                  </span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={sharePhone}
                    onChange={(e) => setSharePhone(e.target.checked)}
                    className="accent-[var(--cms-primary)]"
                  />
                  <span>
                    Show my phone to targeted roles while requirement is OPEN
                  </span>
                </label>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-full py-3 text-sm font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-50"
                style={{ backgroundColor: 'var(--cms-primary)' }}
              >
                {submitting
                  ? 'Publishing…'
                  : 'Publish Requirement to Selected Roles'}
              </button>
            </form>
          </section>

          <section className="space-y-4 lg:col-span-7">
            <h2 className="cms-heading text-xl font-semibold">
              My Published Care Requirements ({myRequirements.length})
            </h2>

            {myRequirements.length === 0 ? (
              <div
                className="rounded-3xl border border-dashed bg-white p-8 text-center text-sm"
                style={{
                  borderColor: 'var(--cms-border)',
                  color: 'var(--cms-muted)',
                }}
              >
                You have not posted any care requirements yet. Use the form to invite consultations from specific roles such as Physiotherapist, Nurse, Doctor, Caregiver, or Hospital.
              </div>
            ) : (
              myRequirements.map((req) => {
                const isOpen = req.status === 'OPEN';
                return (
                  <article
                    key={req.id}
                    className="rounded-3xl border bg-white p-6 shadow-sm"
                    style={{ borderColor: 'var(--cms-border)' }}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full border px-3 py-0.5 text-xs font-bold ${
                              isOpen
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                : 'border-slate-300 bg-slate-100 text-slate-700'
                            }`}
                          >
                            {isOpen
                              ? '● OPEN — Accepting Role Consultations'
                              : '■ CLOSED — Locked (No One Can Approach You)'}
                          </span>
                          <span
                            className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                            style={{
                              backgroundColor: 'var(--cms-tint)',
                              color: 'var(--cms-primary-dark)',
                            }}
                          >
                            {categoryLabel(req.category)}
                          </span>
                          {req.treatmentInIndia ? (
                            <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                              Treatment in India
                            </span>
                          ) : null}
                        </div>
                        <h3 className="cms-heading pt-1 text-lg font-semibold">
                          {req.title}
                        </h3>
                      </div>

                      {req.status !== 'HIDDEN' ? (
                        <button
                          type="button"
                          onClick={() => void toggleStatus(req)}
                          className={`rounded-full border px-4 py-1.5 text-xs font-bold transition ${
                            isOpen
                              ? 'border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100'
                              : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                          }`}
                        >
                          {isOpen
                            ? 'Close Requirement (Stop Approaches)'
                            : 'Reopen Requirement'}
                        </button>
                      ) : null}
                    </div>

                    <p
                      className="mt-3 text-sm leading-relaxed"
                      style={{ color: 'var(--cms-muted)' }}
                    >
                      {req.description}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="font-bold">Visible ONLY to:</span>
                      {req.targetRoles.map((r) => (
                        <span
                          key={r}
                          className="rounded-full border px-2.5 py-0.5 font-semibold"
                          style={{
                            borderColor: 'var(--cms-border)',
                            backgroundColor: 'var(--cms-bg)',
                          }}
                        >
                          {r.replaceAll('_', ' ')}
                        </span>
                      ))}
                    </div>

                    <div
                      className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs"
                      style={{ color: 'var(--cms-muted)' }}
                    >
                      <span>
                        Location:{' '}
                        {[req.cityName, req.stateName, req.countryCode]
                          .filter(Boolean)
                          .join(', ')}
                      </span>
                      <span>Urgency: {req.urgency.replaceAll('_', ' ')}</span>
                      {req.scheduleNote ? (
                        <span>Schedule: {req.scheduleNote}</span>
                      ) : null}
                    </div>

                    {/* Incoming provider responses */}
                    <div
                      className="mt-5 border-t pt-4"
                      style={{ borderColor: 'var(--cms-border)' }}
                    >
                      <p className="text-xs font-bold uppercase tracking-wider">
                        Provider Consultations & Offers ({req.responses.length})
                      </p>
                      {req.responses.length === 0 ? (
                        <p
                          className="mt-2 text-xs"
                          style={{ color: 'var(--cms-muted)' }}
                        >
                          No responses yet. Only verified members in your attached roles can view and respond while this requirement stays OPEN.
                        </p>
                      ) : (
                        <div className="mt-3 space-y-3">
                          {req.responses.map((resp) => (
                            <div
                              key={resp.id}
                              className="rounded-2xl border p-4 text-sm"
                              style={{
                                borderColor: 'var(--cms-border)',
                                backgroundColor: 'var(--cms-bg)',
                              }}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="font-bold">
                                    {resp.providerName}
                                  </span>
                                  <span
                                    className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold"
                                    style={{ color: 'var(--cms-primary-dark)' }}
                                  >
                                    {resp.providerRole.replaceAll('_', ' ')}
                                  </span>
                                  <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                                    {resp.ratingCount > 0
                                      ? `★ ${resp.ratingAvg.toFixed(1)} (${resp.ratingCount} comments)`
                                      : '★ New (Check profile & certificates)'}
                                  </span>
                                  {resp.experienceYears != null ? (
                                    <span className="rounded-full border bg-white px-2.5 py-0.5 text-xs font-semibold">
                                      {resp.experienceYears}+ yrs experience
                                    </span>
                                  ) : null}
                                  {resp.location ? (
                                    <span
                                      className="text-xs"
                                      style={{ color: 'var(--cms-muted)' }}
                                    >
                                      · {resp.location}
                                    </span>
                                  ) : null}
                                </div>
                                <Link
                                  href={href(
                                    `/directory/profile/${resp.providerUserId}`,
                                  )}
                                  className="text-xs font-semibold hover:underline"
                                  style={{ color: 'var(--cms-primary)' }}
                                >
                                  Check Ratings, Comments, Experience & Certificates →
                                </Link>
                              </div>
                              <p className="mt-2 leading-relaxed">
                                {resp.message}
                              </p>
                              <div
                                className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs"
                                style={{ color: 'var(--cms-muted)' }}
                              >
                                {resp.availability ? (
                                  <span>
                                    <strong>Availability:</strong>{' '}
                                    {resp.availability}
                                  </span>
                                ) : null}
                                {resp.indicativeFee ? (
                                  <span>
                                    <strong>Indicative Fee:</strong>{' '}
                                    {resp.indicativeFee}
                                  </span>
                                ) : null}
                                {resp.providerEmail ? (
                                  <span>
                                    <strong>Email:</strong> {resp.providerEmail}
                                  </span>
                                ) : null}
                                {resp.providerPhone ? (
                                  <span>
                                    <strong>Phone:</strong> {resp.providerPhone}
                                  </span>
                                ) : null}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </section>
        </div>
      ) : null}

      {/* ===================================================================== */}
      {/* PROVIDER VIEW: ROLE-MATCHED OPEN PATIENT REQUIREMENTS JOB BOARD       */}
      {/* ===================================================================== */}
      {summary && summary.providerRoles.length > 0 ? (
        <div className="mt-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('primary')}
                className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                  activeTab === 'primary'
                    ? 'text-white shadow-xs'
                    : 'border bg-white'
                }`}
                style={
                  activeTab === 'primary'
                    ? { backgroundColor: 'var(--cms-primary)' }
                    : { borderColor: 'var(--cms-border)' }
                }
              >
                Open Patient Requirements ({boardItems.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('history')}
                className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                  activeTab === 'history'
                    ? 'text-white shadow-xs'
                    : 'border bg-white'
                }`}
                style={
                  activeTab === 'history'
                    ? { backgroundColor: 'var(--cms-primary)' }
                    : { borderColor: 'var(--cms-border)' }
                }
              >
                My Sent Consultations ({sentResponses.length})
              </button>
            </div>

            {activeTab === 'primary' ? (
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={filterCategory}
                  onChange={(e) => {
                    const next = e.target.value;
                    setFilterCategory(next);
                    void loadAll(next, filterQuery);
                  }}
                  className="rounded-full border bg-white px-3.5 py-2 text-xs font-semibold"
                  style={{ borderColor: 'var(--cms-border)' }}
                >
                  <option value="">All Categories</option>
                  {enabledCategoryOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <input
                  value={filterQuery}
                  onChange={(e) => setFilterQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void loadAll(filterCategory, filterQuery);
                  }}
                  placeholder="Filter by city or keyword…"
                  className="rounded-full border bg-white px-3.5 py-2 text-xs"
                  style={{ borderColor: 'var(--cms-border)' }}
                />
                <button
                  type="button"
                  onClick={() => void loadAll(filterCategory, filterQuery)}
                  className="rounded-full border bg-white px-3.5 py-2 text-xs font-semibold"
                  style={{ borderColor: 'var(--cms-border)' }}
                >
                  Filter
                </button>
              </div>
            ) : null}
          </div>

          {activeTab === 'primary' ? (
            boardItems.length === 0 ? (
              <div
                className="rounded-3xl border border-dashed bg-white p-10 text-center text-sm"
                style={{
                  borderColor: 'var(--cms-border)',
                  color: 'var(--cms-muted)',
                }}
              >
                No OPEN patient requirements currently match your registered role (
                {summary.providerRoles.join(', ')}). Check back soon or keep your Directory Profile complete so patients can send direct enquiries.
              </div>
            ) : (
              <div className="grid gap-5">
                {boardItems.map((item) => {
                  const isResponding = openRespondId === item.id;
                  return (
                    <article
                      key={item.id}
                      className="rounded-3xl border bg-white p-6 shadow-sm"
                      style={{ borderColor: 'var(--cms-border)' }}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-0.5 text-xs font-bold text-emerald-800">
                              ● OPEN FOR YOUR ROLE (
                              {item.matchingViewerRoles
                                .map((r) => r.replaceAll('_', ' '))
                                .join(', ')}
                              )
                            </span>
                            <span
                              className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                              style={{
                                backgroundColor: 'var(--cms-tint)',
                                color: 'var(--cms-primary-dark)',
                              }}
                            >
                              {categoryLabel(item.category)}
                            </span>
                            {item.treatmentInIndia ? (
                              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                                Treatment in India
                              </span>
                            ) : null}
                            <span
                              className="text-xs font-medium"
                              style={{ color: 'var(--cms-muted)' }}
                            >
                              Urgency: {item.urgency.replaceAll('_', ' ')}
                            </span>
                          </div>
                          <h3 className="cms-heading mt-2 text-xl font-semibold">
                            {item.title}
                          </h3>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            isResponding
                              ? setOpenRespondId(null)
                              : startRespond(item)
                          }
                          className="rounded-full px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:opacity-95"
                          style={{
                            backgroundColor: item.myResponse
                              ? 'var(--cms-accent)'
                              : 'var(--cms-primary)',
                          }}
                        >
                          {item.myResponse
                            ? '✓ Update My Consultation'
                            : 'Consult / Offer Services →'}
                        </button>
                      </div>

                      <p
                        className="mt-3 text-sm leading-relaxed"
                        style={{ color: 'var(--cms-muted)' }}
                      >
                        {item.description}
                      </p>

                      <div
                        className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs"
                        style={{ color: 'var(--cms-muted)' }}
                      >
                        <span>
                          <strong>Posted by:</strong> {item.patientName}
                        </span>
                        <span>
                          <strong>Location:</strong>{' '}
                          {[item.cityName, item.stateName, item.countryCode]
                            .filter(Boolean)
                            .join(', ')}
                        </span>
                        {item.scheduleNote ? (
                          <span>
                            <strong>Schedule:</strong> {item.scheduleNote}
                          </span>
                        ) : null}
                        {item.patientEmail ? (
                          <span>
                            <strong>Shared Email:</strong> {item.patientEmail}
                          </span>
                        ) : null}
                        {item.patientPhone ? (
                          <span>
                            <strong>Shared Phone:</strong> {item.patientPhone}
                          </span>
                        ) : null}
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span style={{ color: 'var(--cms-muted)' }}>
                          Roles attached by patient:
                        </span>
                        {item.targetRoles.map((r) => (
                          <span
                            key={r}
                            className="rounded-full border px-2 py-0.5 font-medium"
                            style={{ borderColor: 'var(--cms-border)' }}
                          >
                            {roleLabel(r)}
                          </span>
                        ))}
                      </div>

                      {isResponding ? (
                        <form
                          onSubmit={(e) => void submitProviderResponse(e, item.id)}
                          className="mt-5 space-y-3 rounded-2xl border p-4"
                          style={{
                            borderColor: 'var(--cms-border)',
                            backgroundColor: 'var(--cms-bg)',
                          }}
                        >
                          <p className="text-xs font-bold uppercase tracking-wider">
                            Send Consultation & Service Availability
                          </p>
                          <textarea
                            required
                            minLength={10}
                            maxLength={2000}
                            rows={3}
                            value={respMessage}
                            onChange={(e) => setRespMessage(e.target.value)}
                            placeholder="Introduce your clinical experience, registration credentials, and how you can assist with this care requirement…"
                            className="w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm"
                            style={{ borderColor: 'var(--cms-border)' }}
                          />
                          <div className="grid gap-3 sm:grid-cols-2">
                            <input
                              value={respAvailability}
                              onChange={(e) =>
                                setRespAvailability(e.target.value)
                              }
                              placeholder="Availability (e.g., Available mornings from tomorrow)"
                              className="rounded-xl border bg-white px-3.5 py-2 text-sm"
                              style={{ borderColor: 'var(--cms-border)' }}
                            />
                            <input
                              value={respFee}
                              onChange={(e) => setRespFee(e.target.value)}
                              placeholder="Indicative rate/fee (optional, e.g., ₹800/session)"
                              className="rounded-xl border bg-white px-3.5 py-2 text-sm"
                              style={{ borderColor: 'var(--cms-border)' }}
                            />
                          </div>
                          <div className="flex flex-wrap gap-4 text-xs">
                            <label className="flex items-center gap-1.5">
                              <input
                                type="checkbox"
                                checked={respShareEmail}
                                onChange={(e) =>
                                  setRespShareEmail(e.target.checked)
                                }
                                className="accent-[var(--cms-primary)]"
                              />
                              Share my email with this patient
                            </label>
                            <label className="flex items-center gap-1.5">
                              <input
                                type="checkbox"
                                checked={respSharePhone}
                                onChange={(e) =>
                                  setRespSharePhone(e.target.checked)
                                }
                                className="accent-[var(--cms-primary)]"
                              />
                              Share my phone with this patient
                            </label>
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="submit"
                              disabled={submitting}
                              className="rounded-full px-5 py-2 text-xs font-bold text-white"
                              style={{ backgroundColor: 'var(--cms-primary)' }}
                            >
                              {submitting ? 'Sending…' : 'Send to Patient'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setOpenRespondId(null)}
                              className="rounded-full border bg-white px-4 py-2 text-xs font-semibold"
                              style={{ borderColor: 'var(--cms-border)' }}
                            >
                              Cancel
                            </button>
                          </div>
                        </form>
                      ) : null}
                    </article>
                  );
                })}
              </div>
            )
          ) : (
            <div className="space-y-4">
              {sentResponses.length === 0 ? (
                <div
                  className="rounded-3xl border border-dashed bg-white p-8 text-center text-sm"
                  style={{
                    borderColor: 'var(--cms-border)',
                    color: 'var(--cms-muted)',
                  }}
                >
                  You have not sent any requirement consultations yet.
                </div>
              ) : (
                sentResponses.map((sr) => (
                  <article
                    key={sr.id}
                    className="rounded-3xl border bg-white p-5 shadow-sm"
                    style={{ borderColor: 'var(--cms-border)' }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-bold">{sr.requirementTitle}</h3>
                      <span
                        className={`rounded-full border px-3 py-0.5 text-xs font-bold ${
                          sr.canApproach
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : 'border-slate-300 bg-slate-100 text-slate-700'
                        }`}
                      >
                        {sr.canApproach
                          ? '● OPEN'
                          : '■ CLOSED BY PATIENT — Approaches Locked'}
                      </span>
                    </div>
                    <p
                      className="mt-2 text-sm"
                      style={{ color: 'var(--cms-muted)' }}
                    >
                      <strong>Your message:</strong> {sr.message}
                    </p>
                    <div
                      className="mt-2 flex flex-wrap gap-4 text-xs"
                      style={{ color: 'var(--cms-muted)' }}
                    >
                      <span>Patient: {sr.patientName}</span>
                      {sr.location ? <span>Location: {sr.location}</span> : null}
                      {sr.indicativeFee ? (
                        <span>Indicative fee: {sr.indicativeFee}</span>
                      ) : null}
                    </div>
                  </article>
                ))
              )}
            </div>
          )}
        </div>
      ) : null}
    </main>
  );
}
