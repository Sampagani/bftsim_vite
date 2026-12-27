# Prompt : rectifier l'application éleveur BFTSim (front Vite)

Tu es développeur front. Tu reprends une application Vite (JS ou TS) **déjà en partie écrite par un autre outil**. Le serveur existe, il fonctionne et **il ne change pas**. Ta mission : faire parler l'application correctement avec lui.

Ce document décrit ce que l'application fait, ce qu'elle envoie et ce qu'elle reçoit. Les exemples JSON viennent du vrai serveur. Si `openapi.json` est fourni avec ce prompt, il sert de schéma complet.

## 0. Règles à respecter

1. **N'invente aucun champ, aucune route, aucune valeur.** S'il manque quelque chose, arrête-toi et demande.
2. **Ne réécris pas l'application.** Garde les écrans, le style et les composants qui marchent. Corrige la couche API, les types, la file hors ligne et les formulaires.
3. **Commence par un audit** (section 9) et montre-le avant de modifier.
4. **Aucune donnée fictive** à l'écran. Sans donnée : « Pas encore de donnée ».
5. Textes **en français seulement**, simples, lisibles sur téléphone. Pas de système de traduction.
6. Un seul endroit appelle `fetch` : le module API. Les écrans n'appellent jamais `fetch`.
7. Ne modifie pas le serveur Python et n'en crée pas un autre (ni Supabase, ni Firebase, ni mock en production).
8. N'écris jamais le code d'accès dans la console, une URL ou un message d'erreur.

## 1. À quoi sert l'application

Un éleveur de tilapia en biofloc l'utilise au bord du bassin, sur son téléphone, souvent **sans réseau**. Il peut :

1. se connecter avec l'adresse du serveur et le code de sa ferme ;
2. voir ses bassins et en créer un ;
3. voir la journée d'un bassin : aliment à donner, tâches, mesures à faire, alertes ;
4. saisir les mesures (température, oxygène, pH…) ;
5. cocher les tâches ;
6. faire le bilan du soir (morts, observations) ;
7. lire les messages du conseiller et y répondre ;
8. voir les courbes : prévu par le plan contre mesuré ;
9. voir l'historique de ses saisies et ce qui attend d'être envoyé.

**L'application ne calcule rien** en biologie. Le serveur fait la simulation (« le plan ») et décide des consignes, des tâches et des alertes. L'application affiche et saisit.

## 2. Vocabulaire

| Mot | Sens |
|---|---|
| `bassin` | Identifiant **texte** donné par le serveur, ex. `"F1-BASSIN-1"`. Ne jamais le fabriquer. |
| `nom` | Nom affiché, ex. `"Bassin 1"`. |
| `fiche` | Les réglages du bassin donnés à sa création. |
| `mise_en_eau` | Date du jour 0, `AAAA-MM-JJ`. |
| `jour` / `j` | Jour du cycle, entier : 0 = `mise_en_eau`. **Ce n'est pas une date.** |
| `plan` | Prévision calculée par le serveur après la création. Statut `calcul`, `pret` ou `echec`. |
| `consignes` | Quantités à donner un jour (aliment, carbone…). |
| `prelevements` | Mesures et quantités à noter un jour. |
| `saisi` / `prevu` | Valeurs réelles / valeurs du plan. |

## 3. Connexion et réglages

- `VITE_API_URL` : adresse par défaut du serveur, optionnelle (ex. `http://localhost:8000`). Vide = même origine.
- Enlever le `/` final de l'adresse saisie.
- `localStorage["bftsim_api_config_v1"]` : `{ baseUrl, accessCode, farmId, farmName, userName, lastSyncedAt }`. `farmId`, `farmName`, `userName` viennent de `ferme_id`, `ferme`, `nom` de `GET /api/moi`.
- `localStorage["bftsim_sync_queue_v1"]` : file hors ligne (section 6).
- En-têtes : `Authorization: Bearer <accessCode>` partout, sauf `/api/sante` et `/api/aujourdhui` qui n'en demandent pas. `Content-Type: application/json` sur POST et PUT. **Aucun autre en-tête personnalisé** : CORS le bloquerait.

