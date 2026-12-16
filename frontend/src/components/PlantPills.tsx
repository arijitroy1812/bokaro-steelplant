'use client';
import { useApp } from '@/lib/app-context';
import { cn } from '@/lib/utils';

const DOTS = ['bg-orange-500', 'bg-green-600', 'bg-violet-500', 'bg-teal-600', 'bg-sky-500', 'bg-rose-500', 'bg-amber-500', 'bg-slate-500'];

// Plant / chiller selector shown under the Logbook menu. Shares the selection with the top-bar plant picker.
export default function PlantPills({ showAll = true }: { showAll?: boolean }) {
  const { user, selectedPlant, setSelectedPlant } = useApp();
  const plants = user?.plants || [];
  if (plants.length === 0) return null;
  const pill = 'inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-4 py-1.5 text-sm font-semibold uppercase tracking-wide transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-royal/60';
  return (
    <div role="tablist" aria-label="Select plant" className="-mx-3 mb-4 flex gap-2 overflow-x-auto px-3 pb-1 sm:mx-0 sm:px-0">
      {showAll && plants.length > 1 && (
        <button role="tab" aria-selected={selectedPlant === ''} onClick={() => setSelectedPlant('')}
          className={cn(pill, selectedPlant === '' ? 'border-royal bg-royal text-white shadow' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50')}>
          <span className="h-2 w-2 rounded-full bg-white/80 ring-1 ring-slate-300" />All plants
        </button>
      )}
      {plants.map((p, i) => {
        const active = selectedPlant === String(p.id);
        return (
          <button key={p.id} role="tab" aria-selected={active} onClick={() => setSelectedPlant(String(p.id))}
            className={cn(pill, active ? 'border-royal bg-royal text-white shadow' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50')}>
            <span className={cn('h-2 w-2 rounded-full', active ? 'bg-white' : DOTS[i % DOTS.length])} />{p.name}
          </button>
        );
      })}
    </div>
  );
}
