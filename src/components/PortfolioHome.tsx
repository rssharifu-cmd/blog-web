import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Copy,
  Eye,
  Facebook,
  Mail,
  Monitor,
  Smartphone,
  Sparkles,
  User,
  X,
  Youtube
} from 'lucide-react';
import { DemoSite, SiteSettings } from '../types.js';
import { GENUINE_WORK, SERVICES_LIST, SOCIAL_LINKS } from '../data/agencyContent.js';

interface PortfolioHomeProps {
  navigate: (path: string) => void;
  settings: SiteSettings;
  founderImageFailed: boolean;
  setFounderImageFailed: (failed: boolean) => void;
}

const LEGACY_EMAILS = [
  'editor@netventures.online',
  'editor@netventures.com',
  'edit@netventure.com',
  'hello@netventures.online'
];

const PROCESS_STEPS = [
  {
    step: '01',
    title: 'Share Your Business',
    description: 'Send your menu, photos, location, and basic details—no technical setup needed on your side.'
  },
  {
    step: '02',
    title: 'Preview Your Live Demo',
    description: 'Review a working mobile-first website tailored to your brand before committing.'
  },
  {
    step: '03',
    title: 'Launch & Ongoing Care',
    description: 'Go live fast with hosting, SSL, menu updates, and local search visibility handled for you.'
  }
];

