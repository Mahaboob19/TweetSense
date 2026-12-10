
import {
  Activity,
  ArrowRight,
  BarChart3,
  Building2,
  MessageSquareText,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserRound,
  Zap,
} from 'lucide-react';

import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';

import Navbar from '../../components/layout/Navbar';

// Login functionality will be implemented in the Login module.
function handleLogin() {
  toast.info('Login functionality is coming soon.');
}

// ============================================
// ANALYTICS VISUAL
// ============================================

function AnalyticsVisual() {
  const bars = [35, 55, 43, 75, 58, 88, 65, 96, 72, 82, 60, 91];

  return (
    <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 p-5 shadow-2xl shadow-blue-950/15 sm:p-7">

      <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-blue-500/20 blur-3xl" />
      <div className="absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-cyan-500/15 blur-3xl" />

      <div className="relative z-10">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-300">
              TweetSense Intelligence
            </p>

            <h3 className="mt-1 text-xl font-bold text-white">
              Sentiment Overview
            </h3>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/10 p-3 text-cyan-300">
            <Activity size={23} />
          </div>
        </div>

        {/* Sentiment Statistics */}
        <div className="mt-7 grid grid-cols-3 gap-3">

          <div className="rounded-xl border border-white/10 bg-white/5 p-3">
            <p className="text-xs text-slate-400">Positive</p>
            <p className="mt-2 text-2xl font-bold text-emerald-400">72%</p>
            <TrendingUp size={16} className="mt-2 text-emerald-400" />
          </div>

          <div className="rounded-xl border border-white/10 bg-white/5 p-3">
            <p className="text-xs text-slate-400">Neutral</p>
            <p className="mt-2 text-2xl font-bold text-blue-400">18%</p>
            <Activity size={16} className="mt-2 text-blue-400" />
          </div>

          <div className="rounded-xl border border-white/10 bg-white/5 p-3">
            <p className="text-xs text-slate-400">Negative</p>
            <p className="mt-2 text-2xl font-bold text-rose-400">10%</p>
            <BarChart3 size={16} className="mt-2 text-rose-400" />
          </div>

        </div>

        {/* Sentiment Chart */}
        <div className="mt-5 rounded-2xl border border-white/10 bg-white/5 p-4">

          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-white">
              Sentiment Activity
            </p>

            <span className="text-xs text-slate-400">
              Illustrative preview
            </span>
          </div>

          <div className="mt-5 flex h-36 items-end justify-between gap-2">
            {bars.map((height, index) => (
              <div
                key={index}
                className="flex-1 rounded-t-md bg-gradient-to-t from-blue-600 to-cyan-300 opacity-90 transition-all duration-300 hover:opacity-100"
                style={{ height: `${height}%` }}
              />
            ))}
          </div>

          <div className="mt-3 flex justify-between text-xs text-slate-400">
            <span>Earlier</span>
            <span>Recent</span>
          </div>
        </div>

        {/* Insight Message */}
        <div className="mt-5 flex items-center gap-3 rounded-xl border border-cyan-300/20 bg-cyan-300/10 p-4">
          <Sparkles className="shrink-0 text-cyan-300" size={21} />

          <p className="text-sm leading-6 text-slate-200">
            Understand public opinion through structured sentiment analysis.
          </p>
        </div>

      </div>
    </div>
  );
}

// ============================================
// HERO SECTION
// ============================================

function HeroSection() {
  return (
    <section className="grid items-center gap-12 py-16 lg:grid-cols-2 lg:gap-16 lg:py-24">

      {/* Hero Content */}
      <div>

        <div className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700">
          <Sparkles size={16} />
          Social Media Sentiment Intelligence
        </div>

        <h1 className="mt-7 max-w-2xl text-4xl font-extrabold leading-[1.15] tracking-tight text-slate-950 sm:text-5xl lg:text-6xl">
          Understand public opinion.

          <span className="mt-2 block text-blue-700">
            Discover what people really feel.
          </span>
        </h1>

        <p className="mt-7 max-w-xl text-base leading-8 text-slate-600 sm:text-lg">
          Transform social media conversations into meaningful insights.
          Analyze sentiment, understand public opinion and discover the
          emotions behind every tweet.
        </p>

        {/* Hero Actions */}
        <div className="mt-9 flex flex-wrap gap-4">

          <Link
            to="/register"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-7 py-4 font-semibold text-white shadow-lg shadow-blue-200 transition hover:-translate-y-1 hover:bg-blue-800"
          >
            Get Started
            <ArrowRight size={19} />
          </Link>

          <Link
            to="/login?type=personal"
            className="rounded-xl border border-slate-300 bg-white px-7 py-4 font-semibold text-slate-800 transition hover:border-blue-300 hover:bg-blue-50"
          >
            Login
          </Link>

        </div>

        {/* Trust Indicators */}
        <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-3 text-sm text-slate-500">

          <span className="flex items-center gap-2">
            <ShieldCheck size={17} className="text-emerald-600" />
            Insight-driven analysis
          </span>

          <span className="flex items-center gap-2">
            <Zap size={17} className="text-blue-600" />
            ML-powered intelligence
          </span>

        </div>
      </div>

      {/* Hero Illustration */}
      <div className="relative">

        <div className="absolute -inset-5 rounded-full bg-blue-100/70 blur-3xl" />

        <div className="relative">
          <AnalyticsVisual />
        </div>

      </div>

    </section>
  );
}

// ============================================
// USER TYPE DATA
// ============================================

