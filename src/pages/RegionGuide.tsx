/**
 * NeerVahak - Region-Specific Page
 * Fishing craft guides by coastal region
 */

import type { ReactNode } from 'react';
import { boats } from '../data/boats.json';
import type { BoatSpec } from '../engine/types';
import { MapPin, Fish, Wind, Waves, Calendar } from 'lucide-react';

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
    <div className="min-h-screen bg-bg-light dark:bg-bg-dark text-fg-light dark:text-fg-dark">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <button
            className="btn btn-outline btn-sm flex items-center gap-2"
            onClick={onBack}
          >
            ← Back
          </button>
          <h1 className="text-2xl font-bold">{data.title}</h1>
        </div>

        <p className="text-muted-light dark:text-muted-dark mb-6 text-center">{data.description}</p>

        {/* Region Grid */}
        <div className="space-y-4 mb-6">
          {data.regions.map((region, idx) => {
            const regionBoats = _boats.filter(b => region.boats.includes(b.id));
            return (
              <div
                key={idx}
                className="bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-2xl p-4"
              >
                <div className="flex items-start gap-4">
                  <MapPin className="w-5 h-5 text-sky-600 mt-0.5" />
                  <div className="flex-1">
                    <h2 className="text-lg font-bold mb-2">{region.name}</h2>

                    {/* Craft Types */}
                    <div className="mb-3">
                      <h3 className="text-sm font-semibold text-muted-light mb-2">Local Craft Types</h3>
                      <div className="grid md:grid-cols-2 gap-2">
                        {regionBoats.map(boat => (
                          <div
                            key={boat.id}
                            className="bg-bg-light dark:bg-navy-900 rounded-lg p-3 cursor-pointer hover:shadow-md transition-shadow"
                            onClick={() => onSelectBoat(boat)}
                          >
                            <div className="font-medium text-sm">
                              {boat.nameLocal?.[currentLanguage as keyof typeof boat.nameLocal] || boat.name}
                            </div>
                            <div className="text-xs text-muted-light">
                              {boat.L}m × {boat.B}m • {boat.deckType === 'open' ? 'Open' : 'Decked'}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Safety Tips */}
                    <div className="mb-3">
                      <h3 className="text-sm font-semibold text-muted-light mb-2 flex items-center gap-2">
                        <Fish className="w-4 h-4" />
                        Safety Tips
                      </h3>
                      <ul className="space-y-1 text-xs text-muted-light">
                        {region.tips.map((tip, tidx) => (
                          <li key={tidx} className="flex items-start gap-1.5">
                            <span className="text-amber-500">*</span>
                            {tip}
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Weather */}
                    <div>
                      <h3 className="text-sm font-semibold text-muted-light mb-2 flex items-center gap-2">
                        <Waves className="w-4 h-4" />
                        Typical Weather
                      </h3>
                      <div className="text-xs text-muted-light">{region.weather}</div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Seasonal Calendar */}
        <section className="bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-2xl p-4 mb-6">
          <h2 className="text-lg font-bold mb-3 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-sky-600" />
            Seasonal Fishing Calendar
          </h2>
          <div className="overflow-x-auto">
            <table className="min-w-full text-xs">
              <thead>
                <tr className="border-b border-border-light dark:border-border-dark">
                  <th className="text-left py-2 pr-4">Region</th>
                  <th className="py-2 pr-4">Monsoon</th>
                  <th className="py-2 pr-4">Best Fishing</th>
                  <th className="py-2 pr-4">Key Tips</th>
                </tr>
              </thead>
              <tbody className="text-muted-light">
                <tr className="border-b border-border-light dark:border-border-dark">
                  <td className="py-2 pr-4">Tamil Nadu</td>
                  <td className="py-2 pr-4">May-Sep</td>
                  <td className="py-2 pr-4">Oct-Dec, Mar-Apr</td>
                  <td className="py-2 pr-4">Check freeboard in surf</td>
                </tr>
                <tr className="border-b border-border-light dark:border-border-dark">
                  <td className="py-2 pr-4">Kerala</td>
                  <td className="py-2 pr-4">Jun-Sep, Dec-Mar</td>
                  <td className="py-2 pr-4">Sep-Nov, Feb-Apr</td>
                  <td className="py-2 pr-4">Backwater craft stable</td>
                </tr>
                <tr className="border-b border-border-light dark:border-border-dark">
                  <td className="py-2 pr-4">Goa</td>
                  <td className="py-2 pr-4">Jun-Sep</td>
                  <td className="py-2 pr-4">Oct-Apr</td>
                  <td className="py-2 pr-4">Morning fishing popular</td>
                </tr>
                <tr className="border-b border-border-light dark:border-border-dark">
                  <td className="py-2 pr-4">Gujarat</td>
                  <td className="py-2 pr-4">Jun-Sep</td>
                  <td className="py-2 pr-4">Oct-Feb</td>
                  <td className="py-2 pr-4">Winter season longest</td>
                </tr>
                <tr>
                  <td className="py-2 pr-4">Odisha</td>
                  <td className="py-2 pr-4">Jun-Oct</td>
                  <td className="py-2 pr-4">Oct-Mar</td>
                  <td className="py-2 pr-4">Hilsa season special</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Safety Notes */}
        <section className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-2xl p-4">
          <h2 className="text-sm font-bold mb-2 flex items-center gap-2">
            <Wind className="w-4 h-4 text-amber-600" />
            Important Safety Notes
          </h2>
          <ul className="text-xs text-amber-900 dark:text-amber-200 space-y-1">
            <li>Always check local fishermen guild advisories before departing.</li>
            <li>Weather can change rapidly - check forecasts throughout the day.</li>
            <li>Plan trips around tidal patterns for maximum safety.</li>
            <li>Share your fishing plans with family or friends.</li>
            <li>Use NeerVahak as a pre-departure checklist, not a guarantee.</li>
          </ul>
        </section>
      </div>
    </div>
  );
}