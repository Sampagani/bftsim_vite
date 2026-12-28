import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@jest/globals';
import { resoudre, versTexte, type Contexte } from '../ui/styles';

function fichiers(dossier: string): string[] {
  return readdirSync(dossier, { withFileTypes: true }).flatMap((f) =>
    f.isDirectory() ? fichiers(join(dossier, f.name)) : f.name.endsWith('.tsx') ? [join(dossier, f.name)] : []
  );
}

/** Classes écrites dans les écrans : textes entre guillemets, apostrophes ou accents graves d'un `className`. */
function classesDe(source: string): string[] {
  const listes: string[] = [];
  for (const m of source.matchAll(/className="([^"]*)"/g)) listes.push(m[1]);
  for (const m of source.matchAll(/className=\{`([\s\S]*?)`\}/g)) {
    listes.push(m[1].replace(/\$\{[\s\S]*?\}/g, ' ').replace(/[`}]/g, ' '));
    // Les textes comparés (`=== 'mesure'`) ne sont pas des classes.
    for (const morceau of m[1].matchAll(/([!=]==\s*)?'([^']*)'/g)) if (!morceau[1]) listes.push(morceau[2]);
  }
  return listes;
}

const modes = ['clair', 'nuit', 'soleil'] as const;
const largeurs = [320, 390, 800, 1280];

test('toutes les classes des écrans sont traduites', () => {
  const avertir = console.warn;
  console.warn = () => {};
  const inconnues = new Set<string>();
  let total = 0;
  for (const f of [...fichiers(join(__dirname, '../ecrans')), join(__dirname, '../App.tsx')]) {
    for (const liste of classesDe(readFileSync(f, 'utf8'))) {
      total += 1;
      for (const mode of modes) for (const largeur of largeurs) {
        resoudre(liste, { mode, largeur, hauteur: 844 }).inconnues.forEach((c) => inconnues.add(c));
      }
    }
  }
  console.warn = avertir;
  expect(total).toBeGreaterThan(500);
  expect([...inconnues]).toEqual([]);
});

const tel: Contexte = { mode: 'clair', largeur: 390, hauteur: 844 };
const pc: Contexte = { mode: 'clair', largeur: 1280, hauteur: 900 };

test('hidden lg:flex flex-col : caché au téléphone, colonne sur grand écran', () => {
  expect(resoudre('hidden lg:flex flex-col', tel).affichage).toBe('cache');
  expect(resoudre('hidden lg:flex flex-col', pc).affichage).toBe('colonne');
});

test('leading l’emporte sur l’interligne de text-*', () => {
  const t = resoudre('leading-relaxed text-base', tel).texte;
  expect(versTexte(t).lineHeight).toBe(26);
});

test('les couleurs suivent le mode', () => {
  const nuit = resoudre('bg-surface', { ...tel, mode: 'nuit' }).boite.backgroundColor;
  expect(nuit).not.toBe(resoudre('bg-surface', tel).boite.backgroundColor);
});
