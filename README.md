# BFTSim : application de terrain (Vite + React)

Application web de suivi des bassins biofloc. Elle lit et écrit sur le serveur BFTSim (dépôt
`bftsim3`) et fonctionne aussi sans réseau : les saisies attendent alors dans le téléphone.

## Lancer sur Windows (PowerShell)

1. Dans le dossier de `bftsim3`, autoriser cette application puis lancer le serveur :

   ```powershell
   $env:BFTSIM_CORS = "http://localhost:3000"
   .\.venv\Scripts\python -m bftsim3.lancer
   ```

2. Dans ce dossier, dans une deuxième fenêtre :

   ```powershell
   npm install
   npm run dev
   ```

3. Ouvrir http://localhost:3000 et se connecter avec le code de la ferme.

## Vérifier

- `npm run lint` : contrôle des types
- `npm run build` : version à publier, dans `dist/`

## Écrans pas encore reliés au serveur

`ResultsView`, `ScenariosView`, `CompareView`, `JournalView` (dossier `dashboard`) et
`Research*View` affichent des calculs ou des données d'exemple. Ils ne sont plus dans le menu. Ne pas
les remettre tant qu'ils ne lisent pas le serveur.
