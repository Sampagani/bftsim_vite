/**
 * Contrôles Astryx (Meta, licence MIT) aux couleurs Marée : listes de choix, curseurs,
 * interrupteurs, cases à cocher et dates. Ils gardent l'interface des champs du site.
 */
import { CheckboxInput, DateInput, Selector, Slider, Switch, Theme } from '@astryxdesign/react-native';
import { isValidElement, useState, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { aplatir, Input as ChampTexte, texteDe, useCible, useNomChamp, type EvenementChamp, type PropsChamp } from './balises';
import { useContexteStyle, useHeritage } from './contexte';
import { ChevronDown, ChevronUp } from './icones';
import { resoudre, versTexte } from './styles';
import { useMode } from './theme';
import { THEME_CURSEUR } from './themeAstryx';

export interface PropsOption { value: string; disabled?: boolean; children?: ReactNode }
/** Un choix d'une liste : lu par `Select`, jamais affiché seul. */
export function Option(_p: PropsOption) {
  return null;
}

interface PropsSelect {
  id?: string;
  className?: string;
  value: string;
  onChange: (e: EvenementChamp) => void;
  children: ReactNode;
  disabled?: boolean;
  'aria-label'?: string;
}

export function Select({ id, className, value, onChange, children, disabled, ...p }: PropsSelect) {
  const ctx = useContexteStyle();
  const h = useHeritage();
  const nom = useNomChamp(id, p['aria-label']);
  const r = resoudre(className, ctx);
  const options = aplatir(children)
    .filter((n) => isValidElement<PropsOption>(n))
    .map((n) => {
      const o = (n as { props: PropsOption }).props;
      return { value: String(o.value), label: texteDe(o.children), disabled: o.disabled };
    });
  const b = r.boite;
  return (
    <View
      style={{
        flexGrow: b.flexGrow, flexShrink: 1, minWidth: b.minWidth ?? 0, width: b.width,
        flexBasis: h.parent === 'rangee' ? b.flexBasis : undefined,
      }}
    >
      <Selector
        label={nom ?? 'Choisir'}
        isLabelHidden
        size={/rounded-full|text-xs/.test(className ?? '') ? 'md' : 'lg'}
        options={options}
        value={value}
        placeholder="Choisir"
        isDisabled={disabled}
        onChange={(v) => onChange({ target: { value: v, checked: false } })}
      />
    </View>
  );
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;

export function Input({ checked, ...p }: Omit<PropsChamp, 'type'> & { type?: PropsChamp['type'] | 'date' | 'range' | 'checkbox'; checked?: boolean }) {
  if (p.type === 'range') return <Curseur {...p} type={undefined} />;
  if (p.type === 'date') return <ChampDate {...p} type={undefined} />;
  if (p.type === 'checkbox') return <Case {...p} type={undefined} checked={Boolean(checked)} />;
  return <ChampTexte {...p} type={p.type} />;
}

function Curseur({ id, value, onChange, min = 0, max = 100, step = 1, disabled, ...p }: PropsChamp) {
  const nom = useNomChamp(id, p['aria-label']);
  const mode = useMode();
  return (
    <View style={{ alignSelf: 'stretch', minHeight: 44, marginVertical: -12, marginHorizontal: -10, justifyContent: 'center' }}>
      <Theme theme={THEME_CURSEUR} mode={mode === 'nuit' ? 'dark' : 'light'}>
      <Slider
        label={nom ?? 'Valeur'}
        isLabelHidden
        valueDisplay="none"
        value={Number(value ?? min)}
        min={Number(min)}
        max={Number(max)}
        step={Number(step)}
        isDisabled={disabled}
        backGesture="never"
        onChange={(v) => onChange?.({ target: { value: String(v), checked: false } })}
      />
      </Theme>
    </View>
  );
}

function ChampDate({ id, value, onChange, disabled, ...p }: PropsChamp) {
  const nom = useNomChamp(id, p['aria-label']);
  const v = String(value ?? '');
  return (
    <View style={{ flex: 1, minWidth: 0 }}>
      <DateInput
        label={nom ?? 'Date'}
        isLabelHidden
        size="lg"
        value={ISO.test(v) ? v : undefined}
        placeholder="jj/mm/aaaa"
        format="date"
        weekStartsOn={1}
        presentation="bottom-sheet"
        isDisabled={disabled}
        onChange={(date) => onChange?.({ target: { value: date ?? '', checked: false } })}
      />
    </View>
  );
}

function Case({ id, checked, onChange, disabled, ...p }: PropsChamp & { checked: boolean }) {
  const nom = useNomChamp(id, p['aria-label']);
  const changer = (valeur: boolean) => onChange?.({ target: { value: valeur ? 'on' : '', checked: valeur } });
  useCible(id, () => changer(!checked));
  return <CheckboxInput label={nom ?? 'Oui'} isLabelHidden value={checked} isDisabled={disabled} onChange={changer} />;
}

export function Interrupteur({ checked, label, onToggle, disabled }: { checked: boolean; label: string; onToggle: () => void; disabled?: boolean }) {
  // 48 × 28 comme sur le site (Astryx dessine 40 × 24), sans agrandir la ligne.
  return (
    <View style={{ width: 48, height: 28, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ transform: [{ scale: 7 / 6 }] }}>
        <Switch label={label} isLabelHidden value={checked} isDisabled={disabled} onChange={onToggle} />
      </View>
    </View>
  );
}

/** Partie repliable (élément `details` du site). */
export function Details({ resume, children, className }: { resume: string; children: ReactNode; className?: string }) {
  const h = useHeritage();
  const [ouvert, setOuvert] = useState(false);
  const r = resoudre(className, useContexteStyle());
  return (
    <View style={r.boite}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: ouvert }}
        onPress={() => setOuvert((o) => !o)}
        hitSlop={12}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
      >
        <Text style={[versTexte({ ...h.texte, famille: 'titre', taille: 18, ratio: 1.5556 }), { flex: 1 }]}>{resume}</Text>
        {ouvert ? <ChevronUp className="w-5 h-5 text-ink-soft" /> : <ChevronDown className="w-5 h-5 text-ink-soft" />}
      </Pressable>
      {ouvert && children}
    </View>
  );
}