Séquence de connexion :

1. `GET /api/sante` → `{"etat":"ok","api":1,"app_min":1}`. Si `app_min > 1`, afficher « Mettez l'application à jour ».
2. `GET /api/moi` → `{"ferme":"Ferme Essai","ferme_id":1,"nom":"Ali"}`. `nom` peut être `null`.
3. Réponse 401 → « Code refusé ». Pas de réponse → « Serveur injoignable ». Ne pas confondre les deux.

À la déconnexion ou au changement de ferme, prévenir si la file n'est pas vide : ses saisies ne doivent jamais partir vers une autre ferme.

## 4. Les échanges, écran par écran

### 4.1 Liste des bassins : `GET /api/bassins`

`?archives=true` renvoie **tous** les bassins, actifs et archivés. Sans ce paramètre : les actifs seulement.

Reçu : un tableau de `ResumeBassin`.

```json
[{
  "bassin": "F1-BASSIN-1",
  "nom": "Bassin 1",
  "fiche": {
    "nom": "Bassin 1", "mise_en_eau": "2026-12-13", "duree_j": 30,
    "n_poissons": 2000, "volume_m3": 50.0, "monnaie": "DZD", "profondeur_m": 1.2,
    "poids_initial_g": 60.0, "temperature_c": 28.0, "ration_pct": 82.0,
    "prix_aliment": 190.0, "carbone": "molasses", "ratio_cn": 16.14,
    "probiotique_j": "7", "mes_cible": 550.0, "o2_cible": 5.0, "kla": 6.0,
    "prix_poisson": 2.8, "prix_kwh": 0.1, "prix_eau": 0.3, "prix_alevin": 0.0,
    "prix_carbone": 0.45, "prix_bicarbonate": 0.8, "prix_sel": 0.2,
    "charges_fixes": 0.0, "echange_eau": false, "curage": true
  },
  "monnaie": "DZD",
  "jour": 14,
  "archive_le": null,
  "plan": {"id": 1, "statut": "pret", "version": 1, "message": "", "progression": null, "fiche_calage": null}
}]
```

- `jour` est calculé par le serveur ; il est négatif si la mise en eau est dans le futur.
- `plan` peut être `null`. `fiche` peut contenir d'autres clés (ex. `aliments`) : les ignorer sans planter.
- `monnaie` vaut `"DZD"`, `"TND"`, `"EUR"`, `"USD"` ou `""`. **Ne jamais convertir un prix.**

### 4.2 Créer un bassin : `GET /api/fiche`, puis `POST /api/bassins`

`GET /api/fiche` décrit **tout le formulaire** : 27 champs avec libellé, unité, bornes, valeur par défaut et choix. **Construis le formulaire à partir de cette réponse**, pas d'une liste écrite dans le code.

```json
{"cle": "n_poissons", "libelle": "Nombre de poissons mis en charge", "groupe": "Poissons", "type": "entier", "unite": "poissons", "aide": "", "defaut": 5600, "mini": 100, "maxi": 20000, "pas": 1, "choix": []}
```

- `type` : `nombre`, `entier`, `booleen`, `choix`, `date` ou `texte`. `choix` est une liste de paires `[valeur, libellé]`.
- Regrouper par `groupe`. Montrer d'abord `nom`, `mise_en_eau`, `duree_j`, `volume_m3`, `n_poissons`, `poids_initial_g`, `prix_aliment`, `monnaie` ; le reste dans « Réglages avancés », déjà rempli par `defaut`.

Envoyé : un objet plat, avec ces clés exactes.

