import { Button, Div, H2, Img, Label, P, Section, Span } from '../../ui/balises';
import { Input } from '../../ui/controles';
import { useState } from 'react';
import { choisirPhoto } from '../../photo';
import { AlertTriangle, Bell, Camera, Check, Image as ImageIcon, Settings } from '../../ui/icones';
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

  const handlePhoto = async (source: 'appareil' | 'galerie') => {
    setPhotoError(null);
    const photo = await choisirPhoto(source);
    if (photo.etat === 'annule') return;
    if (photo.etat === 'refus') setPhotoError(MESSAGES.errors.photoPermission);
    else if (photo.etat === 'echec') setPhotoError(MESSAGES.errors.photoReadFailed);
    else if (photo.octets > 1024 * 1024) setPhotoError(MESSAGES.errors.photoTooLarge);
    else {
      setPhotoDataUrl(photo.dataUrl);
      setSavedToast(false);
    }
  };

  const handleSave = () => {
    onSaveProfile({
      ...profile,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      birthDate: birthDate.trim(),
      photoDataUrl,
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2600);
  };

  const initial = (firstName.trim()[0] || '?').toUpperCase();

  return (
    <Div className="max-w-2xl mx-auto flex flex-col gap-6 animate-stage-enter">
      <WavePageHeader
        title="Profil"
        imageSrc={ASSETS.hdrProfil}
        rightSlot={
          <Div className="flex items-center gap-2">
            <Button
              type="button"
              onClick={onOpenNotifications}
              aria-label="Notifications"
              className="relative w-11 h-11 rounded-full bg-[#163538] text-[#FBF8F0] hover:bg-[#1F494D] flex items-center justify-center shrink-0 transition-colors"
            >
              <Bell className="w-5 h-5" />
              {unreadNotificationsCount > 0 && (
                <Span className="absolute -top-1 -right-1 min-w-5 h-5 rounded-full bg-accent text-white font-mono text-[12px] font-medium flex items-center justify-center px-1 tabular-nums">
                  {unreadNotificationsCount}
                </Span>
              )}
            </Button>
            <Button
              type="button"
              onClick={onOpenReglages}
              aria-label="Réglages"
              className="w-11 h-11 rounded-full bg-[#163538] text-[#FBF8F0] hover:bg-[#1F494D] flex items-center justify-center shrink-0 transition-colors"
            >
              <Settings className="w-5 h-5" />
            </Button>
          </Div>
        }
      />

      {/* Avatar & Identité */}
      <Section className="flex flex-col items-center text-center gap-2 -mt-2">
        {photoDataUrl ? (
          <Img
            src={photoDataUrl}
            alt={`${firstName} ${lastName}`}
            className="w-20 h-20 rounded-full object-cover border-2 border-surface surface-elevated"
          />
        ) : (
          <Div className="w-20 h-20 rounded-full bg-biofloc-soft text-ink border-2 border-surface flex items-center justify-center font-headline font-semibold text-3xl surface-elevated">
            {initial}
          </Div>
        )}
        <H2 className="font-headline font-semibold text-2xl text-ink">
          {`${firstName} ${lastName}`.trim() || 'Votre nom'}
        </H2>
        <Span className="text-xs font-medium text-biofloc">{profile.role}</Span>

        <Div className="flex items-center gap-5 pt-1">
          <Button
            type="button"
            onClick={() => void handlePhoto('appareil')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-ink hover:text-biofloc transition-colors min-h-[44px]"
          >
            <Camera className="w-4 h-4" aria-hidden="true" />
            <Span>Photo</Span>
          </Button>
          <Button
            type="button"
            onClick={() => void handlePhoto('galerie')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-ink hover:text-biofloc transition-colors min-h-[44px]"
          >
            <ImageIcon className="w-4 h-4" aria-hidden="true" />
            <Span>Galerie</Span>
          </Button>
        </Div>
        {photoError && (
          <P
            role="alert"
            className="max-w-sm flex items-start gap-1.5 text-xs font-medium text-danger leading-snug text-left pt-1"
          >
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
            <Span>{photoError}</Span>
          </P>
        )}
      </Section>

      {/* Formulaire informations */}
      <Div className="galet-lg bg-surface surface-elevated p-5 sm:p-6 flex flex-col gap-4">
        <Div className="flex flex-col gap-1.5">
          <Label htmlFor="prof-prenom" className="text-sm font-medium text-ink">
            Prénom
          </Label>
          <Input
            id="prof-prenom"
            type="text"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            className="min-h-[48px] rounded-2xl border border-hairline-strong bg-canvas px-4 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-biofloc"
          />
        </Div>

        <Div className="flex flex-col gap-1.5">
          <Label htmlFor="prof-nom" className="text-sm font-medium text-ink">
            Nom
          </Label>
          <Input
            id="prof-nom"
            type="text"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            className="min-h-[48px] rounded-2xl border border-hairline-strong bg-canvas px-4 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-biofloc"
          />
        </Div>

        <Div className="flex flex-col gap-1.5">
          <Label htmlFor="prof-naissance" className="text-sm font-medium text-ink">
            Date de naissance
          </Label>
          <Input
            id="prof-naissance"
            type="text"
            value={birthDate}
            onChange={(e) => setBirthDate(e.target.value)}
            className="min-h-[48px] rounded-2xl border border-hairline-strong bg-canvas px-4 font-mono text-sm text-ink tabular-nums focus:outline-none focus:ring-2 focus:ring-biofloc"
          />
        </Div>
      </Div>

      <Button
        type="button"
        onClick={handleSave}
        aria-live="polite"
        className="min-h-[48px] w-full rounded-full bg-accent hover:bg-accent-hover text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
      >
        {savedToast ? (
          <>
            <Check className="w-4 h-4" aria-hidden="true" />
            <Span>{MESSAGES.success.profileSaved}</Span>
          </>
        ) : (
          <Span>Enregistrer</Span>
        )}
      </Button>
    </Div>
  );
}
