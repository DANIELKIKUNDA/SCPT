# Phase 15 — Incrément 04 : gestion locale et validation de sortie
13 décembre 2026. Base `05cac56738cc81fd8283ed06576e1ab7fc0e889b`. Phase 15 active. Aucune phase future ni modification RC.6/main.

## Fonctionnalités
- Budget distant quotidien UTC persistant, commun aux fournisseurs distants : 10 tentatives / 4 096 tokens de sortie réservables, en plus des bornes de session. Réservation durable avant envoi, sans prompt, clé, modèle ni autre contenu. Verrou interprocessus par journée et écriture atomique ; si compteur invalide, verrou obsolète ou stockage inaccessible, distant bloqué (local reste disponible). Pas de prétention de quota fournisseur ou de plafond monétaire ; compteur local modifiable par le propriétaire du PC, et changement de date système non contrôlé.
- Métadonnées d'usage : tokens depuis l'enveloppe HTTP du fournisseur seulement, validation stricte, aucun compteur supposé si absent ou invalide. Estimation indicative à partir des deux tarifs USD/million saisis par utilisateur ; jamais une facture ni un contrôle des frais réels, exclut autres frais, catégories et taxes. Aucun tarif ni clé ni question stockés.
- Choix non sensibles (moteur, profil et identifiant de modèle) sauvegardables dans un fichier séparé, atomique, strict. Valeurs par défaut en cas de corruption, pas d'appel automatique. Diagnostic architecture, CPU, RAM, espace sur volume userData si supporté ; pas une mesure du GPU du runtime ni du dossier Ollama.
- Ollama : inspection des modèles chargés via GET /api/ps ; déchargement explicite via /api/generate keep_alive:0 après modal natif, seulement si le modèle est constaté chargé ; vérifier ensuite sa disparition. Pas de suppression, y compris disque. Peut affecter d'autres applications du même service. L'utilisateur peut libérer la mémoire avant rendu ; pas de déchargement silencieux.
- Installation volontaire de modèles Ollama déjà supportés par le runtime local : saisie d'un tag explicite et du SHA-256 de manifeste attendu d'une source de confiance. Vérifier /api/tags avant toute requête pull ; refuser un tag connu d'empreinte différente sans tenter de l'écraser ; /api/pull uniquement après consentement natif indiquant identité, empreinte, volume/données et coût éventuel de connexion. Après réussite vérifier /api/tags, annoncer réussite uniquement si digest signalé correspond. Pas d'audit indépendant des poids ni preuve de licence. Un échec de concordance est signalé sans suppression ni déclaration de vérification. Les autres clients Ollama peuvent modifier un tag simultanément ; ne pas utiliser le serveur partagé pendant l'installation. Annulation de requête, le serveur peut encore poursuivre. Délai maximum 15 minutes. Aucun téléchargement implicite, aucun téléchargement de runtime ni intégration de binaires externes.
- Coffre OS : interrogation du backend spécifique Linux uniquement sur Linux ; Windows DPAPI testé avec codec simulé localement et prévu dans le robot réel isolé.

## Mode d'emploi (préparation utilisateur)
1. En manuel aucune clé ni réseau requis. Pour IA distante choisir un fournisseur, saisir sa clé personnelle **dans SCPT seulement**, vérifier conditions/quotas et autoriser chaque question.
2. Pour IA locale installer le runtime Windows depuis son site officiel (liens au rapport 06). Ne pas exposer localhost au réseau ni activer un proxy externe. Aucune installation automatique par SCPT. Pour Ollama choisir un modèle déjà installé et le détecter. Pour installer depuis SCPT, entrer un tag et le digest complet de manifeste fourni par une source de confiance, confirmer. Pas de catalogue de digests inventés ; sur une connexion limitée préférer un modèle léger après mesure réelle.
3. Réserver les modèles lourds aux machines adéquates ; libérer un modèle chargé avant un rendu local. Le mode économique reste le défaut. Aucune affirmation de vitesse ou d'adéquation d'un modèle particulier aux 8 Go sans mesure.
4. Pour vérifier l'IA de façon réelle, un utilisateur devra disposer d'une clé autorisée ou d'un runtime et modèle installés ; aucun secret à envoyer en chat ni à committer.