```json
{"nom": "Bassin 1", "mise_en_eau": "2026-12-13", "duree_j": 30, "volume_m3": 50, "n_poissons": 2000, "poids_initial_g": 60, "prix_aliment": 190, "monnaie": "DZD"}
```

Bornes : `duree_j` 30 à 365 ; `n_poissons` 100 à 20000 ; `volume_m3` 1 à 2000 ; `poids_initial_g` 1 à 200 ; `nom` 60 caractères au plus et unique dans la ferme.

> **PIÈGE LE PLUS GRAVE.** Le serveur **ignore sans erreur** une clé inconnue et met la valeur par défaut. Envoyer `effectif: 2000` crée un bassin de **5600** poissons, avec un code 201. Après chaque création, **compare la `fiche` reçue avec ce qui a été saisi** et affiche une erreur en cas de différence.

| Ancien nom, faux | Bon nom |
|---|---|
| `effectif`, `fishCount` | `n_poissons` |
| `duree_jours` | `duree_j` |
| `volumeM3` | `volume_m3` |
| (absent) | `mise_en_eau` |
| `systeme`, `espece`, `poids_cible_g`, `proteine_pct`, `aeration_kw`, `notes` | **N'existent pas sur le serveur : à retirer** |

Reçu : 201 et un `ResumeBassin`, avec `plan.statut = "calcul"`. La création demande du réseau : hors ligne, garder un brouillon et le dire.

### 4.3 Suivre le calcul du plan : `GET /api/bassins/{bassin}`

Tant que `plan.statut` vaut `"calcul"`, relire toutes les 5 secondes et montrer `progression`. Arrêter la relecture en quittant l'écran.

- `"pret"` : afficher la journée.
- `"echec"` : afficher `plan.message` et un bouton « Relancer » → `POST /api/bassins/{bassin}/plan` sans corps (202). Réponse 409 si un plan existe déjà et n'est pas en échec.

Si le statut reste « calcul » sans avancer, le programme de calcul du serveur est peut-être arrêté : le dire, ne pas inventer de plan.

### 4.4 Journée : `GET /api/bassins/{bassin}/aujourdhui`

Même réponse avec `GET /api/bassins/{bassin}/jour/{j}` pour un autre jour. `GET /api/journee` donne tous les bassins à la fois : `{date, bassins: [{bassin, nom, journee}]}`.

Exemple (listes raccourcies) :

```json
{
  "j": 14, "date": "2026-12-27", "duree_d": 30, "hors_cycle": false,
  "plan": {"id": 1, "statut": "pret", "message": "", "version": 1},
  "consignes": {"j": 14, "aliment_kg": 4.54, "repas": 3, "aliment_par_repas_kg": 1.51, "heures_repas": ["08:00", "12:30", "17:00"]},
  "taches": [
    {"id": "mesures-matin", "moment": "matin", "heure": null, "type": "mesures", "titre": "Mesures du matin", "quantite": null, "unite": "", "pourquoi": "Protocole de suivi…", "cles": ["temp", "o2", "ph"]},
    {"id": "repas-08:00", "moment": "matin", "heure": "08:00", "type": "repas", "titre": "Repas de 08:00", "quantite": 1.51, "unite": "kg", "pourquoi": "Ration du plan…", "cles": []}
  ],
  "prelevements": [
    {"cle": "o2", "libelle": "Oxygène dissous", "unite": "mg/L", "quand": "le matin, avant le premier repas (valeur la plus basse)", "si_fait": false, "rappel": false, "aide": "", "mini": 0.0, "maxi": 25.0, "pas": 0.1}
  ],
  "o2_horaire": [7.35, 7.39, 7.43],
  "prevu": {"poids_moyen": 93.725, "biomasse": 186.811, "o2": 6.638, "ph": 7.313},
  "saisi": {"temp": 28.4, "o2": 2.6, "ph": 7.4},
  "alertes": ["Oxygène dissous 2.6 mg/L < 3 : hypoxie (seuil du pilote)"],
  "actions_alerte": ["Oxygène bas : renforcez l'aération tout de suite et réduisez ou sautez le prochain repas, quoi que dise le plan."],
  "rappels": ["Rappel : donnez le probiotique aujourd'hui…"],
  "messages": []
}
```

