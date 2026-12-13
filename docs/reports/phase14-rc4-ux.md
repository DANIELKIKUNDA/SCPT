# Phase 14 — RC.4 : récupération d'affichage, assistant et voix locales

Base RC.3 : `ce17331bed2728a546399421dcee38972f925a57`.
Candidat applicatif RC.4 : `f18034a1524de4c97abc2055567319ca6d63c8e1`.

## Changements

- Menu Affichage : distinction zoom, agrandissement et plein écran ; F11, Échap et Ctrl+0 ; bouton Taille normale sur l'accueil et dans l'éditeur, avec IPC limité à la fenêtre appelante.
- Nouveau projet : dialogue modal central, deux étapes (identité, pédagogie), navigation et annulation. Les fonctions de stockage existantes ne changent pas.
- Narration : choix SIWIS, voix grave (MLS 1840), voix claire (MLS 3698), génération locale et écoute de chaque prise. Le modèle MLS partagé est épinglé, vérifié par SHA-256 et documenté sous CC BY 4.0. Aucun téléchargement au moment de narrer.
- Robot Playwright : lancement du vrai Electron, captures PNG des contrôles, test de récupération d'affichage, création via dialogue, sélection et lecture des deux nouvelles voix dans l'application installée.
- Version 1.0.0-rc.4, architecture V1 et données locales préservées. Aucun chantier V2.

## Preuves

CI Windows [run 49004716302](https://github.com/DANIELKIKUNDA/SCPT/actions/runs/49004716302), candidat applicatif exact.
Le premier essai (run 49003192110) a révélé une incompatibilité du modèle UPMC avec l'ancien Piper (phonèmes multicodepoints). Reproduction locale avec Piper 2023.11.14-2 : rejet du phonème aɪ. Ce modèle est exclu du candidat final ; les deux locuteurs MLS ont été testés localement puis dans l'installateur Windows. Les échecs n'ont pas été supprimés du robot.

| Contrôle | État | Preuve |
|---|---|---|
| Installation verrouillée | PASS | pnpm install --frozen-lockfile |
| env:check et audit des dépendances de production | PASS | étape CI dédiée |
| TypeScript et lint | PASS | pnpm typecheck, pnpm lint |
| Vitest | PASS | 391/391, 72 fichiers |
| Build | PASS | pnpm build |
| Contrôle NSIS et ressources | PASS | 49/49, modèle MLS et Piper vérifiés |
| Installation et désinstallation silencieuses Windows | PASS | application démarrée depuis le dossier installé, désinstallation vérifiée |
| Robot Electron installé | PASS | 18/18 |
| Retour plein écran / zoom | PASS | AFFICHAGE_RETOUR_TAILLE_NORMALE |
| Création via assistant | PASS | E2E_04_CREATE_AND_OPEN_PROJECT |
| Petits écrans | PASS | 1366×650 et 1024×620 |
| Voix grave et claire | PASS | VOIX_LOCALES_GRAVE_ET_CLAIRE, génération et écoute |
| Non-régression Phase 13 | PASS | 10 scènes, 18 sous-titres, rendus 16:9 et 9:16, trois exports, SSIM 1 et audio PCM identique |
| Interaction physique Windows 11 | MANUAL WINDOWS VALIDATION REQUIRED | poste réel de Daniel |
| Redistribution publique | BLOCKED | obligations de licences, voir distribution-v1.md |
| Gel définitif 1.0.0 | BLOCKED | maintien RC.4 |

Captures : [artefact du robot](https://github.com/DANIELKIKUNDA/SCPT/actions/runs/49004716302/artifacts/16630855231) (24 PNG, rétention temporaire). Les captures ont aussi été conservées dans les fichiers privés de Daniel.
Le rendu comporte des avertissements KaTeX non bloquants déjà observables lors du prototype ; il ne constitue pas un benchmark de son PC à 8 Go.

## Livraison

Le run réussi a fabriqué un Setup de RC.4, mais l'interruption de l'environnement a supprimé la clé temporaire initiale avant récupération. Le commit `06461ef637251edea88518fe17867820cfd993dd` change uniquement la clé publique de livraison, sans modifier le code applicatif. L'installateur fait l'objet d'une nouvelle vérification avant sauvegarde privée ; aucune diffusion publique.

Le 13 décembre 2026, le [run 49081952116](https://github.com/DANIELKIKUNDA/SCPT/actions/runs/49081952116) a confirmé 391/391, 49/49, 18/18 et le prototype Phase 13 (SSIM 1). Le Setup privé a été récupéré, vérifié et sauvegardé. Taille : 371875938 octets ; SHA-256 : `e42aaad005a9a2a665f62c079b5cd21aeef84355f0d4c0147717e2401518b157`. Le canal personnel est actualisé après livraison.
