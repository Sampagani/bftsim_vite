import { useState } from 'react';
import { X, Download, RotateCcw, LogOut, WifiOff, User } from 'lucide-react';
import type { BftStorageState } from '../data/biofloc';

interface ProfileModalProps {
  open: boolean;
  onClose: () => void;
  state: BftStorageState;
  onUpdateProfile: (farmName: string, displayName: string, activeTank: string) => void;
  onExportData: () => void;
  onResetDemo: () => void;
  onReplayOnboarding: () => void;
  onSignOut: () => void;
}

export function ProfileModal({
  open,
  onClose,
  state,
  onUpdateProfile,
  onExportData,
  onResetDemo,
  onReplayOnboarding,
  onSignOut,
}: ProfileModalProps) {
  const [farmName, setFarmName] = useState(state.farmName);
  const [displayName, setDisplayName] = useState(state.userDisplayName);
  const [activeTank, setActiveTank] = useState(state.activeTank);

  if (!open) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile(
      farmName.trim() || state.farmName,
      displayName.trim() || state.userDisplayName,
      activeTank.trim() || state.activeTank
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-abysse/50 backdrop-blur-xs p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-ecume text-abysse rounded-t-[28px] sm:galet-lg shadow-xl border border-sable max-h-[92vh] overflow-y-auto animate-stage-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-sable">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-full bg-abysse text-floc flex items-center justify-center shrink-0">
              {state.authMode === 'offline' ? <WifiOff className="w-4 h-4" /> : <User className="w-4 h-4" />}
            </span>
            <div>
              <h2 id="profile-modal-title" className="font-headline text-xl font-semibold text-abysse">
                {state.authMode === 'offline' ? 'Mode hors-ligne' : 'Compte local BFTSim'}
              </h2>
              <p className="text-xs text-texte-doux">Stockage local persistant</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le profil"
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-full border border-galet-border bg-fond text-abysse hover:bg-sable"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 flex flex-col gap-4">
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-texte-doux">Nom de la ferme</span>
            <input
              type="text"
              value={farmName}
              onChange={(e) => setFarmName(e.target.value)}
              className="min-h-[44px] rounded-xl border border-galet-border bg-fond px-3.5 py-2 text-sm focus:border-lagon focus:outline-none focus:ring-2 focus:ring-lagon/20"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-texte-doux">Nom affiché</span>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="min-h-[44px] rounded-xl border border-galet-border bg-fond px-3.5 py-2 text-sm focus:border-lagon focus:outline-none focus:ring-2 focus:ring-lagon/20"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-texte-doux">Bassin actif</span>
            <input
              type="text"
              value={activeTank}
              onChange={(e) => setActiveTank(e.target.value)}
              className="min-h-[44px] rounded-xl border border-galet-border bg-fond px-3.5 py-2 text-sm focus:border-lagon focus:outline-none focus:ring-2 focus:ring-lagon/20"
            />
          </label>

          <button
            type="submit"
            className="w-full min-h-[44px] rounded-full bg-abysse hover:bg-abysse-soft text-ecume font-semibold text-sm transition-colors mt-1"
          >
            Enregistrer les préférences
          </button>

          <div className="pt-4 mt-1 border-t border-sable flex flex-col gap-2">
            <button
              type="button"
              onClick={onExportData}
              className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-full border border-galet-border bg-fond hover:bg-sable text-sm font-medium text-abysse transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Exporter mes données (JSON)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onReplayOnboarding();
                onClose();
              }}
              className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-full border border-galet-border bg-fond hover:bg-sable text-sm font-medium text-abysse transition-colors"
            >
              <span>Revoir les 4 écrans d’accueil</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onResetDemo();
                onClose();
              }}
              className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-full border border-galet-border bg-fond hover:bg-sable text-sm font-medium text-texte-doux transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Réinitialiser les données</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onSignOut();
                onClose();
              }}
              className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-full text-sm font-medium text-urgence hover:bg-urgence-soft transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Retour à l’écran de connexion</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