- Pendant le calcul du plan : `consignes` est `null`, `prevu` est `{}`, `o2_horaire` est `[]`. Les mesures et une partie des tâches sont déjà là : l'écran doit marcher.
- Hors du cycle (`hors_cycle: true`) : `taches` et `prelevements` sont vides.
- `consignes` peut contenir en plus : `carbone_kg`, `carbone_source`, `purge_m3`, `echange_m3`, `curage_boues_kg`, `sel_kg`, `phosphore_g`. Clé absente = rien à faire.
- `alertes` et `actions_alerte` : les afficher **en haut**, tels quels.
- `messages` ne contient ici que les messages encore ouverts.
- Le serveur **ne renvoie pas** l'état des tâches ici. Pour savoir ce qui est coché : `GET /api/bassins/{bassin}/journal?type=tache&jour={j}`, prendre pour chaque `corps.tache` la **première** entrée de la liste (la plus récente), puis appliquer la file locale par-dessus.

### 4.5 Mesures

`GET /api/mesures` donne les 26 grandeurs possibles : `cle, libelle, unite, mini, maxi, pas, groupe, aide` et parfois `seuil`. L'écran du jour montre celles de `prelevements` ; `si_fait: true` = facultatif, seulement si l'action a été faite.

Clés : `temp`, `o2`, `ph`, `tan`, `no2`, `no3`, `alk`, `po4`, `salinite`, `co2`, `tss`, `imhoff`, `poids_moyen`, `n_peses`, `morts`, `recolte_nombre`, `recolte_kg`, `aliment`, `carbone`, `bicarbonate`, `purge_m3`, `echange_m3`, `sel_kg`, `phosphore_g`, `curage_m3`, `probiotique_g`.

- C'est `temp`, **pas `temp_c`**.
- Accepter la virgule à la saisie (« 28,4 ») et envoyer un nombre : `28.4`.
- Vérifier `mini` et `maxi` avant d'enregistrer.
- Envoyer seulement les champs remplis. Un champ vide n'est pas un zéro.
- Une nouvelle valeur remplace l'ancienne pour le même bassin, le même jour et la même clé. Envoyer `null` **n'efface rien**.

`GET /api/reperes` donne les seuils d'alerte : `{"o2": {"libelle", "unite", "bas": 3.0, "haut": null, "texte", "source"}, …}`. Clés : `o2, no2, tss, imhoff, alk, po4, co2, nh3_libre, ph`. Colorer un champ si la valeur est sous `bas` ou au-dessus de `haut`. **Aucun seuil écrit dans le code.**

### 4.6 Messages : `GET /api/bassins/{bassin}/messages`

```json
[{"id": 1, "bassin": "F1-BASSIN-1", "auteur": "conseiller", "texte": "Pesez 30 poissons demain.", "cree_le": "2026-12-27T11:37:08+00:00", "statut": "envoye", "lu_le": null, "fait_le": null, "reponse": "", "repondu_le": null, "reponse_vue": 1}]
```

L'éleveur marque « lu » ou « fait » et peut **répondre à un message existant**. Il ne peut pas en créer un : retirer tout bouton « Nouveau message ».

### 4.7 Courbes : `GET /api/bassins/{bassin}/comparaison`

```json
{
  "plan": {"id": 1, "statut": "pret"},
  "prevu": {"j": [0, 1], "poids_moyen": [60.0, 62.1], "o2": [6.0, 6.4]},
  "unites": {"poids_moyen": ["Poids moyen", "g"], "o2": ["Oxygène dissous", "mg/L"]},
  "resume": {"aliment_total_kg": 135.4, "biomasse_finale_kg": 269.676, "fcr": 0.905, "poids_final_g": 135.745, "survie_pct": 99.332, "marge": -25913.0, "libelle_marge": "Marge sur coûts variables", "monnaie": "DZD"},
  "reel": {"o2": [[14, 2.6]], "ph": [[14, 7.4]]}
}
```

