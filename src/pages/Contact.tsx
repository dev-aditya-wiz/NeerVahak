/**
 * NeerVahak - Contact / Support Page
 * Solid Daylight/Night feedback and support links.
 */

import { useState, type ReactNode } from 'react';
import { Mail, MessageCircle, Star, MapPin, ExternalLink as LinkIcon, ArrowLeft } from 'lucide-react';
import { SurfaceCard, ActionButton } from '../components';

interface ContactProps {
  currentLanguage: string;
  onBack: () => void;
}

const contactInfo = [
  {
    icon: Mail,
    label: { en: 'Email Support', ta: 'மின்னஞ்சல் உதவி' },
    value: { en: 'support@neervahak.org', ta: 'support@neervahak.org' },
    href: 'mailto:support@neervahak.org',
  },
  {
    icon: MapPin,
    label: { en: 'Report an Issue', ta: 'சிக்கலை அறிவிக்கவும்' },
    value: { en: 'GitHub Issues', ta: 'GitHub சிக்கல்கள்' },
    href: 'https://github.com/neervahak/neervahak/issues',
  },
  {
    icon: LinkIcon,
    label: { en: 'GitHub Repository', ta: 'GitHub' },
    value: { en: 'github.com/neervahak/neervahak', ta: 'github.com/neervahak/neervahak' },
    href: 'https://github.com/neervahak/neervahak',
  },
];

const feedbackQuestions = [
  {
    id: 'bug',
    label: { en: 'I found a bug', ta: 'பிழை கண்டேன்' },
    description: { en: 'Something is not working as expected', ta: 'செயல்பாட்டில் சிக்கல் உள்ளது' },
  },
  {
    id: 'feature',
    label: { en: 'New feature request', ta: 'புதிய அம்சம்' },
    description: { en: 'I would like to see this feature added', ta: 'புதிய வசதியைச் சேர்க்கவும்' },
  },
  {
    id: 'translation',
    label: { en: 'Translation help', ta: 'மொழிபெயர்ப்பு உதவி' },
    description: { en: 'I can help translate to my local language', ta: 'உள்ளூர் மொழியில் உதவ முடியும்' },
  },
  {
    id: 'story',
    label: { en: 'Share my story', ta: 'என் அனுபவம்' },
    description: { en: 'Share how this app helped my community', ta: 'சமூகத்திற்கு உதவிய விதம்' },
  },
];