export default function PortfolioHome({
  navigate,
  settings,
  founderImageFailed,
  setFounderImageFailed
}: PortfolioHomeProps) {
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [activePreviewDemo, setActivePreviewDemo] = useState<DemoSite | null>(null);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');

  useEffect(() => {
    if (!activePreviewDemo) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActivePreviewDemo(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activePreviewDemo]);

  const publicEmail =
    settings.contactEmail && !LEGACY_EMAILS.includes(settings.contactEmail.toLowerCase())
      ? settings.contactEmail
      : 'hello@netventure.online';

  const founderPortraitUrl = settings.founderImageUrl || '/uploads/stefan-sharf.jpg';
  const demoSites = Array.isArray(settings.demoSites) ? settings.demoSites : [];

  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
      e.preventDefault();
      navigate(path);
    }
  };

  const handleCopyEmail = () => {
    if (navigator.clipboard) {
      navigator.clipboard
        .writeText(publicEmail)
        .then(() => {
          setCopiedEmail(true);
          setTimeout(() => setCopiedEmail(false), 2500);
        })
        .catch(() => {});
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-20 animate-fade-in">
      {/* 1. AGENCY HERO SECTION */}
      <section className="pt-2 sm:pt-4 space-y-8">
        <div className="space-y-5 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-gold-500/30 bg-gold-500/10 text-gold-700 dark:text-gold-400 text-xs font-mono uppercase tracking-wider">
            <Sparkles className="h-3.5 w-3.5" />
            <span>NetVentures · Web &amp; Digital Systems</span>
          </div>

          <h1 className="font-display font-bold text-3xl sm:text-5xl text-gray-900 dark:text-white tracking-tight leading-[1.12]">
            High-converting websites &amp; digital tools built for hospitality brands.
          </h1>

          <p className="text-base sm:text-lg text-gray-600 dark:text-gray-300 leading-relaxed max-w-2xl">
            I design fast, mobile-first websites, interactive menus, custom management apps, and local search visibility for restaurants, cafés, and hotels—so guests find you and book directly.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href="/#work"
              onClick={(e) => handleLink(e, '/#work')}
              className="whitespace-nowrap px-5 py-3 rounded-xl bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 font-semibold text-sm hover:opacity-90 transition-opacity inline-flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
            >
              View Live Demos <ArrowRight className="h-4 w-4" />
            </a>
            <a
              href="/#contact"
              onClick={(e) => handleLink(e, '/#contact')}
              className="whitespace-nowrap px-5 py-3 rounded-xl border border-gray-200 dark:border-zinc-800 text-gray-800 dark:text-gray-200 font-semibold text-sm hover:border-gold-500/50 transition-colors inline-flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
            >
              Get in Touch
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          {[
            { label: 'Mobile-First Speed', value: 'Built for smartphone guests' },
            { label: 'Direct Enquiries', value: 'WhatsApp, booking & map flows' },
            { label: 'Managed Care', value: 'Hosting & updates included' }
          ].map((item) => (
            <div
              key={item.label}
              className="px-4 py-3.5 rounded-2xl border border-gray-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40"
            >
              <p className="text-xs font-mono uppercase tracking-wider text-gold-600 dark:text-gold-500 font-semibold">
                {item.label}
              </p>
              <p className="text-sm text-gray-700 dark:text-gray-300 mt-0.5">{item.value}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 2. WORK & IN-SITE LIVE DEMO SHOWCASE */}
      <section id="work" aria-labelledby="work-heading" className="scroll-mt-24 space-y-6 pt-6 border-t border-gray-200 dark:border-zinc-800">
        <div className="space-y-1">
          <p className="text-xs font-mono uppercase tracking-widest text-gold-600 dark:text-gold-500">
            Portfolio &amp; Live Demos
          </p>
          <h2 id="work-heading" className="font-display font-bold text-2xl sm:text-3xl text-gray-900 dark:text-white tracking-tight">
            Explore real designs right here
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Click any project below to preview both Desktop and Mobile layouts directly inside this page.
          </p>
        </div>

        {demoSites.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {demoSites.map((demo) => (
              <div
                key={demo.id}
                className="p-5 rounded-2xl border border-gold-500/30 bg-white dark:bg-zinc-950 flex flex-col justify-between space-y-4 shadow-xs"
              >
                <div className="space-y-3">
                  {/* Live Embedded Mini-Browser Preview */}
                  <div
                    onClick={() => {
                      setPreviewDevice('desktop');
                      setActivePreviewDemo(demo);
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setPreviewDevice('desktop');
                        setActivePreviewDemo(demo);
                      }
                    }}
                    className="rounded-xl border border-gray-200 dark:border-zinc-800 overflow-hidden bg-zinc-100 dark:bg-zinc-900 cursor-pointer group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
                  >
                    <div className="flex items-center justify-between px-3 py-1.5 bg-zinc-50 dark:bg-zinc-900 border-b border-gray-200 dark:border-zinc-800">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-rose-400" />
                        <span className="w-2 h-2 rounded-full bg-amber-400" />
                        <span className="w-2 h-2 rounded-full bg-emerald-400" />
                      </div>
                      <span className="text-[10px] font-mono text-gray-400">
                        Live Design Preview
                      </span>
                    </div>
                    <div className="relative w-full h-56 overflow-hidden bg-white">
                      <iframe
                        src={demo.url}
                        title={`${demo.title} preview`}
                        loading="lazy"
                        className="w-[200%] h-[200%] origin-top-left scale-50 pointer-events-none border-0 bg-white"
                      />
                      <div className="absolute inset-0 bg-zinc-950/0 group-hover:bg-zinc-950/25 transition-colors flex items-center justify-center">
                        <span className="opacity-0 group-hover:opacity-100 transition-opacity px-3.5 py-2 rounded-xl bg-zinc-950/90 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-md">
                          <Eye className="h-3.5 w-3.5" /> Interactive Preview
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="block text-xs font-mono font-semibold text-gold-700 dark:text-gold-500 uppercase tracking-wider">
                      {demo.category || 'Live Demo'}
                    </span>
                    <h3 className="font-display font-bold text-lg text-gray-900 dark:text-white">
                      {demo.title}
                    </h3>
                    {demo.description && (
                      <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
                        {demo.description}
                      </p>
                    )}
                  </div>
                </div>

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewDevice('desktop');
                      setActivePreviewDemo(demo);
                    }}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold hover:opacity-90 transition-opacity inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5" /> Preview Design
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {GENUINE_WORK.map((item) => (
            <div
              key={item.title}
              className="p-6 rounded-2xl border border-gray-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/30 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <span className="block text-xs font-mono font-semibold text-gold-700 dark:text-gold-500 uppercase tracking-wider">
                  {item.tag}
                </span>
                <h3 className="font-display font-bold text-lg text-gray-900 dark:text-white">
                  {item.title}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
                  {item.description}
                </p>
              </div>
              <div>
                <a
                  href={item.linkPath}
                  onClick={(e) => handleLink(e, item.linkPath)}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-900 dark:text-white hover:text-gold-600 dark:hover:text-gold-500 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500 rounded-xs"
                >
                  {item.linkLabel} <ArrowRight className="h-4 w-4" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. THREE CONCISE SERVICES */}
      <section id="services" aria-labelledby="services-heading" className="scroll-mt-24 space-y-6 pt-6 border-t border-gray-200 dark:border-zinc-800">
        <div className="space-y-1">
          <p className="text-xs font-mono uppercase tracking-widest text-gold-600 dark:text-gold-500">
            Services
          </p>
          <h2 id="services-heading" className="font-display font-bold text-2xl sm:text-3xl text-gray-900 dark:text-white tracking-tight">
            What I help hospitality teams build
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {SERVICES_LIST.map((service) => (
            <div
              key={service.number}
              className="p-6 rounded-2xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 space-y-3"
            >
              <span className="block font-mono text-xs font-semibold text-gold-600 dark:text-gold-500">
                {service.number}
              </span>
              <h3 className="font-display font-bold text-lg text-gray-900 dark:text-white leading-snug">
                {service.title}
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
                {service.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. HOW IT WORKS */}
      <section aria-labelledby="process-heading" className="space-y-6 pt-6 border-t border-gray-200 dark:border-zinc-800">
        <div className="space-y-1">
          <p className="text-xs font-mono uppercase tracking-widest text-gold-600 dark:text-gold-500">
            Process
          </p>
          <h2 id="process-heading" className="font-display font-bold text-2xl sm:text-3xl text-gray-900 dark:text-white tracking-tight">
            From idea to live website in days
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {PROCESS_STEPS.map((item) => (
            <div
              key={item.step}
              className="p-6 rounded-2xl border border-gray-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/30 space-y-2.5"
            >
              <span className="block font-mono text-xs font-semibold text-gold-600 dark:text-gold-500">
                STEP {item.step}
              </span>
              <h3 className="font-display font-bold text-lg text-gray-900 dark:text-white">
                {item.title}
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. ABOUT THE FOUNDER */}
      <section id="about" aria-labelledby="about-heading" className="scroll-mt-24 pt-6 border-t border-gray-200 dark:border-zinc-800">
        <div className="p-6 sm:p-8 rounded-3xl border border-gray-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/30 flex flex-col sm:flex-row items-center sm:items-start gap-6 sm:gap-8">
          {founderPortraitUrl && !founderImageFailed ? (
            <img
              src={founderPortraitUrl}
              alt="Stefan Sharf - Founder & CEO, NetVentures"
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setFounderImageFailed(true)}
              className="w-28 h-28 sm:w-36 sm:h-36 rounded-2xl object-cover border-2 border-gold-500/30 shadow-md shrink-0"
            />
          ) : (
            <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-2xl bg-zinc-100 dark:bg-zinc-900 border-2 border-gold-500/30 flex flex-col items-center justify-center text-zinc-400 dark:text-zinc-500 shrink-0">
              <User className="w-10 h-10 stroke-1 mb-1" />
              <span className="text-[11px] font-mono uppercase tracking-wider">Stefan Sharf</span>
            </div>
          )}

          <div className="space-y-3 text-center sm:text-left">
            <div className="space-y-1">
              <p className="text-xs font-mono uppercase tracking-widest text-gold-600 dark:text-gold-500">
                About the Founder
              </p>
              <h2 id="about-heading" className="font-display font-bold text-2xl text-gray-900 dark:text-white tracking-tight">
                Stefan Sharf
              </h2>
              <p className="text-sm font-semibold text-gold-600 dark:text-gold-500">
                Founder &amp; CEO, NetVentures
              </p>
            </div>

            <p className="text-sm sm:text-base text-gray-600 dark:text-gray-300 leading-relaxed max-w-2xl">
              I help hotels, restaurants, and service businesses replace broken links and generic profiles with fast, reliable websites and custom internal tools. I also publish practical guides on software, automation, and digital operations on the NetVentures blog.
            </p>

            <div className="pt-1">
              <a
                href="/blog"
                onClick={(e) => handleLink(e, '/blog')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-900 dark:text-white hover:text-gold-600 dark:hover:text-gold-500 transition-colors"
              >
                Read the NetVentures Blog <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 6. CONTACT & SOCIAL BUTTONS */}
      <section id="contact" aria-labelledby="contact-heading" className="scroll-mt-24 pt-6 border-t border-gray-200 dark:border-zinc-800 pb-4">
        <div className="p-7 sm:p-9 rounded-3xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 space-y-6">
          <div className="space-y-2 max-w-xl">
            <p className="text-xs font-mono uppercase tracking-widest text-gold-600 dark:text-gold-500">
              Contact
            </p>
            <h2 id="contact-heading" className="font-display font-bold text-2xl sm:text-3xl text-gray-900 dark:text-white tracking-tight">
              Ready to preview a website for your business?
            </h2>
            <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 leading-relaxed">
              For hospitality websites, custom management tools, or local visibility questions, email me directly or connect below.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href={`mailto:${publicEmail}`}
              className="whitespace-nowrap px-5 py-3 rounded-xl bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 font-semibold text-sm hover:opacity-90 transition-opacity inline-flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
            >
              <Mail className="h-4 w-4" />
              <span>{publicEmail}</span>
            </a>

            <button
              type="button"
              onClick={handleCopyEmail}
              className="whitespace-nowrap px-4 py-3 rounded-xl border border-gray-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-gray-800 dark:text-gray-200 font-semibold text-sm hover:border-gold-500/50 transition-colors inline-flex items-center gap-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
            >
              {copiedEmail ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  <span>Copy email</span>
                </>
              )}
            </button>

            <a
              href={SOCIAL_LINKS.youtube}
              target="_blank"
              rel="noopener noreferrer"
              className="whitespace-nowrap px-4 py-3 rounded-xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-gray-800 dark:text-gray-200 font-semibold text-sm hover:border-gold-500/50 transition-colors inline-flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
            >
              <Youtube className="h-4 w-4 text-gold-600 dark:text-gold-500" />
              <span>YouTube</span>
            </a>

            <a
              href={SOCIAL_LINKS.facebook}
              target="_blank"
              rel="noopener noreferrer"
              className="whitespace-nowrap px-4 py-3 rounded-xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-gray-800 dark:text-gray-200 font-semibold text-sm hover:border-gold-500/50 transition-colors inline-flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
            >
              <Facebook className="h-4 w-4 text-gold-600 dark:text-gold-500" />
              <span>Facebook</span>
            </a>
          </div>
        </div>
      </section>

      {/* IN-SITE INTERACTIVE DEMO PREVIEW MODAL (PREVIEW ONLY) */}
      {activePreviewDemo && (
        <div
          className="fixed inset-0 z-50 bg-zinc-950/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
          onClick={() => setActivePreviewDemo(null)}
        >
          <div
            className="w-full max-w-6xl h-[88vh] bg-white dark:bg-zinc-950 rounded-2xl border border-gray-200 dark:border-zinc-800 shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-gray-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900">
              <div className="min-w-0">
                <p className="font-display font-bold text-sm sm:text-base text-gray-900 dark:text-white truncate">
                  {activePreviewDemo.title}
                </p>
                <p className="text-[11px] font-mono text-gold-600 dark:text-gold-400 truncate">
                  {activePreviewDemo.category || 'Interactive Live Preview'}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <div className="inline-flex rounded-xl border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-0.5">
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('desktop')}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                      previewDevice === 'desktop'
                        ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950'
                        : 'text-gray-600 dark:text-gray-400'
                    }`}
                  >
                    <Monitor className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Desktop</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('mobile')}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                      previewDevice === 'mobile'
                        ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950'
                        : 'text-gray-600 dark:text-gray-400'
                    }`}
                  >
                    <Smartphone className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Mobile</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setActivePreviewDemo(null)}
                  aria-label="Close preview"
                  className="p-2 rounded-xl bg-zinc-200/70 dark:bg-zinc-800 text-gray-700 dark:text-gray-300 hover:bg-rose-500 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 bg-zinc-100 dark:bg-zinc-900 flex items-center justify-center p-2 sm:p-4 overflow-hidden">
              <div
                className={`h-full bg-white rounded-xl overflow-hidden shadow-lg border border-gray-200 dark:border-zinc-800 transition-all duration-200 ${
                  previewDevice === 'mobile' ? 'w-[390px] max-w-full' : 'w-full'
                }`}
              >
                <iframe
                  src={activePreviewDemo.url}
                  title={activePreviewDemo.title}
                  className="w-full h-full border-0 bg-white"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
