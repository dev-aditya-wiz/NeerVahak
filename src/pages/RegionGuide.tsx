/**
 * NeerVahak - Region-Specific Page
 * Fishing craft guides by coastal region
 */

import type { ReactNode } from 'react';
import { boats } from '../data/boats.json';
import type { BoatSpec } from '../engine/types';
import { MapPin, Fish, Wind, Waves, Calendar, ChevronRight, ArrowLeft } from 'lucide-react';
import { LiquidWaterLayout, WaterCard, WaterButton } from '../components';
import { t } from '../i18n/translations';

const _boats = boats as unknown as BoatSpec[];

interface RegionGuideProps {
  currentLanguage: string;
  onBack: () => void;
  onSelectBoat: (boat: BoatSpec) => void;
}

interface RegionGuideData {
  title: string;
  description: string;
  regions: Array<{
    name: string;
    boats: string[];
    tips: string[];
    weather: string;
  }>;
}

const regionData = {
  en: {
    title: 'Regional Fishing Craft Guide',
    description: 'Traditional boat types, local names, and safety tips by coastal region',
    regions: [
      {
        name: 'Tamil Nadu',
        boats: ['kattumaram', 'plank_vallam'],
        tips: [
          'Kattumarams are best for 2-3 people. Check freeboard during surf conditions.',
          'Plank vallams have good cargo capacity but require careful loading.',
          'Morning sea conditions are generally calmer than afternoon.'
        ],
        weather: 'Monsoon: May-Sep (Heavy), Northeast Monsoon: Oct-Dec (Moderate)'
      },
      {
        name: 'Kerala',
        boats: ['kattumaram', 'plank_vallam', 'dugout_canoe', 'masula_boat', 'coracle', 'padagu'],
        tips: [
          'Dugout canoes are ideal for rivers and small backwaters.',
          'Masula boats handle waves well with their flexible hull design.',
          'Coracles are very stable but have low cargo capacity.',
          'Watch for seasonal monsoon changes.'
        ],
        weather: 'Monsoon: June-Sep (Southwest), Dec-Mar (Northeast)'
      },
      {
        name: 'Karnataka',
        boats: ['dugout_canoe', 'coracle'],
        tips: [
          'Small coastal canoes for nearshore fishing.',
          'Avoid sailing during high surf warnings.',
          'Check tide charts for optimal fishing times.'
        ],
        weather: 'Monsoon: June-Sept, Winter: Dec-Feb (calm seas)'
      },
      {
        name: 'Goa',
        boats: ['dugout_canoe', 'plank_vallam'],
        tips: [
          'Goan craft handle strong currents well.',
          'Early morning fishing is popular - expect crowding.',
          'Always check local fishermen guild advisories.'
        ],
        weather: 'Monsoon: June-Sept, Winter: Dec-Feb'
      },
      {
        name: 'Gujarat',
        boats: ['dugout_canoe', 'hodi'],
        tips: [
          'Hodi hybrid craft are common in Gulf of Kutch.',
          'Check sea temperature for fish migration patterns.',
          'Strong tides influence fishing success - plan accordingly.'
        ],
        weather: 'Monsoon: June-Sept, Winter: Oct-Feb (best fishing)'
      },
      {
        name: 'Maharashtra',
        boats: ['dugout_canoe', 'dugout_canoe', 'hodi'],
        tips: [
          'Konkan coast has strong tidal streams.',
          'Fishing at creek mouths can be productive.',
          'Monitor sea state reports before departure.'
        ],
        weather: 'Monsoon: July-Sept, Winter: Nov-Feb'
      },
      {
        name: 'Odisha',
        boats: ['chandipur_boat', 'hodi'],
        tips: [
          'Chandipur boats are traditional clinker-built.',
          'Seasonal fish runs are predictable - plan trips accordingly.',
          'Coastal winds shift seasonally - know your direction.'
        ],
        weather: 'Monsoon: June-Oct, Winter: Oct-Mar'
      },
      {
        name: 'West Bengal',
        boats: ['chandipur_boat'],
        tips: [
          'Sundarbans fishing requires special precautions.',
          'Know navigation channels and tidal patterns.',
          'Community boat associations help share safety info.'
        ],
        weather: 'Monsoon: June-Oct, Winter: Dec-Mar'
      },
      {
        name: 'Andaman & Nicobar',
        boats: ['dugout_canoe'],
        tips: [
          'Island hopping requires careful planning.',
          'Coral reef navigation knowledge essential.',
          'Weather changes rapidly - check forecasts hourly.'
        ],
        weather: 'Monsoon: May-Oct, Winter: Nov-Apr'
      },
      {
        name: 'Andhra Pradesh',
        boats: ['kattumaram', 'masula_boat', 'padagu'],
        tips: [
          'Krishna delta has rich fishing grounds.',
          'Large Padagu boats for offshore fishing.',
          'Seasonal river mouth fishing popular.'
        ],
        weather: 'Monsoon: June-Sept, Winter: Oct-Feb'
      }
    ]
  },
  ta: {
    title: 'பясம்பர்ய மீனியல் கப்பல் வழிமுறை',
    description: 'பிரதேச சான்றிகள், உள்ளூர் பெயர்கள், மற்றும் பாதுகாப்பு குறிப்புகள்',
    regions: [
      {
        name: 'தமிழ்நாடு',
        boats: ['kattumaram', 'plank_vallam'],
        tips: [
          'கட்டுமராம் 2-3 பேருக்கு சிறந்தது. சர்க்கரை நிலைத்தன்மையைச் சரிபாருங்கள்.',
          'ப்ளாங் வல்லாம் பொருத்தமான எடை வளர்ச்சிக்கு ஏற்றது.'
        ],
        weather: 'கடல்நிலை: மே-செப்டம்பர் (பெரும்), திருச்சி கடல்நிலை: அக்டோ-டிசம்பர் (மத்தியம்)'
      }
    ]
  },
  ml: {
    title: 'പ്രദേശപരമായ മറിയില്ലിന്റെ ഗൈഡ്',
    description: 'പ്രദേശത്തെ പഴയ എത്തക്കുതിരുകൾ, സ്ഥാനപരമായ പേരുകൾ'
  },
  gu: {
    title: 'પ્રદેશિયલ માછલી જાળક માર્ગદર્શન',
    description: 'પરંપરાગત બોટ પ્રકારો, સ્થાનિક નામો'
  },
  bn: {
    title: 'প্রদেশভিত্তিক মাছ ধরার গাইড',
    description: 'বিভিন্ন অঞ্চলে প্রজাতন্তরের সম্পদ'
  },
  or: {
    title: 'ପ୍ରଦେଶ ଭିତ୍ତିକ ମଛି ଧରା ଗାଇଡ୍',
    description: 'ପରମ୍ପରାଗତ ଜାଳି ପ୍ରକାର'
  }
};