const userTypes = [
  {
    title: 'Business User',
    description:
      'Understand how customers perceive your brand and make informed business decisions using social media insights.',
    icon: Building2,
    color: 'blue',
    route: '/login?type=business',
    features: [
      'Brand Sentiment Analysis',
      'Customer Opinion Insights',
      'Reputation Monitoring',
      'Competitor Analysis',
    ],
  },
  {
    title: 'Normal User',
    description:
      'Explore public opinions and understand the sentiment behind individual tweets and social media conversations.',
    icon: UserRound,
    color: 'teal',
    route: '/login?type=personal',
    features: [
      'Single Tweet Analysis',
      'Bulk Tweet Analysis',
      'Sentiment Classification',
      'Personal Analysis History',
    ],
  },
];

// ============================================
// USER TYPE CARDS
// ============================================

function UserTypeCards() {
  return (
    <section className="grid gap-6 lg:grid-cols-2">

      {userTypes.map((user) => {
        const Icon = user.icon;
        const isBusiness = user.color === 'blue';

        return (
          <article
            key={user.title}
            className={`rounded-3xl border p-7 sm:p-9 ${
              isBusiness
                ? 'border-blue-100 bg-blue-50/60'
                : 'border-teal-100 bg-teal-50/60'
            }`}
          >

            {/* User Icon */}
            <div
              className={`flex h-14 w-14 items-center justify-center rounded-2xl text-white shadow-lg ${
                isBusiness ? 'bg-blue-700' : 'bg-teal-600'
              }`}
            >
              <Icon size={27} />
            </div>

            {/* User Title */}
            <h2 className="mt-6 text-2xl font-bold text-slate-900">
              {user.title}
            </h2>

            {/* Description */}
            <p className="mt-3 max-w-xl leading-7 text-slate-600">
              {user.description}
            </p>

            {/* Features */}
            <div className="mt-6 flex flex-wrap gap-2">
              {user.features.map((feature) => (
                <span
                  key={feature}
                  className="rounded-full border border-white bg-white/80 px-3 py-2 text-xs font-medium text-slate-600"
                >
                  {feature}
                </span>
              ))}
            </div>

            {/* Registration Navigation */}
            <Link
              to={user.route}
              className={`mt-8 flex w-full items-center justify-center gap-2 rounded-xl px-5 py-4 font-semibold text-white transition hover:-translate-y-0.5 ${
              isBusiness
              ? 'bg-blue-700 hover:bg-blue-800'
              : 'bg-teal-600 hover:bg-teal-700'
               }`}
            >
              Continue as {user.title}
              <ArrowRight size={19} />
            </Link>

          </article>
        );
      })}

    </section>
  );
}

// ============================================
// FEATURE DATA
// ============================================

const features = [
  {
    icon: ScanSearch,
    title: 'Aspect-Level Opinion Analysis',
    description:
      'Understand individual opinions and identify the specific aspects people discuss in their conversations.',
    color: 'bg-blue-100 text-blue-700',
  },
  {
    icon: MessageSquareText,
    title: 'AI-Powered Insights',
    description:
      'Explore meaningful patterns and get a clearer understanding of analyzed social media conversations.',
    color: 'bg-violet-100 text-violet-700',
  },
  {
    icon: ShieldCheck,
    title: 'Sentiment Intelligence',
    description:
      'Identify positive, negative and neutral opinions to better understand public sentiment.',
    color: 'bg-teal-100 text-teal-700',
  },
];

// ============================================
// FEATURE HIGHLIGHTS
// ============================================

function FeatureHighlights() {
  return (
    <section className="py-20">

      <div className="mb-10 max-w-2xl">

        <p className="text-sm font-bold uppercase tracking-widest text-blue-700">
          Platform Capabilities
        </p>

        <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
          Intelligence behind every conversation
        </h2>

        <p className="mt-4 leading-7 text-slate-600">
          Discover the capabilities that help transform social media
          conversations into actionable information.
        </p>

      </div>

      <div className="grid gap-5 md:grid-cols-3">

        {features.map((feature) => {
          const Icon = feature.icon;

          return (
            <article
              key={feature.title}
              className="rounded-2xl border border-slate-200 bg-white p-7 transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-slate-200/60"
            >

              <div
                className={`flex h-12 w-12 items-center justify-center rounded-xl ${feature.color}`}
              >
                <Icon size={23} />
              </div>

              <h3 className="mt-6 text-lg font-bold text-slate-900">
                {feature.title}
              </h3>

              <p className="mt-3 text-sm leading-7 text-slate-600">
                {feature.description}
              </p>

            </article>
          );
        })}

      </div>

    </section>
  );
}

// ============================================
// FOOTER
// ============================================

function Footer() {
  return (
    <footer className="border-t border-slate-200 py-7">

      <div className="flex flex-col items-center justify-between gap-3 text-sm text-slate-500 sm:flex-row">

        <p>
          © {new Date().getFullYear()} TweetSense. All rights reserved.
        </p>

        <p>
          Understand opinions. Discover insights.
        </p>

      </div>

    </footer>
  );
}

// ============================================
// LANDING PAGE
// ============================================

function LandingPage() {
  return (
    <div className="min-h-screen bg-white">

      <Navbar />

      <main className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">

        <HeroSection />

        <UserTypeCards />

        <FeatureHighlights />

      </main>

      <div className="border-t border-slate-200 bg-slate-50">

        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
          <Footer />
        </div>

      </div>

    </div>
  );
}

export default LandingPage;