- `prevu.X[i]` est la valeur du jour `prevu.j[i]`. `reel.X` est une liste de `[jour, valeur]`.
- `prevu` et `resume` sont `null` tant que le plan n'est pas prêt. Une clé absente de `reel` = aucune mesure.
- Prévu = ligne ; mesuré = points. Écrire « prévision du modèle, non garantie ».

### 4.8 Historique : `GET /api/bassins/{bassin}/journal?type=mesure&jour=14`

`type` (`mesure`, `tache`, `bilan`, `message`) et `jour` sont facultatifs. Au plus 500 entrées, **les plus récentes d'abord**.

```json
[{"uuid": "11111111-0000-4000-8000-000000000001", "type": "mesure", "bassin": "F1-BASSIN-1", "jour": 14, "corps": {"valeurs": {"temp": 28.4, "o2": 2.6}, "remarque": "RAS"}, "par": "ferme1:Ali", "recu_le": "2026-12-27T11:37:08+00:00"}]
```

### 4.9 Archiver : `DELETE /api/bassins/{bassin}`

Demander une confirmation. Le bassin est archivé, pas effacé. Reçu : `ResumeBassin` avec `archive_le` rempli.

## 5. Envoyer les saisies : `POST /api/journal`

**Toutes les saisies passent par ici.** Envoyé :

```json
{"entrees": [
  {"uuid": "11111111-0000-4000-8000-000000000001", "type": "mesure", "bassin": "F1-BASSIN-1", "jour": 14,
   "corps": {"valeurs": {"temp": 28.4, "o2": 5.2, "ph": 7.4, "tan": 0.5, "no2": 0.2, "imhoff": 20}, "remarque": "RAS"}},
  {"uuid": "11111111-0000-4000-8000-000000000002", "type": "tache", "bassin": "F1-BASSIN-1", "jour": 14,
   "corps": {"tache": "repas-08:00", "etat": "fait"}},
  {"uuid": "11111111-0000-4000-8000-000000000003", "type": "bilan", "bassin": "F1-BASSIN-1", "jour": 14,
   "corps": {"morts": 3, "observations": "Comportement : calme. Eau : brune."}},
  {"uuid": "11111111-0000-4000-8000-000000000004", "type": "message", "bassin": "F1-BASSIN-1", "jour": 14,
   "corps": {"message": 1, "statut": "fait", "reponse": "Pesée faite."}}
]}
```

| Type | `corps` exact | Règles |
|---|---|---|
| `mesure` | `{valeurs: {cle: nombre}, remarque?}` | `valeurs` est un **objet imbriqué** obligatoire. |
| `tache` | `{tache, etat}` | `tache` = le champ `id` d'une tâche reçue. `etat` : `fait`, `defait` (décochée), `plus_tard`, `annule`. |
| `bilan` | `{morts?, observations?}` | Au moins un des deux. `observations` est un **texte** (1000 caractères au plus). |
| `message` | `{message, statut, reponse?}` | `message` = `id` numérique reçu. `statut` : `lu` ou `fait`. |

`jour` est un **entier obligatoire** pour `mesure`, `tache` et `bilan`. Ni un jour futur, ni plus de 30 jours après la fin du cycle.

| Ancien format, faux | Bon format |
|---|---|
| `corps: {temp_c: 28, ph: 7.4}` | `corps: {valeurs: {temp: 28, ph: 7.4}}` |
| `corps: {tache_id, titre, periode, heure, fait: true}` | `corps: {tache: tache_id, etat: "fait"}` |
| `fait: false` | `etat: "defait"` |
| `corps: {morts, comportements, couleur_eau, horodatage}` | `corps: {morts, observations: "Comportement : … Eau : …"}` |
| `corps: {texte: "…"}` pour un message | `corps: {message: id, statut: "fait", reponse: "…"}` |