## Preuves locales
Transport localhost réel avec serveur synthétique : 2 appels à 8080 et 9 appels à 11434, dont liste de modèles chargés, déchargement et vérification de disparition, pull synthétique et concordance de manifeste. Aucun poids ni runtime tiers téléchargé dans Work. Reproduire :
```sh
mkdir -p dist/phase15
node_modules/.bin/esbuild src/main/ai/http-adapter.ts src/main/ai/local-discovery.ts src/main/ai/ollama-lifecycle.ts src/main/ai/ollama-install.ts --bundle --platform=node --format=esm --packages=external --outdir=dist/phase15 --out-extension:.js=.mjs
node scripts/phase15-loopback-smoke.mjs
```
Les deux ports doivent être libres. Ce n'est pas une preuve de modèle réel.

## Validation Windows demandée
Workflow dédié à development/v2, déclenché à l'ajout du workflow/robot. Install frozen, typecheck/lint/Vitest/build, NSIS et vérification, installation/désinstallation en runner isolé, parcours Phase 12 et robot Phase 15 (vraie fenêtre Electron, IPC et frontières, décisions natives simulées uniquement par robot, HTTP localhost synthétique, consommation retournée, déchargement/pull synthétiques, persistance des préférences, coffre OS avec clé fictive et redémarrage). Aucun envoi à un fournisseur réel, aucune publication d'EXE, aucun accès au PC Daniel. Le rendu complet Phase 13 n'est pas rejoué dans ce workflow de phase 15 ; les tests de rendu hérités restent dans Vitest.

Les validations réelles Gemini/Groq/OpenRouter, offres gratuites en RDC, licences des poids particuliers, inférence locale, benchmark matériel du PC Daniel et tests physiques ne sont pas certifiables en l'absence des clés/runtime/poids/machine. Aucun passage à la phase 16 sans décision documentée. Pas de cache de contenu sensible dans le socle de test ; cache par source à construire avec l'import et les use cases concernés, aucune automatisation de contenu dans cette phase.

## Vérification IA locale réelle demandée

Le second job CI Ubuntu tente un runtime officiel Ollama dont l'asset publié est vérifié en SHA-256, puis un modèle de test léger qwen2.5:0.5b par empreinte calculée du manifeste du registre public ; télécharge seulement dans un runner éphémère (pas sur PC Daniel). Vérifie inférence structurée via adaptateur SCPT, découverte et libération si chargé. Aucun modèle/runtime n'est distribué. Modèle et runtime exacts, empreintes et résultat seront enregistrés depuis les logs, si disponibles. Ce test ne qualifie ni qualité pédagogique ni performance Windows 8 Go.

## Contrôles Work
| Contrôle | État | Preuve |
|---|---|---|
| Typecheck node/web et lint | PASS | tsc / ESLint |
| Vitest | PASS | 476/476, 83 fichiers |
| Build | PASS | electron-vite build |
| Transports locaux synthétiques | PASS | 2 appels 8080 et 9 appels 11434 |
| Windows installé/E2E | NOT RUN | Workflow dédié à exécuter |
| Inférence locale réelle | NOT RUN | Job éphémère à exécuter |
| Services distants réels | BLOCKED | Clés personnelles et conditions fournisseur non disponibles |
| Phase 15 | BLOCKED | Vérifications réelles restantes, pas de passage phase 16 |

## Première exécution CI 49148533329

Job local 151189788000 PASS : Ollama v0.40.22 officiel, archive SHA-256 `6145ff43ff5238ad5ff4ddec271f45ab87e6f068dd6be8c288b95417e78c4bc2`, manifeste Qwen2.5 0.5B SHA-256 `a8b0c51577010a279d933d14c2a8ab4b268079d44c5c8830c0a93900f1827c67`. Inférence JSON réelle 1570 ms, 84 tokens entrée/8 sortie/92 total signalés, déchargement PASS. Aucune preuve de qualité pédagogique ni de performance sur le Lenovo.

Job Windows 151189787586 : 476/476 tests PASS, build PASS, NSIS 60/60, Phase 12 Electron installé 22/22 PASS. Robot phase 15 FAIL au sélecteur Playwright ambigu (Moteur/Identifiant du moteur) avant l'appel IA. Correction du sélecteur exact dans le robot uniquement et relance Windows ; pas de nouvelle demande de modèle Ollama déjà testée.
