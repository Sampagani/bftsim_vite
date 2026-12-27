import { useRef, useState, type ChangeEvent } from 'react';
import { AlertTriangle, Bell, Camera, Check, Image as ImageIcon, Settings } from 'lucide-react';
import { ASSETS } from '../../data/assets';
import type { UserProfile } from '../../data/fieldPages';
import { MESSAGES } from '../../data/messages';
import { WavePageHeader } from '../WavePageHeader';

interface ProfilViewProps {
  profile: UserProfile;
  unreadNotificationsCount: number;
  onSaveProfile: (next: UserProfile) => void;
  onOpenNotifications: () => void;
  onOpenReglages: () => void;
}

export function ProfilView({
  profile,
  unreadNotificationsCount,
  onSaveProfile,
  onOpenNotifications,
  onOpenReglages,
}: ProfilViewProps) {
  const [firstName, setFirstName] = useState(profile.firstName);
  const [lastName, setLastName] = useState(profile.lastName);
  const [birthDate, setBirthDate] = useState(profile.birthDate);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(profile.photoDataUrl);
  const [savedToast, setSavedToast] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const fileRef = useRef<HTMLInputElement>(null);

  const handlePhotoPick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError(null);
    if (file.size > 4 * 1024 * 1024) {
      setPhotoError(MESSAGES.errors.photoTooLarge);
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoDataUrl(reader.result);
        setSavedToast(false);
      } else {
        setPhotoError(MESSAGES.errors.photoReadFailed);
      }
    };
    reader.onerror = () => {
      setPhotoError(MESSAGES.errors.photoReadFailed);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    onSaveProfile({
      ...profile,
      firstName: firstName.trim() || profile.firstName,
      lastName: lastName.trim() || profile.lastName,
      birthDate: birthDate.trim() || profile.birthDate,
      photoDataUrl,
    });
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 2600);
  };

  const initial = (firstName.trim()[0] || 'S').toUpperCase();

  return (
    <div className="max-w-2xl mx-auto flex flex-col gap-6 animate-stage-enter">
      <WavePageHeader
        title="Profil"
        imageSrc={ASSETS.hdrProfil}
        rightSlot={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenNotifications}
              aria-label="Notifications"
              className="relative w-11 h-11 rounded-full bg-[#163538] text-[#FBF8F0] hover:bg-[#1F494D] flex items-center justify-center shrink-0 transition-colors"
            >
              <Bell className="w-5 h-5" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-5 h-5 rounded-full bg-accent text-white font-mono text-[11px] font-medium flex items-center justify-center px-1 tabular-nums">
                  {unreadNotificationsCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={onOpenReglages}
              aria-label="Réglages"
              className="w-11 h-11 rounded-full bg-[#163538] text-[#FBF8F0] hover:bg-[#1F494D] flex items-center justify-center shrink-0 transition-colors"
            >
              <Settings className="w-5 h-5" />
            </button>
          </div>
        }
      />

      {/* Avatar & Identité */}
      <section className="flex flex-col items-center text-center gap-2 -mt-2">
        {photoDataUrl ? (
          <img
            src={photoDataUrl}
            alt={`${firstName} ${lastName}`}
            className="w-20 h-20 rounded-full object-cover border-2 border-surface surface-elevated"
          />
        ) : (
          <div className="w-20 h-20 rounded-full bg-biofloc-soft text-ink border-2 border-surface flex items-center justify-center font-headline font-semibold text-3xl surface-elevated">
            {initial}
          </div>
        )}
        <h2 className="font-headline font-semibold text-2xl text-ink">
          {firstName} {lastName}
        </h2>
        <span className="text-xs font-medium text-biofloc">{profile.role}</span>

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          onChange={handlePhotoPick}
          className="hidden"
        />
        <div className="flex items-center gap-5 pt-1">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-ink hover:text-biofloc transition-colors min-h-[38px]"
          >
            <Camera className="w-4 h-4" aria-hidden="true" />
            <span>Photo</span>
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-ink hover:text-biofloc transition-colors min-h-[38px]"
          >
            <ImageIcon className="w-4 h-4" aria-hidden="true" />
            <span>Galerie</span>
          </button>
        </div>
        {photoError && (
          <p
            role="alert"
            className="max-w-sm flex items-start gap-1.5 text-xs font-medium text-danger leading-snug text-left pt-1"
          >
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{photoError}</span>
          </p>
        )}
      </section>

      {/* Formulaire informations */}
      <div className="galet-lg bg-surface surface-elevated p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="prof-prenom" className="text-sm font-medium text-ink">
            Prénom
          </label>
          <input
            id="prof-prenom"
            type="text"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            className="min-h-[48px] rounded-2xl border border-hairline-strong bg-canvas px-4 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-biofloc"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="prof-nom" className="text-sm font-medium text-ink">
            Nom
          </label>
          <input
            id="prof-nom"
            type="text"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            className="min-h-[48px] rounded-2xl border border-hairline-strong bg-canvas px-4 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-biofloc"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="prof-naissance" className="text-sm font-medium text-ink">
            Date de naissance
          </label>
          <input
            id="prof-naissance"
            type="text"
            value={birthDate}
            onChange={(e) => setBirthDate(e.target.value)}
            className="min-h-[48px] rounded-2xl border border-hairline-strong bg-canvas px-4 font-mono text-sm text-ink tabular-nums focus:outline-none focus:ring-2 focus:ring-biofloc"
          />
        </div>
      </div>

      <button
        type="button"
        onClick={handleSave}
        aria-live="polite"
        className="min-h-[48px] w-full rounded-full bg-accent hover:bg-accent-hover text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
      >
        {savedToast ? (
          <>
            <Check className="w-4 h-4" aria-hidden="true" />
            <span>{MESSAGES.success.profileSaved}</span>
          </>
        ) : (
          <span>Enregistrer</span>
        )}
      </button>
    </div>
  );
}
