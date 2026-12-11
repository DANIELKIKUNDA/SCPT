# SCPT V1 — décision de certification, Phase 14

**Version examinée** `1.0.0-rc.1`. **Gel public 1.0.0** **BLOCKED**. Contrôles locaux achevés le 11 décembre 2026. La branche de validation est `release/phase14-rc`. Le hash du commit qui porte ce rapport se retrouve par `git log -1 --format=%H -- docs/reports/scpt-v1-final-certification.md`. Le manifeste associé est [disponible ici](../../PHASE14_PATCH_MANIFEST.md).

## Historique vérifié

| Révision | Constat |
|---|---|
| `aabf367957cf5c39c195fbc5b503ecf707a72291` → `b33e6591e1a6b5b084b52c2f4f02453fdc355291` → `5eb98e4d081e19514ea1142a22ecffefe343418e` | Checkpoints successifs 11, 12 et 13. Le dernier porte le message annoncé. |
| `0747185961b50569b8b457522bb9095688ccb76b` | Commit racine indépendant, composé d’un README de deux lignes. |
| `7c65170ab4bf84174e66082d03450e75cccd2ea7` | Départ sur main. Premier parent Phase 13, deuxième parent racine GitHub. Même arbre que Phase 13, `a60d672705816c50e0ea85f4d244ee0a16c7c104`. Uniquement main à l’inspection initiale, aucun tag. |

## Contrôles sur le candidat

Environnement local Debian 13 x64, Node 24.24.0 (24.22.3 pour les essais du 10 décembre), pnpm 9.15.9, Electron 33.4.11, better-sqlite3 11.7.0, Remotion 4.0.0. Les essais utilisent des profils temporaires et des bases SQLite réelles. Les tests unitaires disposent aussi de doubles documentés aux frontières des moteurs.

| Contrôle | État | Preuve et portée |
|---|---|---|
| Installation verrouillée | PASS | `pnpm install --frozen-lockfile` terminé. Variantes SQLite Node ABI 137 et Electron ABI 130 produites puis utilisées. SHA du lockfile dans le manifeste. |
| Environnement | PASS | `pnpm env:check` code 0. |
| TypeScript | PASS | `pnpm typecheck` code 0. Deux compilations explicites, processus principal/preload et interface/Remotion. |
| Lint | PASS | `pnpm lint` code 0. |
| Suite Vitest | PASS | `pnpm test`, 71 fichiers, 390 réussis, 0 échoué, 0 ignoré. Durée de la dernière suite locale 39,82 s. |
| Build Electron | PASS | `pnpm build` code 0, main, preload et renderer produits. Le rendu de production Vite a transformé 3544 modules. |
| Compilation de la composition de rendu | PASS | Appel du bundler Remotion verrouillé sur `src/remotion/index.ts`, répertoire autonome comprenant index.html, bundle.js et polices. |
| E2E Electron | PASS | `pnpm test:e2e:electron` sur le build, profil isolé, Xorg et sandbox Chromium active. 15/15 réussis, sortie du processus 0. Les 12 contrôles historiques sont présents. Les trois ajouts couvrent sélection et copie d’un média, création et ouverture de l’exemple puis sauvegarde, modification, restauration et réouverture avec vérification du titre et du point de sécurité. Le clic de choix de fichier et l’accord à la confirmation de restauration sont automatisés. |
| UX et navigation | PASS | Inspection des captures de l’accueil et de l’éditeur à 1366 × 768, correction du contraste clair, de la largeur des cartes et des libellés. Le test vérifie débordement horizontal à l’accueil, navigation clavier des onglets, Ctrl+S, réouverture et absence d’erreur fatale. |
| Données et reprise | PASS | La suite exerce création de base, réouverture, migration d’un manifeste ancien avec snapshot, contrôle de corruption, sauvegarde et restauration, conflits de fichiers, audit, reprise et nettoyage. La réouverture par l’interface retrouve le titre modifié. |
| Erreurs des moteurs et robustesse | PASS | Tests des coordinateurs et du système de fichiers incluant espace insuffisant simulé, annulation et reprise. Ce résultat concerne les cas automatisés. |
| Récupération dans Electron | PASS | Profil isolé, deux copies du projet, troncature du SQLite d’une copie à 256 octets. Refus en français sans perdre la modification ni fermer la session, puis restauration de la copie saine, dix titres comparés et audit sain. |
| Arrêt brutal du processus Electron | PASS | Double ouverture refusée sans libérer le verrou. Après modification confirmée par SQLite et SIGKILL du processus principal de test, relance après 32 s. Incident détecté, dix scènes et titre modifié retrouvés. Verrou libéré à la fermeture normale. |
| Mesure ponctuelle Linux | PASS | Sur ce même essai, 1 015 ms du lancement Playwright à l’accueil visible, 32 ms pour ouvrir le projet via IPC, 20 et 8 ms pour les deux sauvegardes, 19 ms pour restaurer. Somme des jeux de travail des processus Electron après audit de 502 796 Kio, pages partagées potentiellement comptées plusieurs fois. |
| RAM et démarrage sur le poste cible, disque réellement rempli | NOT RUN | Aucun benchmark représentatif du poste Windows ni saturation physique du disque. |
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

