import { useState } from 'react';
import { ChevronRight, Folder, Plus, X } from 'lucide-react';
import { ASSETS } from '../../data/assets';
import type { ResearchProject } from '../../data/research';
import { WavePageHeader } from '../WavePageHeader';

interface ResearchProjectsViewProps {
  projects: ResearchProject[];
  onOpenProject: (projectId: string) => void;
  onCreateProject: (title: string, farmsCount: number) => void;
}

export function ResearchProjectsView({
  projects,
  onOpenProject,
  onCreateProject,
}: ResearchProjectsViewProps) {
  const [showNew, setShowNew] = useState(false);
  const [title, setTitle] = useState('');
  const [farmsCount, setFarmsCount] = useState(3);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = title.trim();
    if (!cleaned) return;
    onCreateProject(cleaned, Math.max(1, farmsCount));
    setTitle('');
    setFarmsCount(3);
    setShowNew(false);
  };

  return (
    <div className="flex flex-col gap-6 max-w-2xl mx-auto w-full animate-stage-enter">
      <WavePageHeader
        title="Projets"
        imageSrc={ASSETS.hdrProjets}
        rightSlot={
          <button
            type="button"
            onClick={() => setShowNew((v) => !v)}
            aria-label="Nouveau projet"
            className="w-11 h-11 rounded-full bg-accent hover:bg-accent-hover text-white flex items-center justify-center shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            {showNew ? <X className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
          </button>
        }
      />

      {showNew && (
        <form
          onSubmit={handleSubmit}
          className="galet-lg bg-surface border border-hairline surface-elevated p-5 flex flex-col gap-4 animate-stage-enter"
        >
          <h2 className="font-headline font-semibold text-lg text-ink">
            Nouveau projet de recherche
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_130px] gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-ink-soft">Titre du projet</span>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex. Algues locales 2027"
                className="min-h-[44px] rounded-xl border border-hairline bg-canvas text-ink px-3.5 text-sm focus:border-biofloc focus:outline-none focus:ring-2 focus:ring-biofloc/20"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-ink-soft">Fermes</span>
              <input
                type="number"
                min={1}
                max={30}
                value={farmsCount}
                onChange={(e) => setFarmsCount(Number(e.target.value) || 1)}
                className="min-h-[44px] rounded-xl border border-hairline bg-canvas text-ink px-3.5 font-mono text-sm tabular-nums focus:border-biofloc focus:outline-none focus:ring-2 focus:ring-biofloc/20"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setShowNew(false)}
              className="min-h-[44px] px-4 rounded-full bg-canvas text-sm font-medium text-ink hover:bg-surface-muted"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-full bg-accent hover:bg-accent-hover text-white text-sm font-semibold"
            >
              Créer le projet
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-col gap-3.5">
        {projects.map((proj) => (
          <button
            key={proj.id}
            type="button"
            onClick={() => onOpenProject(proj.id)}
            className="w-full text-left min-h-[76px] galet-lg bg-surface border border-hairline hover:border-hairline-strong surface-elevated p-4 sm:p-5 flex items-center justify-between gap-4 transition-colors group"
          >
            <div className="flex items-center gap-4 min-w-0">
              <span className="w-11 h-11 rounded-[14px] bg-biofloc-soft text-biofloc flex items-center justify-center shrink-0">
                <Folder className="w-5 h-5" aria-hidden="true" />
              </span>
              <div className="flex flex-col min-w-0">
                <span className="font-headline font-semibold text-lg text-ink group-hover:text-biofloc transition-colors truncate">
                  {proj.title}
                </span>
                <span className="font-mono text-xs text-ink-faint tabular-nums">
                  {proj.farmsCount} fermes · {proj.agreementsCount}{' '}
                  {proj.agreementsCount > 1 ? 'accords' : 'accord'}
                </span>
              </div>
            </div>
            <ChevronRight
              className="w-5 h-5 text-ink-faint group-hover:text-ink group-hover:translate-x-0.5 transition-all shrink-0"
              aria-hidden="true"
            />
          </button>
        ))}
      </div>
    </div>
  );
}
