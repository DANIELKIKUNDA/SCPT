# SCPT V1 — décision de certification, Phase 14

**Version examinée** `1.0.0-rc.1`. **Gel public 1.0.0** **BLOCKED**. Contrôles locaux achevés le 9 décembre 2026. La branche de validation est `release/phase14-rc`. Le hash du commit qui porte ce rapport se retrouve par `git log -1 --format=%H -- docs/reports/scpt-v1-final-certification.md`. Le manifeste associé est [disponible ici](../../PHASE14_PATCH_MANIFEST.md).

## Historique vérifié

| Révision | Constat |
|---|---|
| `aabf367957cf5c39c195fbc5b503ecf707a72291` → `b33e6591e1a6b5b084b52c2f4f02453fdc355291` → `5eb98e4d081e19514ea1142a22ecffefe343418e` | Checkpoints successifs 11, 12 et 13. Le dernier porte le message annoncé. |
| `0747185961b50569b8b457522bb9095688ccb76b` | Commit racine indépendant, composé d’un README de deux lignes. |
| `7c65170ab4bf84174e66082d03450e75cccd2ea7` | Départ sur main. Premier parent Phase 13, deuxième parent racine GitHub. Même arbre que Phase 13, `a60d672705816c50e0ea85f4d244ee0a16c7c104`. Uniquement main à l’inspection initiale, aucun tag. |

## Contrôles sur le candidat

Environnement local Debian 13 x64, Node 24.22.3, pnpm 9.15.9, Electron 33.4.11, better-sqlite3 11.7.0, Remotion 4.0.0. Les essais utilisent des profils temporaires et des bases SQLite réelles. Les tests unitaires disposent aussi de doubles documentés aux frontières des moteurs.

| Contrôle | État | Preuve et portée |
|---|---|---|
| Installation verrouillée | PASS | `pnpm install --frozen-lockfile` terminé. Variantes SQLite Node ABI 137 et Electron ABI 130 produites puis utilisées. SHA du lockfile dans le manifeste. |
| Environnement | PASS | `pnpm env:check` code 0. |
| TypeScript | PASS | `pnpm typecheck` code 0. Deux compilations explicites, processus principal/preload et interface/Remotion. |
| Lint | PASS | `pnpm lint` code 0. |
| Suite Vitest | PASS | `pnpm test`, 71 fichiers, 385 réussis, 0 échoué, 0 ignoré. Durée de la dernière suite locale 41,69 s. |
| Build Electron | PASS | `pnpm build` code 0, main, preload et renderer produits. Le rendu de production Vite a transformé 3544 modules. |
| Compilation de la composition de rendu | PASS | Appel du bundler Remotion verrouillé sur `src/remotion/index.ts`, répertoire autonome comprenant index.html, bundle.js et polices. |
| E2E Electron | PASS | `pnpm test:e2e:electron` sur le build, profil isolé, Xorg et sandbox Chromium active. 14/14 réussis, sortie du processus 0. Les 12 contrôles historiques sont présents. Les deux ajouts parcourent sélection d’un média, copie/import, puis création et ouverture de l’exemple. Seul le choix du fichier dans la boîte système est automatisé côté main. |
| UX et navigation | PASS | Inspection des captures de l’accueil et de l’éditeur à 1366 × 768, correction du contraste clair, de la largeur des cartes et des libellés. Le test vérifie débordement horizontal à l’accueil, navigation clavier des onglets, Ctrl+S, réouverture et absence d’erreur fatale. |
| Données et reprise | PASS | La suite exerce création de base, réouverture, migration d’un manifeste ancien avec snapshot, contrôle de corruption, sauvegarde et restauration, conflits de fichiers, audit, reprise et nettoyage. La réouverture par l’interface retrouve le titre modifié. |
| Erreurs des moteurs et robustesse | PASS | Tests des coordinateurs et du système de fichiers incluant espace insuffisant simulé, annulation et reprise. Ce résultat concerne les cas automatisés. |
| RAM, latence de démarrage et disque réellement rempli | NOT RUN | Aucun benchmark représentatif du poste Windows ni saturation physique du disque. |
| Isolation Electron et IPC | PASS | Options de fenêtre sécurisées, API preload nominative, refus des nouvelles fenêtres et de la navigation, restriction du document émetteur des IPC. Test IPC de refus et contrôle Electron de l’absence de Node dans le renderer. |
| Dépendances de production | FAIL | `pnpm audit --prod --json`, 42 avis sur le graphe verrouillé pour 371 dépendances comptées. 3 critiques, 14 élevés, 20 modérés, 5 faibles. Leur exploitabilité dans chaque parcours SCPT reste à qualifier. |
| Identité des ressources Piper | PASS | Trois SHA-256 recalculés (exécutable, modèle, JSON) conformes à `resources/PIPER-SOURCES.md`. |
| Redistribution publique | BLOCKED | Conditions de Remotion pour distribuer le studio, chaîne de licences des binaires, poids vocaux et avis tiers à établir. Voir [inventaire](../distribution-v1.md). |
| Exemple et persistance | PASS | Les dix scènes, les textes de narration, les formules et les six points de la courbe sont portables. Test de réouverture SQLite et ouverture de l’exemple dans la véritable application. |
| Rejeu audiovisuel Phase 13 sous Linux | BLOCKED | `node scripts/run-phase13-prototype.mjs` atteint le vrai processus Electron et la génération Piper, qui échoue avec la ressource Windows. Les 18 sous-titres, les deux MP4 et la reproduction audio/vidéo relèvent du scénario Windows du candidat. |
| Paramètres Windows | PASS | `pnpm verify:win-package --config-only`, 17/17, dont x64 NSIS, identité, icônes, raccourcis, dossier modifiable, conservation des données. |
| Création de l’installateur dans Work Linux | BLOCKED | `pnpm package:win` refuse des binaires natifs de la mauvaise plateforme et restaure l’ABI Node. |
| Vérification des artefacts locaux | FAIL | `pnpm verify:win-package` code 1 en l’absence du Setup, du blockmap et de l’arborescence Windows. |
| Installation interactive Windows 11 | MANUAL WINDOWS VALIDATION REQUIRED | Contrôle final de l’assistant, des raccourcis, de l’écoute et des données sur le poste cible après levée des blocages de diffusion. |

