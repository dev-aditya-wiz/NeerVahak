/**
 * NeerVahak - Regional Fishing Craft Guide
 * Coastal craft types, monsoon calendar, and safety notes.
 */

import type { ReactNode } from 'react';
import { boats } from '../data/boats.json';
import type { BoatSpec } from '../engine/types';
import { MapPin, Fish, Wind, Waves, Calendar, ChevronRight, ArrowLeft } from 'lucide-react';
import { SurfaceCard, ActionButton } from '../components';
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
          'Morning sea conditions are generally calmer than afternoon.',
        ],
        weather: 'Monsoon: May-Sep (Heavy), Northeast Monsoon: Oct-Dec (Moderate)',
      },
      {
        name: 'Kerala',
        boats: ['kattumaram', 'plank_vallam', 'dugout_canoe', 'masula_boat', 'coracle', 'padagu'],
        tips: [
          'Dugout canoes are ideal for rivers and small backwaters.',
          'Masula boats handle waves well with their flexible hull design.',
          'Coracles are very stable but have low cargo capacity.',
          'Watch for seasonal monsoon changes.',
        ],
        weather: 'Monsoon: June-Sep (Southwest), Dec-Mar (Northeast)',
      },
      {
        name: 'Karnataka',
        boats: ['dugout_canoe', 'coracle'],
        tips: [
          'Small coastal canoes for nearshore fishing.',
          'Avoid sailing during high surf warnings.',
          'Check tide charts for optimal fishing times.',
        ],
        weather: 'Monsoon: June-Sept, Winter: Dec-Feb (calm seas)',
      },
      {
        name: 'Goa',
        boats: ['dugout_canoe', 'plank_vallam'],
        tips: [
          'Goan craft handle strong currents well.',
          'Early morning fishing is popular - expect crowding.',
          'Always check local fishermen guild advisories.',
        ],
        weather: 'Monsoon: June-Sept, Winter: Dec-Feb',
      },
      {
        name: 'Gujarat',
        boats: ['dugout_canoe', 'hodi'],
        tips: [
          'Hodi hybrid craft are common in Gulf of Kutch.',
          'Check sea temperature for fish migration patterns.',
          'Strong tides influence fishing success - plan accordingly.',
        ],
        weather: 'Monsoon: June-Sept, Winter: Oct-Feb (best fishing)',
      },
      {
        name: 'Maharashtra',
        boats: ['dugout_canoe', 'hodi'],
        tips: [
          'Konkan coast has strong tidal streams.',
          'Fishing at creek mouths can be productive.',
          'Monitor sea state reports before departure.',
        ],
        weather: 'Monsoon: July-Sept, Winter: Nov-Feb',
      },
      {
        name: 'Odisha',
        boats: ['chandipur_boat', 'hodi'],
        tips: [
          'Chandipur boats are traditional clinker-built.',
          'Seasonal fish runs are predictable - plan trips accordingly.',
          'Coastal winds shift seasonally - know your direction.',
        ],
        weather: 'Monsoon: June-Oct, Winter: Oct-Mar',
      },
      {
        name: 'West Bengal',
        boats: ['chandipur_boat'],
        tips: [
          'Sundarbans fishing requires special precautions.',
          'Know navigation channels and tidal patterns.',
          'Community boat associations help share safety info.',
        ],
        weather: 'Monsoon: June-Oct, Winter: Dec-Mar',
      },
      {
        name: 'Andaman & Nicobar',
        boats: ['dugout_canoe'],
        tips: [
          'Island hopping requires careful planning.',
          'Coral reef navigation knowledge essential.',
          'Weather changes rapidly - check forecasts hourly.',
        ],
        weather: 'Monsoon: May-Oct, Winter: Nov-Apr',
      },
      {
        name: 'Andhra Pradesh',
        boats: ['kattumaram', 'masula_boat', 'padagu'],
        tips: [
          'Krishna delta has rich fishing grounds.',
          'Large Padagu boats for offshore fishing.',
          'Seasonal river mouth fishing popular.',
        ],
        weather: 'Monsoon: June-Sept, Winter: Oct-Feb',
      },
    ],
  },
  ta: {
    title: 'பாரம்பரிய மீனியல் கப்பல் வழிமுறை',
    description: 'பிரதேச சான்றிகள், உள்ளூர் பெயர்கள், மற்றும் பாதுகாப்பு குறிப்புகள்',
    regions: [
      {
        name: 'தமிழ்நாடு',
        boats: ['kattumaram', 'plank_vallam'],
        tips: [
          'கட்டுமராம் 2-3 பேருக்கு சிறந்தது. சர்க்கரை நிலைத்தன்மையைச் சரிபாருங்கள்.',
          'ப்ளாங் வல்லாம் பொருத்தமான எடை வளர்ச்சிக்கு ஏற்றது.',
        ],
        weather: 'கடல்நிலை: மே-செப்டம்பர் (பெரும்), அக்டோ-டிசம்பர் (மத்தியம்)',
      },
    ],
  },
  ml: { title: 'പ്രദേശപരമായ മത്സ്യബന്ധന ഗൈഡ്', description: 'പ്രദേശത്തെ പരമ്പരാഗത വള്ളങ്ങൾ' },
  gu: { title: 'પ્રદેશિય માછલી બોટ માર્ગદર્શન', description: 'પરંપરાગત બોટ પ્રકારો, સ્થાનિક નામો' },
  bn: { title: 'প্রদেশভিত্তিক মাছ ধরার গাইড', description: 'বিভিন্ন অঞ্চলের ঐতিহ্যবাহী নৌকা' },
  or: { title: 'ପ୍ରଦେଶ ଭିତ୍ତିକ ମାଛ ଧରା ଗାଇଡ୍', description: 'ପରମ୍ପରାଗତ ଡଙ୍ଗା ପ୍ରକାର' },
};

