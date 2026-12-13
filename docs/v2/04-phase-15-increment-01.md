# Phase 15 — Rapport d'incrément 01 (13 décembre 2026)

Base : branche development/v2, préparation `10cbf2ac5bf481dae944f3d987e6a553fdd1089d` issue de RC.6. Statut : PREMIER INCRÉMENT, phase non certifiée. Aucun changement de version ni installateur V2. Maintenance RC.6 indépendante.

## Réalisé
- Contrats de demande/réponse stricts et port d'adaptateur ; routeur déterministe : fournisseur explicite (Gemini ou localhost), une demande simultanée, dix demandes par session, annulation, aucun retry ni fallback automatique. Limite de requêtes, pas plafond monétaire ni garantie d'offre gratuite.
- Adaptateurs HTTP fixes : HTTPS Google Gemini (clé personnelle en en-tête, jamais URL), HTTP 127.0.0.1:8080 compatible OpenAI/llama.cpp pour un **serveur externe déjà démarré** ; sortie JSON validée, entrée limitée à 2 000 caractères, réponse réseau 64 Kio, 1 024 tokens de sortie demandés, délai 30 s, redirections refusées, erreurs normalisées. Le mode local n'envoie pas la clé distante. Le moteur localhost doit être fourni et configuré par l'utilisateur ; absence d'installation, de lancement, de déchargement ou d'inférence intégrés à ce stade.
- Coffre clé Gemini : session en mémoire ou mémorisation volontaire chiffrée safeStorage si disponible ; refuse basic_text ; suppression même si le coffre devient indisponible ; aucun getter de clé via IPC. La clé est saisie transitoirement dans un champ masqué puis effacée de l'UI et jamais enregistrée dans le renderer, projets ou logs.
- IPC soumis au filtre de fenêtre existant, validation stricte Zod, confirmation native par demande (destination, modèle et texte exact), aucune pièce du projet transmise, aucune commande exécutée depuis la réponse.
- Interface dédiée dans Préférences : mesure RAM totale/disponible et CPU, clé personnelle, moteur, modèle choisi par utilisateur, résultat technique et erreurs françaises. Aucune requête réseau automatique ; éditeur V1 manuel indépendant.
- Traçabilité des douze capacités approuvées : `03-tracabilite-capacites.md`. Phases 16–27 non commencées. Aucune dépendance ajoutée, aucun changement du lockfile, aucune migration SQLite.

## Validation
| Contrôle | État | Preuve |
|---|---|---|
| Environnement Node | PASS | node scripts/env-check.js, Node 24.24.0 |
| Typecheck et lint | PASS | tsc projets node/web ; ESLint |
| Suite Vitest | PASS | 424/424, 77 fichiers, 397 hérités de RC.6 ; derniers contrôles ciblés 40/40 |
| Build | PASS | electron-vite build |
| Routage, consentement, erreurs HTTP et confidentialité structurelle | PASS | Tests avec fournisseurs simulés, annulation, limite, absence de fallback, schéma, taille, délai, clé masquée |
| Coffre | PASS | Tests avec codec simulé, y compris indisponibilité/suppression ; pas une validation DPAPI physique |
| Transport HTTP local réel | PASS | Serveur synthétique local, une requête réelle sans clé distante, réponse JSON contrôlée |
| Gemini réel | BLOCKED | Aucune clé autorisée ; endpoint/adaptateur pilote non certifié auprès du service réel, conditions/quota et disponibilité géographique à vérifier avant usage |
| Modèle local réel et 8 Go | BLOCKED | Aucun modèle ni runtime provisionné, aucun benchmark réel sur la machine Daniel |
| Coffre Windows DPAPI et Electron installé | MANUAL WINDOWS VALIDATION REQUIRED | Exécuter sur Windows physique ; ne pas déduire une certification des tests du codec simulé |
| Packaging Windows V2 | NOT RUN | Pas de candidat de release V2 |
| Non-régression rendu réel Phase 13 sur V2 | NOT RUN | Suite de tests héritée PASS, pas de robot Windows/rendu complet réexécuté dans cet incrément |
| Gel phase 15 | BLOCKED | Tests des vrais moteurs, ressources, coûts/quotas/licences, gestion du modèle local et validation Windows restent nécessaires |

Environnement Work : dépendances RC.6 déjà installées réutilisées dans le worktree avec lockfile inchangé ; aucune nouvelle installation. Commandes canoniques exécutées via leurs binaires locaux (tsc, eslint, vitest, electron-vite), switch ABI Node officiel. Pas de nouvelle CI ou de publication d'installateur pour ce lot de développement.

## Rejouer le test de transport (serveur synthétique, pas un LLM)
```sh
mkdir -p dist/phase15
node_modules/.bin/esbuild src/main/ai/http-adapter.ts src/main/ai/local-discovery.ts src/main/ai/ollama-lifecycle.ts src/main/ai/ollama-install.ts --bundle --platform=node --format=esm --packages=external --outdir=dist/phase15 --out-extension:.js=.mjs
node scripts/phase15-loopback-smoke.mjs
```
Le script est enrichi par l’incrément 02 avec la découverte locale. Réserve temporairement le port 8080 loopback, puis le libère. Lancer uniquement quand ce port est libre. Le test ne contacte aucun service distant.

## Travaux restant dans la même phase
Vérification des offres et modalités des fournisseurs (pas de promesse de gratuité), test Gemini volontaire avec compte/clé personnels configurés de façon sûre dans SCPT (jamais dans un message GitHub), choisir et tester un modèle local autorisé sur 8/16/32 Go, gestion facultative des installations et processus locaux, capacités/disque/GPU, politique de budgets de coût et cache/source, UX réelle Windows et test DPAPI, non-régression intégrée. Les phases 16–27 restent verrouillées tant que les gates critiques ne sont pas satisfaits.
