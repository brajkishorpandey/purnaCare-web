import type { Metadata } from 'next';
import Link from 'next/link';
import {
  buildHreflangAlternates,
  isSupportedLocale,
  localePath,
} from '@/lib/i18n';
import { notFound } from 'next/navigation';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  return {
    title: 'Data, Open-Source & Image Credits — PurnaCare',
    description:
      'Open data attribution (ODbL 1.0 Countries States Cities Database), Wikimedia Commons Creative Commons notices, trademark fair-identification notice, and Grievance Officer contact.',
    alternates: buildHreflangAlternates(locale, '/credits'),
  };
}

export default async function CreditsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();

  return (
    <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div
        className="rounded-3xl border bg-white p-8 shadow-sm sm:p-10"
        style={{ borderColor: 'var(--cms-border)' }}
      >
        <p
          className="text-xs font-bold uppercase tracking-wider"
          style={{ color: 'var(--cms-primary)' }}
        >
          Open Data, Copyright &amp; Regulatory Transparency
        </p>
        <h1 className="cms-heading mt-2 text-3xl font-bold text-slate-900">
          Data, Open-Source &amp; Image Credits
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          PurnaCare is a free, zero-commission global healthcare informational
          directory. We respect open-data licenses, intellectual property
          rights, and medical-ethics transparency standards (including NMC
          Guidelines on Ethical Advertising and Public Communication, IT
          Intermediary Rules 2021, and DPDP Act 2023).
        </p>

        <section className="mt-8 space-y-4 border-t pt-6" style={{ borderColor: 'var(--cms-border)' }}>
          <h2 className="text-lg font-bold text-slate-900">
            1. Geographic Data Attribution (ODbL 1.0)
          </h2>
          <p className="text-sm leading-relaxed text-slate-700">
            Country, state/province, district, city, and coordinate hierarchies
            (250 countries, 5,327 states, 15,203 districts, 178,546 cities) are
            powered by the{' '}
            <a
              href="https://github.com/dr5hn/countries-states-cities-database"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold underline"
              style={{ color: 'var(--cms-primary)' }}
            >
              Countries States Cities Database
            </a>
            , made available under the{' '}
            <a
              href="https://opendatacommons.org/licenses/odbl/1-0/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold underline"
              style={{ color: 'var(--cms-primary)' }}
            >
              Open Database License (ODbL) v1.0
            </a>
            . Flag SVG assets are provided for factual country identification.
          </p>
        </section>

        <section className="mt-6 space-y-3 border-t pt-6" style={{ borderColor: 'var(--cms-border)' }}>
          <h2 className="text-lg font-bold text-slate-900">
            2. Hospital Campus Photography &amp; Copyright Takedown Notice
          </h2>
          <p className="text-sm leading-relaxed text-slate-700">
            Where displayed, hospital campus photographs are sourced either from:
          </p>
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-700">
            <li>
              <strong>Claimed institutional uploads</strong> submitted directly
              by authorized hospital representatives via the PurnaCare gallery
              manager; or
            </li>
            <li>
              <strong>Publicly accessible reference sources</strong> including
              Wikimedia Commons (licensed under their respective{' '}
              <strong>CC-BY / CC-BY-SA / CC0</strong> licenses) and public
              institutional press pages.
            </li>
          </ul>
          <p className="text-sm leading-relaxed text-slate-700">
            All photographs and trademarks remain the exclusive property of
            their respective copyright holders and institutions. If you are a
            photographer, architect, Wikimedia author, or hospital
            representative and wish to add a specific credit line, replace a
            photo, or request immediate removal, use the{' '}
            <strong>&ldquo;Claim / Correct / Request Removal&rdquo;</strong>{' '}
            button on the relevant hospital page or email our Grievance Officer
            below. Urgent copyright/removal requests are prioritized within{' '}
            <strong>36 hours</strong>.
          </p>
        </section>

        <section className="mt-6 space-y-3 border-t pt-6" style={{ borderColor: 'var(--cms-border)' }}>
          <h2 className="text-lg font-bold text-slate-900">
            3. Trademark &amp; NMC Transparency Notice
          </h2>
          <p className="text-sm leading-relaxed text-slate-700">
            Hospital, clinic, and accreditation names (e.g., JCI, NABH, ISO)
            remain the trademarks of their respective owners and are used
            strictly for factual, non-deceptive identification. Listings labeled{' '}
            <strong>&ldquo;Unclaimed · Public Reference&rdquo;</strong> are
            independently compiled from public sources and do not imply
            partnership, endorsement, or paid promotion. PurnaCare charges{' '}
            <strong>0% commission</strong> and sells{' '}
            <strong>no paid rankings</strong> in alignment with NMC Ethical
            Advertising Guidelines (Clause 9.4).
          </p>
        </section>

        <section
          className="mt-6 rounded-2xl border bg-slate-50 p-5"
          style={{ borderColor: 'var(--cms-border)' }}
        >
          <h2 className="text-base font-bold text-slate-900">
            4. Grievance Redressal &amp; Data Protection Contact (India)
          </h2>
          <div className="mt-2 space-y-1 text-xs leading-relaxed text-slate-700">
            <p>
              <strong>Legal Entity:</strong> [Insert Registered Entity Name]
            </p>
            <p>
              <strong>Grievance &amp; Privacy Officer:</strong> [Insert Full
              Legal Name]
            </p>
            <p>
              <strong>Postal Address:</strong> [Insert Registered Indian Office
              Address]
            </p>
            <p>
              <strong>Email:</strong>{' '}
              <span className="font-semibold">grievance@purnacare.org</span>
            </p>
            <p>
              <strong>SLA (IT Rules 2021 / DPDP Act 2023):</strong>{' '}
              Acknowledgment within <strong>24 hours</strong>; resolution within{' '}
              <strong>15 days</strong> (urgent copyright, privacy, or
              impersonation takedowns within <strong>36 hours</strong>).
            </p>
          </div>
          <div className="mt-4 flex flex-wrap gap-3 text-xs font-semibold">
            <Link
              href={localePath(locale, '/terms')}
              className="underline"
              style={{ color: 'var(--cms-primary)' }}
            >
              Terms of Service →
            </Link>
            <Link
              href={localePath(locale, '/privacy')}
              className="underline"
              style={{ color: 'var(--cms-primary)' }}
            >
              Privacy Policy →
            </Link>
            <Link
              href={localePath(locale, '/safety')}
              className="underline"
              style={{ color: 'var(--cms-primary)' }}
            >
              Safety &amp; Verification Guide →
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