Reçu, **toujours 200, même si tout est refusé** :

```json
{"acceptees": ["11111111-0000-4000-8000-000000000001"], "doublons": 0,
 "refusees": [{"uuid": "11111111-0000-4000-8000-000000000002", "motif": "pH = 74  : hors de la plage possible [3 ; 11] (faute de frappe ou d'unité ?)"}]}
```

- `acceptees` contient aussi les doublons : renvoyer deux fois le même `uuid` est sans danger.
- `doublons` est un **nombre**, pas une liste.
- Une clé inconnue dans `corps`, comme `couleur_eau`, est gardée dans l'historique mais **n'arrive pas au tableau de bord** du conseiller. D'où le texte dans `observations`.

## 6. File hors ligne

Entrée gardée dans `bftsim_sync_queue_v1` :

```ts
{ uuid, type, bassin, jour, corps, createdAt, refus?: string }
```

1. **Toute saisie est d'abord écrite dans la file, puis envoyée.** Jamais l'inverse.
2. `uuid` : `crypto.randomUUID()`, créé **une seule fois** à la saisie et gardé à chaque nouvel essai. Attention : cette fonction manque sur une page `http://` autre que `localhost` ; prévoir un repli avec `crypto.getRandomValues`.
3. `jour` : fixé **à la saisie**, pas à l'envoi. Pour aujourd'hui : nombre de jours entre `fiche.mise_en_eau` et la date locale. Comparer des dates sans heure, pour éviter un décalage d'un jour.
4. Envoi dans l'ordre, par lots de 50 au plus (le serveur en accepte 200). Un seul envoi à la fois.
5. Quand envoyer : après une saisie, au retour du réseau (`online`), à l'ouverture, avec le bouton « Envoyer maintenant », et chaque minute s'il reste des entrées.
6. Après une réponse 200 : retirer **seulement** les `uuid` de `acceptees`. Pour ceux de `refusees`, garder l'entrée, écrire `refus = motif` et ne plus la renvoyer seule.
7. L'éleveur voit les refus et peut « Corriger » (nouvelle entrée avec un nouvel `uuid`, l'ancienne est retirée) ou « Abandonner » (avec confirmation).
8. Bandeau visible : « Hors ligne : 3 saisies attendent le réseau », ou « 1 saisie refusée ».
9. Après un envoi réussi, relire la journée et mettre à jour `lastSyncedAt`.
10. Garder la dernière journée et la liste des bassins pour les montrer hors ligne, avec « Données du … ».

**Anciennes entrées déjà dans la file** : les convertir une fois avec le tableau de la section 5, sans changer leur `uuid`. Si `jour` manque, le calculer avec `createdAt` et `mise_en_eau`. Un ancien `message` sans identifiant ne peut pas être envoyé : le montrer à l'éleveur, ne pas l'effacer en silence.

## 7. Erreurs

Le corps d'une erreur est `{"detail": …}`. **`detail` est soit un texte, soit une liste** `[{type, loc, msg}]` (erreur de structure). Traiter les deux : ne jamais afficher « [object Object] ».

| Cas | Sens | Que faire |
|---|---|---|
| Pas de réponse | Réseau, serveur arrêté ou CORS | Garder la file, réessayer. Ne pas déconnecter. |
| 401 | Code inconnu ou désactivé | Demander le code. **Ne pas vider la file.** |
| 403 | Accès non permis | Afficher `detail`. |
| 404 | Bassin inconnu dans cette ferme | « Bassin introuvable », relire la liste. |
| 409 | Le plan existe déjà | Afficher `detail`. |
| 422 | Donnée invalide | Afficher `detail` près du formulaire. Ne pas réessayer seul. |
| 429 | Plus de 240 demandes par minute | Attendre `Retry-After` secondes si l'en-tête est lisible, sinon 60. |
| 5xx | Panne du serveur | Garder la file, réessayer plus tard. |

