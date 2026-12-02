/**
 * NeerVahak - Contact / Support Page
 * Contact form and support information wrapped in LiquidWaterLayout
 */

import { useState, type ReactNode } from 'react';
import {
  Mail,
  MessageCircle,
  Star,
  MapPin,
  ExternalLink as LinkIcon
} from 'lucide-react';
import {
  LiquidWaterLayout,
  PageContent,
  FooterLayout,
  WaveAccent,
  WaterCard,
  WaterButton,
  WaveDivider,
} from '../components';

interface ContactProps {
  currentLanguage: string;
  onBack: () => void;
}

const contactInfo = [
  {
    icon: Mail,
    label: { en: 'Email Support', ta: 'மின்னஞ்சல் துணையுதவி' },
    value: { en: 'support@neervahak.org', ta: 'support@neervahak.org' },
    href: 'mailto:support@neervahak.org'
  },
  {
    icon: MapPin,
    label: { en: 'Report an Issue', ta: 'சிக்கலை அறிவிக்கவும்' },
    value: { en: 'GitHub Issues', ta: 'GitHub சிக்கல்கள்' },
    href: 'https://github.com/neervahak/neervahak/issues'
  },
  {
    icon: LinkIcon,
    label: { en: 'GitHub Repository', ta: 'GitHub எழுத்பிரிவு' },
    value: { en: 'github.com/neervahak/neervahak', ta: 'github.com/neervahak/neervahak' },
    href: 'https://github.com/neervahak/neervahak'
  }
];

const feedbackQuestions = [
  {
    id: 'bug',
    label: { en: 'I found a bug', ta: 'நான் ஒரு பைகை கண்டுபிடித்தேன்' },
    description: { en: 'Something is not working as expected', ta: 'செயல்பாடு நம்பகமாக இருக்கவில்லை' }
  },
  {
    id: 'feature',
    label: { en: 'New feature request', ta: 'புதிய அம்சம் வேண்மை' },
    description: { en: 'I would like to see this feature added', ta: 'நான் இந்த அம்சத்தை சேர்க்க வேண்டியிருக்கிறேன்' }
  },
  {
    id: 'translation',
    label: { en: 'Translation help', ta: 'மொழிபெயர்ப்பு உதவி' },
    description: { en: 'I can help translate to my local language', ta: 'நான் என் உள்ளூர் மொழிக்கு மொழிபெயர்ப்பில் உதவ முடியும்' }
  },
  {
    id: 'story',
    label: { en: 'Share my story', ta: 'என் கதையைப் பகிர' },
    description: { en: 'I want to share how this app helped my community', ta: 'நான் இந்த பயன்பாடு என் சமூகத்திற்கு எப்படி உதவியது என்று பகிர வேண்டும்' }
  }
];

