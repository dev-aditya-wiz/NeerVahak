/**
 * NeerVahak - Landing Page
 */

import type { BoatSpec } from '../engine/types';
import { boats } from '../data/boats.json';

const _boats: BoatSpec[] = boats;

interface HomeProps {
  currentLanguage: string;
  onSelectBoat: (boat: BoatSpec) => void;
}

export function Home({ currentLanguage, onSelectBoat }: HomeProps): JSX.Element {
  const stats = [
    { value: '400+', label: 'Annual Fisher deaths\nfrom capsizing' },
    { value: '8', label: 'Traditional craft\ntypes supported' },
    { value: '5+', label: 'Coastal languages' },
    { value: '0', label: 'Hardware cost' },
  ];

  return (
    <div className="min-h-screen bg-bg-light dark:bg-bg-dark text-fg-light dark:text-fg-dark">
      <section className="relative pt-20 pb-32 px-4 text-center">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-5xl md:text-6xl font-bold mb-6 text-balance">
            Save Our Fishermen's Lives
          </h1>

          <p className="text-xl text-muted-light dark:text-muted-dark mb-10 max-w-2xl mx-auto text-balance">
            NeerVahak calculates real-time vessel stability for traditional Indian fishing craft.
            100% offline • Zero hardware • Works on ₹5,000 phones
          </p>

          <div className="mb-12">
            <button
              className="btn btn-primary btn-large"
              onClick={() => onSelectBoat(_boats[0])}
            >
              Launch App
            </button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-16">
            {stats.map((stat, idx) => (
              <div key={idx} className="bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-xl p-6">
                <div className="text-3xl font-bold text-accent-light dark:text-accent-dark mb-1">{stat.value}</div>
                <div className="text-sm text-muted-light dark:text-muted-dark">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}