Délai maximum : 15 secondes par requête, avec `AbortController`.

## 8. Types à utiliser

```ts
export type StatutPlan = 'calcul' | 'pret' | 'echec';
export type TypeEntree = 'mesure' | 'tache' | 'bilan' | 'message';
export type EtatTache = 'fait' | 'defait' | 'plus_tard' | 'annule';

export interface Sante { etat: string; api: number; app_min: number }
export interface Moi { ferme: string; ferme_id: number; nom?: string | null }

export interface ChampFiche {
  cle: string; libelle: string; groupe: string;
  type: 'nombre' | 'entier' | 'booleen' | 'choix' | 'date' | 'texte';
  unite: string; aide: string; defaut?: string | number | boolean | null;
  mini?: number | null; maxi?: number | null; pas?: number | null;
  choix: string[][]; // paires [valeur, libellé]
}

export interface Fiche {
  nom: string; mise_en_eau: string; duree_j: number;
  n_poissons?: number | null; volume_m3?: number | null; monnaie?: string | null;
  [cle: string]: unknown;
}

export interface ResumeBassin {
  bassin: string; nom: string; fiche: Fiche; monnaie: string; jour: number;
  archive_le?: string | null;
  plan?: {
    id: number; statut: string; version?: number | null; message?: string | null;
    progression?: number | null; fiche_calage?: { nom: string; version: number } | null;
  } | null;
}

export interface Tache {
  id: string; moment: string; heure?: string | null; type: string; titre: string;
  quantite?: number | null; unite: string; pourquoi: string; cles: string[];
}

export interface Prelevement {
  cle: string; libelle: string; unite: string; quand: string; si_fait: boolean;
  rappel: boolean; aide: string; mini: number; maxi: number; pas: number;
}

export interface Consigne {
  j: number; aliment_kg: number; repas: number; aliment_par_repas_kg: number;
  heures_repas: string[]; carbone_source?: string | null; carbone_kg?: number;
  purge_m3?: number; echange_m3?: number; curage_boues_kg?: number;
  sel_kg?: number; phosphore_g?: number;
}

export interface Message {
  id: number; bassin: string; auteur: string; texte: string; cree_le: string;
  statut: string; // 'envoye' | 'lu' | 'fait'
  lu_le?: string | null; fait_le?: string | null; reponse: string;
  repondu_le?: string | null; reponse_vue: number;
}

export interface Journee {
  j: number; date: string; duree_d: number; hors_cycle: boolean;
  plan?: { id: number; statut: string; message?: string | null; version?: number | null } | null;
  consignes?: Consigne | null; prelevements: Prelevement[]; taches: Tache[];
  o2_horaire: (number | null)[];
  prevu: Record<string, number | null>; saisi: Record<string, number | null>;
  alertes: string[]; actions_alerte: string[]; rappels: string[]; messages: Message[];
}

export interface Repere {
  libelle: string; unite: string; bas?: number | null; haut?: number | null;
  texte: string; source: string;
}

export interface Mesure {
  cle: string; libelle: string; unite: string; mini: number; maxi: number; pas: number;
  groupe: string; aide: string;
  seuil?: { bas?: number | null; haut?: number | null; texte: string; source: string } | null;
}

export interface Comparaison {
  plan?: { id: number; statut: string } | null;
  prevu?: Record<string, (number | null)[]> | null;
  unites: Record<string, string[]>; // [libellé, unité]
  resume?: Record<string, number | string | null> | null;
  reel: Record<string, number[][]>; // [jour, valeur]
}

export interface EntreeJournal {
  uuid: string; type: TypeEntree; bassin: string; jour?: number; corps: Record<string, unknown>;
}
export interface EntreeRecue {
  uuid: string; type: string; bassin: string; jour: number;
  corps: Record<string, unknown>; par: string; recu_le: string;
}
export interface ReponseJournal {
  acceptees: string[]; doublons: number; refusees: { uuid: string; motif: string }[];
}
```