export function Contact({ currentLanguage, onBack }: ContactProps): ReactNode {
  const [selectedFeedback, setSelectedFeedback] = useState<string>('');
  const [form, setForm] = useState({
    name: '',
    email: '',
    message: ''
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const feedbackLabel = feedbackQuestions.find(q => q.id === selectedFeedback)?.label;
    const feedbackName = feedbackLabel?.[currentLanguage as keyof typeof feedbackLabel] ||
      feedbackQuestions.find(q => q.id === selectedFeedback)?.label.en ||
      'General Feedback';
    const subject = selectedFeedback ? `Feedback: ${feedbackName}` : 'NeerVahak Feedback';
    const body = `Name: ${form.name}
Email: ${form.email}
Feedback Type: ${selectedFeedback || 'General'}

Message:
${form.message}

---
NeerVahak Feedback Form Submission`;
    window.location.href = `mailto:support@neervahak.org?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  return (
    <LiquidWaterLayout backgroundVariant="harbor">
      <PageContent className="max-w-4xl py-6">
        {/* Header */}
        <div className="flex justify-between items-center mb-2">
          <WaterButton variant="secondary" size="sm" onClick={onBack}>
            ← Back
          </WaterButton>
          <h1 className="text-2xl font-bold m-0 text-white">Contact &amp; Support</h1>
        </div>

        {/* Quick Help */}
        <WaterCard
          title="Quick Support Options"
          icon={<Star className="w-5 h-5 text-amber-400" />}
        >
          <div className="grid md:grid-cols-3 gap-3">
            {contactInfo.map((info, idx) => {
              const Icon = info.icon;
              const label = info.label[currentLanguage as keyof typeof info.label] || info.label.en;
              const value = info.value[currentLanguage as keyof typeof info.value] || info.value.en;
              return (
                <a
                  key={idx}
                  href={info.href}
                  className="min-h-[64px] bg-white/5 border border-white/15 rounded-xl p-3 text-sm hover:bg-white/10 transition-colors flex items-start gap-2.5 text-white no-underline"
                >
                  <Icon className="w-4 h-4 text-sky-400 mt-0.5 shrink-0" />
                  <div>
                    <div className="font-semibold">{label}</div>
                    <div className="text-xs text-slate-300">{value}</div>
                  </div>
                </a>
              );
            })}
          </div>
        </WaterCard>

        <WaveDivider color="sky" height="sm" />

        {/* Feedback Form */}
        <WaterCard
          title="Send Feedback"
          subtitle="Help us improve NeerVahak for safer fishing communities"
          icon={<MessageCircle className="w-5 h-5 text-sky-400" />}
        >
          <div className="grid md:grid-cols-2 gap-2 mb-4">
            {feedbackQuestions.map((qitem) => {
              const label = qitem.label[currentLanguage as keyof typeof qitem.label] || qitem.label.en;
              const desc = qitem.description[currentLanguage as keyof typeof qitem.description] || qitem.description.en;
              return (
                <button
                  key={qitem.id}
                  type="button"
                  onClick={() => setSelectedFeedback(qitem.id)}
                  className={`min-h-[64px] p-3 rounded-xl border text-left text-sm transition-all ${
                    selectedFeedback === qitem.id
                      ? 'border-sky-400 bg-sky-500/20 text-white'
                      : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
                  }`}
                >
                  <div className="font-bold text-sm">{label}</div>
                  <div className="text-xs text-slate-300">{desc}</div>
                </button>
              );
            })}
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="text-xs text-slate-300 block mb-1">Name</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full min-h-[48px] px-3 py-2.5 rounded-xl border border-white/15 bg-slate-900/70 text-white focus:outline-none focus:ring-2 focus:ring-sky-400"
                placeholder="Your name"
              />
            </div>

            <div>
              <label className="text-xs text-slate-300 block mb-1">Email</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full min-h-[48px] px-3 py-2.5 rounded-xl border border-white/15 bg-slate-900/70 text-white focus:outline-none focus:ring-2 focus:ring-sky-400"
                placeholder="your@email.com"
              />
            </div>

            <div>
              <label className="text-xs text-slate-300 block mb-1">Message</label>
              <textarea
                required
                rows={4}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-white/15 bg-slate-900/70 text-white focus:outline-none focus:ring-2 focus:ring-sky-400 resize-y"
                placeholder="How can we help?"
              />
            </div>

            <WaterButton type="submit" size="lg" variant="primary" haptic className="w-full">
              Send Feedback
            </WaterButton>
          </form>
        </WaterCard>

        {/* Project Info */}
        <WaterCard title="About NeerVahak">
          <div className="space-y-2 text-sm text-slate-200">
            <p className="m-0"><strong>Version:</strong> 1.0.0 (PWA)</p>
            <p className="m-0"><strong>License:</strong> MIT - Open source for community use</p>
            <p className="m-0"><strong>Target Users:</strong> Traditional Indian fishing communities, small-scale fishermen</p>
            <p className="m-0"><strong>Platforms:</strong> Android, iOS, Desktop (PWA), Windows, macOS</p>
          </div>

          <div className="mt-4 pt-4 border-t border-white/10">
            <h3 className="font-semibold mb-2 text-white">Languages Supported</h3>
            <div className="flex flex-wrap gap-2">
              {['English', 'தமிழ்', 'മലയാളം', 'ગુજરાતી', 'বাংলা', 'ଓଡ଼ିଆ'].map((lang, idx) => (
                <span
                  key={idx}
                  className="px-2.5 py-1 rounded-lg bg-sky-500/20 border border-sky-400/25 text-xs font-medium text-sky-200"
                >
                  {lang}
                </span>
              ))}
            </div>
          </div>
        </WaterCard>
      </PageContent>

      <FooterLayout>
        <p className="text-xs text-slate-300 text-center m-0">
          🌊 NeerVahak is maintained by volunteers and community contributors. Made for fishing communities.
        </p>
        <WaveAccent />
      </FooterLayout>
    </LiquidWaterLayout>
  );
}
