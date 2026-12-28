# BFTSim : app mobile (Expo)

Même application que le site Vite de ce dépôt : mêmes écrans, mêmes textes, mêmes couleurs
« Marée », même serveur (`bftsim3`). Une saisie faite sans réseau attend dans le téléphone et
part au retour du réseau.

## Lancer sur Windows (PowerShell)

1. Installer Node.js 22 ou plus récent sur le PC, et **Expo Go** sur le téléphone.
2. Dans le dossier de `bftsim3`, lancer le serveur :

   ```powershell
   .\.venv\Scripts\python -m bftsim3.lancer
   ```

3. Dans ce dossier (`app_mobile_expo`), dans une deuxième fenêtre :

   ```powershell
   npm install
   npm start
   ```

4. Scanner le QR code avec le téléphone. Le téléphone et le PC doivent être sur le même Wi-Fi.
5. Dans l'app, donner l'adresse du PC et le code de la ferme. L'adresse du PC est la ligne
   « Adresse IPv4 » de la commande `ipconfig` : par exemple `http://192.168.1.20:8000`.
   Ne pas mettre `localhost` : sur le téléphone, ce mot désigne le téléphone.

Si l'app dit que le serveur est injoignable, autoriser Python dans le pare-feu Windows pour les
réseaux privés.

## Vérifier

- `npm run verifier` : contrôle des types et tests
- `npm run web` : aperçu dans le navigateur. Le serveur doit alors être lancé avec
  `$env:BFTSIM_CORS = "http://localhost:8081"`. Dans un navigateur, un interrupteur peut revenir
  en arrière au clic ; ce défaut vient de l'aperçu, le test du contrôle natif passe.

## Comment c'est fait

- `src/ecrans`, `src/data`, `src/services` : repris du site. Quand le site change, reporter le
  changement ici.
- `src/ui/balises.tsx` et `src/ui/styles.ts` : `Div`, `Span`, `Button`… lisent les mêmes classes
  Tailwind que le site. Une classe inconnue fait échouer `src/tests/styles.test.ts`.
- `src/ui/controles.tsx` : listes, dates, curseurs, interrupteurs et cases d'Astryx.
- `src/stockage.ts` : mémoire du téléphone. Le code d'accès est dans le coffre sécurisé.

Astryx pour React Native n'existe qu'en version d'essai (« canary ») : sa version est fixée dans
`package.json`, ne pas la changer sans revérifier. Il est utilisé sans sa partie native, pour que
l'app marche dans Expo Go.

## Crédits

- [Astryx](https://github.com/meta/astryx), Meta, licence MIT : contrôles de formulaire.
- [unslop](https://github.com/heydamir/unslop), Damir Sokolovsky (@heydamir), licence CC BY 4.0 :
  liste de défauts de design à éviter.
- [Expo skills](https://github.com/expo/skills), Expo, licence MIT : règles pour une app native.
- [Lucide](https://lucide.dev), licence ISC : icônes.