export function RegionGuide({ currentLanguage, onBack, onSelectBoat }: RegionGuideProps): ReactNode {
  const langKey = currentLanguage in regionData ? currentLanguage : 'en';
  const selectedData = regionData[langKey as keyof typeof regionData];
  const data: RegionGuideData = 'regions' in selectedData
    ? selectedData
    : { ...selectedData, regions: [] };

  return (
    <LiquidWaterLayout backgroundVariant="calm" className="text-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <WaterButton variant="secondary" size="sm" onClick={onBack}>
            <ArrowLeft className="w-4 h-4" />
            <span>{t('back', currentLanguage)}</span>
          </WaterButton>
          <span className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-sky-400/15 border border-sky-300/30 text-sky-100">
            {t('regionGuide', currentLanguage)}
          </span>
        </div>

        {/* Hero Title */}
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            {data.title}
          </h1>
          <p className="text-sm sm:text-base text-sky-100/90">
            {data.description}
          </p>
        </div>

        {/* Region Cards */}
        <div className="space-y-5">
          {data.regions.map((region, idx) => {
            const regionBoats = _boats.filter((b) => region.boats.includes(b.id));
            return (
              <WaterCard key={idx} className="p-5 sm:p-6 text-white space-y-5">
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-sky-500/20 border border-sky-300/35 flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5 text-sky-300" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h2 className="text-xl sm:text-2xl font-extrabold text-white m-0">
                      {region.name}
                    </h2>
                    <div className="inline-flex items-center gap-1.5 mt-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-sky-100">
                      <Waves className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                      <span>{region.weather}</span>
                    </div>
                  </div>
                </div>

                {/* Craft Types with Real 3D Images */}
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-sky-200 mb-3">
                    Local Craft Types
                  </h3>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {regionBoats.map((boat) => {
                      const localName =
                        boat.nameLocal?.[currentLanguage as keyof typeof boat.nameLocal] ||
                        boat.name;
                      return (
                        <button
                          key={boat.id}
                          type="button"
                          onClick={() => onSelectBoat(boat)}
                          className="group min-h-[64px] w-full flex items-center gap-3 p-3 rounded-2xl bg-slate-950/55 hover:bg-sky-500/20 border border-white/15 hover:border-sky-300/50 text-left transition-all"
                        >
                          <img
                            src={boat.image || '/boats/fishing-boat.png'}
                            alt={localName}
                            className="w-14 h-11 rounded-xl object-cover border border-white/20 shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="font-bold text-sm text-white truncate">
                              {localName}
                            </div>
                            <div className="text-xs text-slate-200 tabular-nums">
                              {boat.L}m × {boat.B}m •{' '}
                              {boat.deckType === 'open'
                                ? t('openCraft', currentLanguage)
                                : t('deckedCraft', currentLanguage)}
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-sky-300 shrink-0 group-hover:translate-x-0.5 transition-transform" />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Safety Tips */}
                <div className="rounded-2xl bg-slate-950/40 border border-white/10 p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-300 mb-2.5 flex items-center gap-2">
                    <Fish className="w-4 h-4" />
                    Safety Tips
                  </h3>
                  <ul className="space-y-2 text-sm text-slate-100">
                    {region.tips.map((tip, tidx) => (
                      <li key={tidx} className="flex items-start gap-2.5">
                        <span className="mt-1.5 w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </WaterCard>
            );
          })}
        </div>

        {/* Seasonal Calendar */}
        <WaterCard className="p-5 sm:p-6 text-white">
          <h2 className="text-xl font-extrabold text-white mb-4 flex items-center gap-2.5">
            <Calendar className="w-5 h-5 text-sky-300" />
            <span>Seasonal Fishing Calendar</span>
          </h2>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-white/15 text-sky-200 text-xs uppercase tracking-wider">
                  <th className="text-left py-3 pr-4">Region</th>
                  <th className="text-left py-3 pr-4">Monsoon</th>
                  <th className="text-left py-3 pr-4">Best Fishing</th>
                  <th className="text-left py-3 pr-4">Key Tips</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                <tr className="hover:bg-white/5">
                  <td className="py-3 pr-4 font-bold text-white">Tamil Nadu</td>
                  <td className="py-3 pr-4 text-amber-200 tabular-nums">May-Sep</td>
                  <td className="py-3 pr-4 text-emerald-300 font-medium tabular-nums">Oct-Dec, Mar-Apr</td>
                  <td className="py-3 pr-4 text-slate-100">Check freeboard in surf</td>
                </tr>
                <tr className="hover:bg-white/5">
                  <td className="py-3 pr-4 font-bold text-white">Kerala</td>
                  <td className="py-3 pr-4 text-amber-200 tabular-nums">Jun-Sep, Dec-Mar</td>
                  <td className="py-3 pr-4 text-emerald-300 font-medium tabular-nums">Sep-Nov, Feb-Apr</td>
                  <td className="py-3 pr-4 text-slate-100">Backwater craft stable</td>
                </tr>
                <tr className="hover:bg-white/5">
                  <td className="py-3 pr-4 font-bold text-white">Goa</td>
                  <td className="py-3 pr-4 text-amber-200 tabular-nums">Jun-Sep</td>
                  <td className="py-3 pr-4 text-emerald-300 font-medium tabular-nums">Oct-Apr</td>
                  <td className="py-3 pr-4 text-slate-100">Morning fishing popular</td>
                </tr>
                <tr className="hover:bg-white/5">
                  <td className="py-3 pr-4 font-bold text-white">Gujarat</td>
                  <td className="py-3 pr-4 text-amber-200 tabular-nums">Jun-Sep</td>
                  <td className="py-3 pr-4 text-emerald-300 font-medium tabular-nums">Oct-Feb</td>
                  <td className="py-3 pr-4 text-slate-100">Winter season longest</td>
                </tr>
                <tr className="hover:bg-white/5">
                  <td className="py-3 pr-4 font-bold text-white">Odisha</td>
                  <td className="py-3 pr-4 text-amber-200 tabular-nums">Jun-Oct</td>
                  <td className="py-3 pr-4 text-emerald-300 font-medium tabular-nums">Oct-Mar</td>
                  <td className="py-3 pr-4 text-slate-100">Hilsa season special</td>
                </tr>
              </tbody>
            </table>
          </div>
        </WaterCard>

        {/* Safety Notes */}
        <WaterCard className="p-5 sm:p-6 bg-amber-500/12 border-amber-300/35 text-white">
          <h2 className="text-base font-extrabold text-amber-200 mb-3 flex items-center gap-2">
            <Wind className="w-5 h-5 text-amber-300" />
            <span>Important Safety Notes</span>
          </h2>
          <ul className="text-sm text-amber-50/95 space-y-2">
            <li>• Always check local fishermen guild advisories before departing.</li>
            <li>• Weather can change rapidly — check forecasts throughout the day.</li>
            <li>• Plan trips around tidal patterns for maximum safety.</li>
            <li>• Share your fishing plans with family or friends.</li>
            <li>• Use NeerVahak as a pre-departure checklist, not a guarantee.</li>
          </ul>
        </WaterCard>
      </div>
    </LiquidWaterLayout>
  );
}