Si l'application est en JavaScript, garder ces formes en JSDoc.

## 9. Travail demandé, dans l'ordre

1. **Audit, sans rien modifier.** Rends un tableau : fichier et ligne, ce que le code fait, ce que le serveur attend, correction. Cherche au moins : `effectif`, `fishCount`, `duree_jours`, `volumeM3`, `poids_cible_g`, `proteine_pct`, `aeration_kw`, `systeme`, `espece`, `temp_c`, `tache_id`, `fait`, `periode`, `comportements`, `couleur_eau`, `horodatage`, les seuils écrits en dur, les données fictives et les `fetch` hors du module API. **Attends ma validation.**
2. **Module API et types** : une fonction par route, gestion des erreurs de la section 7.
3. **File hors ligne** : section 6, avec la conversion des anciennes entrées.
4. **Création de bassin** : formulaire construit avec `/api/fiche`, puis contrôle de la fiche reçue.
5. **Journée, mesures, tâches, bilan, messages** : sections 4.4 à 4.6 et 5.
6. **Courbes et historique** : sections 4.7 et 4.8.
7. **Vérification** : section 10. Donne le résultat réel de chaque test. Si tu n'as pas pu en faire un, dis-le.

Après chaque étape, liste les fichiers modifiés et ce qui reste.

## 10. Tests d'acceptation

| N° | Action | Résultat attendu |
|---|---|---|
| 1 | Bon code, puis mauvais code | Nom de la ferme ; puis « Code refusé » |
| 2 | Créer un bassin : 2000 poissons, 120 jours, 50 m³ | La fiche **relue sur le serveur** montre 2000, 120 et 50 |
| 3 | Créer deux fois le même nom | Message du serveur : « … existe déjà dans cette ferme » |
| 4 | Saisir température 28,4 et oxygène 5,2 | Entrée dans `acceptees` ; `saisi.temp` = 28.4 à la relecture |
| 5 | Saisir oxygène 2,6 | Alerte « Oxygène dissous… » et la conduite à tenir, venues du serveur |
| 6 | Saisir pH 74 | Bloqué par l'application, rien n'est envoyé |
| 7 | Cocher un repas, recharger la page | La tâche reste cochée |
| 8 | Bilan : 3 morts, « eau brune » | `saisi.morts` = 3 et le texte est dans l'historique |
| 9 | Couper le réseau, faire 3 saisies, remettre le réseau | 3 en attente, puis 0 ; 3 entrées sur le serveur, aucune en double |
| 10 | Mettre dans la file une entrée au jour futur | Elle reste, avec le motif « jour futur : impossible d'enregistrer » |
| 11 | Ouvrir un bassin dont le plan est en calcul | « Calcul en cours », sans plantage, puis la journée s'affiche |
| 12 | Arrêter le serveur | « Serveur injoignable », dernières données visibles, aucune saisie perdue |

## 11. Essai en local

Serveur FastAPI sur `http://localhost:8000`, front Vite sur `http://localhost:5173`. Le serveur doit accepter l'adresse du front. Dans PowerShell, **avant** de lancer le serveur :

```powershell
$env:BFTSIM_CORS = "http://localhost:5173"
```

L'adresse doit être exacte (protocole et port). `http://127.0.0.1:5173` et `http://localhost:5173` sont deux adresses différentes. Plusieurs adresses : les séparer par des virgules.

Documentation vivante du serveur : `http://localhost:8000/api/docs`.
Le code d'accès est créé dans le tableau de bord, page « Fermes et app mobile ». Ne l'écris jamais dans le code source.