export function RegionGuide({
  currentLanguage,
  onBack,
  onSelectBoat,
}: RegionGuideProps): ReactNode {
  const langKey = currentLanguage in regionData ? currentLanguage : 'en';
  const selectedData = regionData[langKey as keyof typeof regionData];
  const data: RegionGuideData =
    'regions' in selectedData ? selectedData : { ...selectedData, regions: [] };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold m-0 text-[#0F172A] dark:text-[#F8FAFC]">
            {data.title}
          </h1>
          <p className="text-sm text-[#475569] dark:text-[#CBD5E1] m-0 mt-0.5">
            {data.description}
          </p>
        </div>
        <ActionButton variant="outline" size="sm" onClick={onBack}>
          <ArrowLeft className="w-4 h-4" />
          <span>{t('back', currentLanguage)}</span>
        </ActionButton>
      </div>

      {/* Region Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {data.regions.map((region, idx) => {
          const regionBoats = _boats.filter((b) => region.boats.includes(b.id));
          return (
            <SurfaceCard
              key={idx}
              title={region.name}
              icon={<MapPin className="w-5 h-5 text-[#0369A1] dark:text-[#7DD3FC]" />}
              className="space-y-4"
            >
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#E0F2FE] dark:bg-[#0C2D48] border border-[#0369A1]/30 text-xs font-medium text-[#0C4A6E] dark:text-[#E0F2FE]">
                <Waves className="w-3.5 h-3.5 shrink-0" />
                <span>{region.weather}</span>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#CBD5E1] m-0">
                  Local Craft Types
                </h3>
                <div className="grid grid-cols-1 gap-2">
                  {regionBoats.map((boat) => {
                    const localName =
                      boat.nameLocal?.[currentLanguage as keyof typeof boat.nameLocal] ||
                      boat.name;
                    return (
                      <button
                        key={boat.id}
                        type="button"
                        onClick={() => onSelectBoat(boat)}
                        className="min-h-[56px] w-full flex items-center gap-3 p-2.5 rounded-lg bg-[#F8FAFC] dark:bg-[#0F1C2E] hover:bg-[#E0F2FE] dark:hover:bg-[#0C2D48] border border-[#CBD5E1] dark:border-[#263B54] hover:border-[#0369A1] text-left cursor-pointer transition-colors"
                      >
                        <img
                          src={boat.image || '/boats/fishing-boat.webp'}
                          alt={localName}
                          className="w-14 h-10 rounded-md object-cover border border-[#CBD5E1] dark:border-[#263B54] shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="font-bold text-sm text-[#0F172A] dark:text-[#F8FAFC] truncate">
                            {localName}
                          </div>
                          <div className="text-xs font-mono text-[#475569] dark:text-[#CBD5E1] tabular-nums">
                            {boat.L}m × {boat.B}m •{' '}
                            {boat.deckType === 'open' ? 'Open' : 'Decked'}
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-[#0369A1] dark:text-[#7DD3FC] shrink-0" />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-lg bg-[#F8FAFC] dark:bg-[#0F1C2E] border border-[#CBD5E1] dark:border-[#263B54] p-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#15803D] dark:text-[#86EFAC] mb-2 mt-0 flex items-center gap-1.5">
                  <Fish className="w-4 h-4" />
                  Safety Tips
                </h3>
                <ul className="space-y-1.5 text-xs sm:text-sm text-[#0F172A] dark:text-[#F8FAFC] m-0 p-0 list-none">
                  {region.tips.map((tip, tidx) => (
                    <li key={tidx} className="flex items-start gap-2">
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#15803D] dark:bg-[#86EFAC] shrink-0" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </SurfaceCard>
          );
        })}
      </div>

      {/* Seasonal Calendar */}
      <SurfaceCard
        title="Seasonal Fishing Calendar"
        icon={<Calendar className="w-5 h-5 text-[#0369A1] dark:text-[#7DD3FC]" />}
      >
        <div className="overflow-x-auto -mx-2 px-2">
          <table className="min-w-[560px] w-full text-sm border-collapse">
            <thead>
              <tr className="border-b-2 border-[#CBD5E1] dark:border-[#263B54] text-[#475569] dark:text-[#CBD5E1] text-xs uppercase tracking-wider">
                <th className="text-left py-2.5 pr-4">Region</th>
                <th className="text-left py-2.5 pr-4">Monsoon</th>
                <th className="text-left py-2.5 pr-4">Best Fishing</th>
                <th className="text-left py-2.5 pr-4">Key Tips</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#CBD5E1] dark:divide-[#263B54]">
              <tr>
                <td className="py-2.5 pr-4 font-bold">Tamil Nadu</td>
                <td className="py-2.5 pr-4 text-[#78350F] dark:text-[#FCD34D] tabular-nums">May-Sep</td>
                <td className="py-2.5 pr-4 text-[#14532D] dark:text-[#86EFAC] font-semibold tabular-nums">Oct-Dec, Mar-Apr</td>
                <td className="py-2.5 pr-4 text-[#475569] dark:text-[#CBD5E1]">Check freeboard in surf</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-bold">Kerala</td>
                <td className="py-2.5 pr-4 text-[#78350F] dark:text-[#FCD34D] tabular-nums">Jun-Sep, Dec-Mar</td>
                <td className="py-2.5 pr-4 text-[#14532D] dark:text-[#86EFAC] font-semibold tabular-nums">Sep-Nov, Feb-Apr</td>
                <td className="py-2.5 pr-4 text-[#475569] dark:text-[#CBD5E1]">Backwater craft stable</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-bold">Goa</td>
                <td className="py-2.5 pr-4 text-[#78350F] dark:text-[#FCD34D] tabular-nums">Jun-Sep</td>
                <td className="py-2.5 pr-4 text-[#14532D] dark:text-[#86EFAC] font-semibold tabular-nums">Oct-Apr</td>
                <td className="py-2.5 pr-4 text-[#475569] dark:text-[#CBD5E1]">Morning fishing popular</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-bold">Gujarat</td>
                <td className="py-2.5 pr-4 text-[#78350F] dark:text-[#FCD34D] tabular-nums">Jun-Sep</td>
                <td className="py-2.5 pr-4 text-[#14532D] dark:text-[#86EFAC] font-semibold tabular-nums">Oct-Feb</td>
                <td className="py-2.5 pr-4 text-[#475569] dark:text-[#CBD5E1]">Winter season longest</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-bold">Odisha</td>
                <td className="py-2.5 pr-4 text-[#78350F] dark:text-[#FCD34D] tabular-nums">Jun-Oct</td>
                <td className="py-2.5 pr-4 text-[#14532D] dark:text-[#86EFAC] font-semibold tabular-nums">Oct-Mar</td>
                <td className="py-2.5 pr-4 text-[#475569] dark:text-[#CBD5E1]">Hilsa season special</td>
              </tr>
            </tbody>
          </table>
        </div>
      </SurfaceCard>

      {/* Safety Notes */}
      <SurfaceCard
        tone="caution"
        title="Important Safety Notes"
        icon={<Wind className="w-5 h-5" />}
      >
        <ul className="text-sm space-y-1.5 m-0 p-0 list-none">
          <li>• Always check local fishermen guild advisories before departing.</li>
          <li>• Weather can change rapidly — check forecasts throughout the day.</li>
          <li>• Plan trips around tidal patterns for maximum safety.</li>
          <li>• Share your fishing plans with family or friends.</li>
          <li>• Use NeerVahak as a pre-departure checklist, not a guarantee.</li>
        </ul>
      </SurfaceCard>
    </div>
  );
}