Le résultat de la nouvelle exécution se consulte dans les [contrôles de la PR nº 1](https://github.com/DANIELKIKUNDA/SCPT/pull/1/checks). Le scénario vérifie aussi la durée, les dimensions et les codecs du nouvel export après réouverture. Pour le dernier candidat, le script compare en plus les empreintes SHA-256 du PCM décodé et mesure la similarité des deux vidéos horizontales par FFmpeg. Le seuil supplémentaire retenu pour la Phase 14 est un SSIM global d’au moins 0,999. La valeur de référence historique est 0,999986. Le comparateur a été vérifié localement sur des fichiers de contrôle silencieux identiques et divergents. Les résultats du candidat Windows et l’identifiant complet du commit sont consignés dans la [PR nº 1](https://github.com/DANIELKIKUNDA/SCPT/pull/1).

## Résultats Windows des exécutions suivantes

| Contrôle | État | Preuve et portée |
|---|---|---|
| CI nº 3 sur `7bba860fa818338662ee64ff7a389637bbe4df3d` | FAIL | [Exécution](https://github.com/DANIELKIKUNDA/SCPT/actions/runs/48594250532). 385 tests réussis, paquet vérifié 31/31, installation réussie et 14/14 E2E installés. Le scénario a terminé les deux premiers exports, la réouverture et le rendu de reproduction, puis a dépassé 15 minutes sur le dernier export. |
| CI nº 4 sur `07152926d102d51da23ec4de1dd6675590e9f5d1` | FAIL | [Exécution](https://github.com/DANIELKIKUNDA/SCPT/actions/runs/48596610518). 389/389 tests, typecheck, lint, build et 31/31 vérifications du paquet réussis. L’installateur a quitté avec `-1073741819`, soit une violation d’accès `0xC0000005`. |
| E2E installés de l’exécution nº 4 | NOT RUN | Arrêt de l’installateur avant lancement de la copie installée. |
| Correction de la reprise de la file d’export | PASS | Analyse du code correspondant au délai du run nº 3. La fermeture met la file en pause. La réouverture sans tâche inachevée omettait de la réactiver, laissant les futures demandes en attente. Réactivation explicite, test de non-régression ajouté, suite locale 390/390. |
| Cause de l’arrêt NSIS nº 4 | BLOCKED | Le code de sortie seul ne permet pas d’identifier le module fautif. Le workflow capture désormais les événements Windows en cas d’échec. Aucun essai en échec n’est transformé en succès par une relance automatique. |

SHA-256 du Setup temporaire nº 4, non publié, `0118B39F6A99E817B6D4E9B0480C6A327556068CC8EA3DFDACA4765EC9A9F094`. Les résultats du commit corrigé sont reportés dans les contrôles et le compte rendu de la PR nº 1. Le résultat global de chaque exécution doit être distingué des étapes réussies.