export function Contact({ currentLanguage, onBack }: ContactProps): ReactNode {
  const [selectedFeedback, setSelectedFeedback] = useState<string>('');
  const [form, setForm] = useState({ name: '', email: '', message: '' });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const feedbackLabel = feedbackQuestions.find((q) => q.id === selectedFeedback)?.label;
    const feedbackName =
      feedbackLabel?.[currentLanguage as keyof typeof feedbackLabel] ||
      feedbackQuestions.find((q) => q.id === selectedFeedback)?.label.en ||
      'General Feedback';
    const subject = selectedFeedback ? `Feedback: ${feedbackName}` : 'NeerVahak Feedback';
    const body = `Name: ${form.name}\nEmail: ${form.email}\nFeedback Type: ${selectedFeedback || 'General'}\n\nMessage:\n${form.message}\n\n---\nNeerVahak Feedback Form Submission`;
    window.location.href = `mailto:support@neervahak.org?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold m-0 text-[#0F172A] dark:text-[#F8FAFC]">
            Contact &amp; Support
          </h1>
          <p className="text-sm text-[#475569] dark:text-[#CBD5E1] m-0 mt-0.5">
            Report issues, suggest improvements, or contribute translations
          </p>
        </div>
        <ActionButton variant="outline" size="sm" onClick={onBack}>
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </ActionButton>
      </div>

      <SurfaceCard
        title="Quick Support Options"
        icon={<Star className="w-5 h-5 text-[#B45309] dark:text-[#FCD34D]" />}
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {contactInfo.map((info, idx) => {
            const Icon = info.icon;
            const label = info.label[currentLanguage as keyof typeof info.label] || info.label.en;
            const value = info.value[currentLanguage as keyof typeof info.value] || info.value.en;
            return (
              <a
                key={idx}
                href={info.href}
                className="min-h-[60px] bg-[#F8FAFC] dark:bg-[#0F1C2E] border border-[#CBD5E1] dark:border-[#263B54] hover:border-[#0369A1] rounded-xl p-3 text-sm flex items-start gap-2.5 text-[#0F172A] dark:text-[#F8FAFC] no-underline transition-colors"
              >
                <Icon className="w-4 h-4 text-[#0369A1] dark:text-[#7DD3FC] mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <div className="font-bold">{label}</div>
                  <div className="text-xs text-[#475569] dark:text-[#CBD5E1] truncate">{value}</div>
                </div>
              </a>
            );
          })}
        </div>
      </SurfaceCard>

      <SurfaceCard
        title="Send Feedback"
        subtitle="Help improve NeerVahak for coastal fishing communities"
        icon={<MessageCircle className="w-5 h-5 text-[#0369A1] dark:text-[#7DD3FC]" />}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 mb-4">
          {feedbackQuestions.map((qitem) => {
            const label = qitem.label[currentLanguage as keyof typeof qitem.label] || qitem.label.en;
            const desc =
              qitem.description[currentLanguage as keyof typeof qitem.description] ||
              qitem.description.en;
            const active = selectedFeedback === qitem.id;
            return (
              <button
                key={qitem.id}
                type="button"
                onClick={() => setSelectedFeedback(qitem.id)}
                className={`min-h-[56px] p-3 rounded-xl border text-left cursor-pointer transition-colors ${
                  active
                    ? 'border-[#0369A1] bg-[#E0F2FE] dark:bg-[#0C4A6E] text-[#0C4A6E] dark:text-white'
                    : 'border-[#CBD5E1] dark:border-[#263B54] bg-[#F8FAFC] dark:bg-[#0F1C2E] text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#0369A1]'
                }`}
              >
                <div className="font-bold text-sm">{label}</div>
                <div className={`text-xs ${active ? 'opacity-90' : 'text-[#475569] dark:text-[#CBD5E1]'}`}>
                  {desc}
                </div>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="text-xs font-bold text-[#475569] dark:text-[#CBD5E1] block mb-1">
              Name
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full min-h-[48px] px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#263B54] bg-[#F8FAFC] dark:bg-[#0F1C2E] text-[#0F172A] dark:text-[#F8FAFC] text-sm focus:outline-none focus:ring-2 focus:ring-[#0369A1]"
              placeholder="Your name"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-[#475569] dark:text-[#CBD5E1] block mb-1">
              Email
            </label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full min-h-[48px] px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#263B54] bg-[#F8FAFC] dark:bg-[#0F1C2E] text-[#0F172A] dark:text-[#F8FAFC] text-sm focus:outline-none focus:ring-2 focus:ring-[#0369A1]"
              placeholder="your@email.com"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-[#475569] dark:text-[#CBD5E1] block mb-1">
              Message
            </label>
            <textarea
              required
              rows={4}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#263B54] bg-[#F8FAFC] dark:bg-[#0F1C2E] text-[#0F172A] dark:text-[#F8FAFC] text-sm focus:outline-none focus:ring-2 focus:ring-[#0369A1] resize-y"
              placeholder="How can we help?"
            />
          </div>

          <ActionButton type="submit" size="lg" variant="primary" fullWidth>
            Send Feedback
          </ActionButton>
        </form>
      </SurfaceCard>

      <SurfaceCard title="Project Information">
        <div className="space-y-1.5 text-sm text-[#0F172A] dark:text-[#F8FAFC]">
          <p className="m-0"><strong>Version:</strong> 1.0.0 (Offline PWA)</p>
          <p className="m-0"><strong>License:</strong> MIT — Open source for community use</p>
          <p className="m-0"><strong>Target Users:</strong> Traditional Indian fishing communities</p>
          <p className="m-0"><strong>Platforms:</strong> Android, iOS, Desktop (PWA)</p>
        </div>

        <div className="mt-4 pt-3 border-t border-[#CBD5E1] dark:border-[#263B54]">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#CBD5E1] mb-2 mt-0">
            Supported Languages
          </h3>
          <div className="flex flex-wrap gap-2">
            {['English', 'हिन्दी', 'தமிழ்', 'മലയാളം', 'ગુજરાતી', 'বাংলা', 'ଓଡ଼ିଆ'].map((lang) => (
              <span
                key={lang}
                className="px-2.5 py-1 rounded-md bg-[#E0F2FE] dark:bg-[#0C4A6E] border border-[#0369A1]/30 text-xs font-semibold text-[#0C4A6E] dark:text-[#E0F2FE]"
              >
                {lang}
              </span>
            ))}
          </div>
        </div>
      </SurfaceCard>
    </div>
  );
}