Les résultats historiques de Phase 12 incluent une installation et une désinstallation. Le [rapport Phase 13](phase13-prototype-validation.md) documente dix scènes, 18 segments, deux formats, audio décodé identique et SSIM de 0,999986 lors de la reproduction. Ces mesures datent du checkpoint précédent.

Les trois avis critiques sont [Remotion GHSA-2jqp-f4gr-44fr](https://github.com/advisories/GHSA-2jqp-f4gr-44fr), [Remotion GHSA-g6pc-6676-c23j](https://github.com/advisories/GHSA-g6pc-6676-c23j) et [cross-spawn GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m). Une révision du graphe devra requalifier les binaires natifs, le code de rendu et les sorties du prototype. Le cycle de support de l’Electron embarqué doit entrer dans cette décision.

## Vérification physique restante

À effectuer sur une version dont la diffusion est autorisée, avec le Setup et son SHA-256 publiés pour le même commit.

1. Sur Windows 11 x64, comparer le résultat de `Get-FileHash -Algorithm SHA256 '.\SCPT Setup 1.0.0-rc.1.exe'` au SHA-256 livré. Installer pour le compte courant dans un dossier choisi.
2. Déconnecter Internet. Ouvrir SCPT depuis Démarrer, créer l’exemple, générer une prise Piper et l’écouter. Produire et lire un MP4 avec voix. Quitter puis ouvrir par le raccourci Bureau et retrouver le projet.
3. Après avoir copié le profil fermé, désinstaller depuis les applications Windows. Vérifier la disparition des raccourcis puis réinstaller et rouvrir le même projet. Conserver le SHA, la version Windows et le résultat de ces contrôles.

Le workflow de la branche candidate prévoit la construction NSIS, la vérification, l’installation silencieuse dans un dossier isolé, les E2E sur la copie installée et la désinstallation. Le résultat du run doit être lu indépendamment du succès local. Aucun installateur n’est publié par le workflow.

## Première exécution Windows du candidat

Le [run Windows nº 2](https://github.com/DANIELKIKUNDA/SCPT/actions/runs/48216853219) a testé le commit applicatif `16c9c6e0e4c23668b4f2dbd7321279297975d0a0`. L’installateur a été produit dans le runner de contrôle. Son empreinte SHA-256 était `46C7FFA37410DDF8F353B81FE372CED7FD3DA2A66B734A05B3927975D70832F5`. Cette empreinte est propre au run nº 2. L’installateur temporaire ne constitue pas un artefact de diffusion.

| Contrôle | État | Preuve |
|---|---|---|
| CI Windows nº 2 | FAIL | Le contrôle de visibilité du compteur de scènes a expiré pendant le parcours Phase 13. |
| TypeScript, lint, Vitest et build | PASS | Étapes 6 à 9 terminées avec succès, 385/385 tests. |
| NSIS x64 et vérification du paquet | PASS | 31/31 contrôles, installateur identifié par SHA-256. |
| Installation silencieuse et E2E de la copie installée | PASS | Le processus installé a lancé et terminé les 14 contrôles, sortie 0. |
| Génération Piper, sélection et sous-titres | PASS | Le scénario a franchi le contrôle des 18 segments et la création des deux formats avant de rouvrir l’exemple. |
| Rendus et export du run nº 2 | NOT RUN | Le délai a expiré avant la première demande de rendu. |
| Contrôle corrigé en local | PASS | Le test commun vérifie le compteur permanent et les dix lignes de la liste, plus le compteur de barre d’outils lorsqu’il est affiché. 14/14 sur Electron avec l’exemple aux formats 1366 × 768 et 1024 × 700. |

Le résultat de la nouvelle exécution se consulte dans les [contrôles de la PR nº 1](https://github.com/DANIELKIKUNDA/SCPT/pull/1/checks). Le scénario vérifie aussi la durée, les dimensions et les codecs du nouvel export après réouverture.
