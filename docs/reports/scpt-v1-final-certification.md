# SCPT V1 — certification Phase 14

**Candidat courant : 1.0.0-rc.2. Gel public 1.0.0 : BLOCKED.**
**Validation technique Windows du 12 décembre 2026 — PASS.** La révision applicative
`d537bbf2546a88f44d177d8671058a239d1e241d` a réussi le [run nº 8](https://github.com/DANIELKIKUNDA/SCPT/actions/runs/48936498008/job/150510994844).
Les [preuves Windows](phase14-windows-rc2.json) reprennent les mesures et empreintes du journal sans chemins du runner.
Le commit documentaire suivant ne modifie aucun code testé.

| Contrôle final RC.2 | État | Preuve |
|---|---|---|
| Installation verrouillée et sécurité npm production | PASS | Installation neuve Windows, environnement correct, aucune alerte de production signalée. |
| Types, lint, tests et build Windows | PASS | 72 fichiers, 391 réussites et aucun échec. |
| NSIS Windows x64 | PASS | 44/44, incluant les empreintes des notices et du runtime Piper et l’absence du modèle arabe. |
| Installation et désinstallation silencieuses | PASS | Lancement du programme installé, contrôle du code de sortie et de la suppression de SCPT.exe. |
| Application installée | PASS | 15/15, dont titre rétabli et point de sécurité après modification. |
| Phase 13 | PASS | 10 scènes, Piper, 18 sous-titres, aperçu, deux formats, trois rendus et trois exports avec réouverture. Scénario de 556,6 s. |
| Reproduction après réouverture | PASS | Vidéo SSIM 1, audio PCM identique et même SHA-256 des deux MP4 horizontaux. |
| Comparaison entre voix régénérées de deux runs | NOT RUN | Les MP4 du run 8 durent 61,500 s contre 63,834 s au run 5. Le scénario répartit la durée réelle de chaque nouvelle prise entre les dix scènes. La cause exacte de la variation entre prises reste inconnue. La reproduction vérifiée réutilise la prise sauvegardée. |
| Audit complet de l’outillage | FAIL | Un avis modéré Squirrel, aucun critique ou élevé. |
| Diffusion et gel | BLOCKED | 325 paquets inventoriés sous Windows, 12 dossiers à examiner. Voir [licences et sources](../distribution-v1.md). Aucun Setup public, aucune signature éditeur ni tag final. |
| Poste Windows 11 physique | MANUAL WINDOWS VALIDATION REQUIRED | Assistant interactif, raccourcis, écoute hors ligne, conservation après réinstallation. |

L'empreinte du Setup temporaire est `21B5F57BDEFEEF73FA4D6AEE336D4C8AEFD869E1747F006DA765AFDC1055695C`.
Ce fichier a été produit dans le runner sans publication. Pour une nouvelle construction,
utiliser l'empreinte de cette nouvelle construction. Ne pas comparer deux installateurs de runs différents.

## Contrôles et incidents précédant le run 8

Contrôles effectués les 11 et 12 décembre 2026, à partir du commit
`212b663d33710ea3bf76e19e62dffdbbe5393b20`. La baseline fonctionnelle demeure
`5eb98e4d081e19514ea1142a22ecffefe343418e` ; main était
`7c65170ab4bf84174e66082d03450e75cccd2ea7` au début de la mission.

Les résultats RC.1 conservés plus bas sont **historiques** et ne certifient pas
les nouveaux binaires RC.2. L'identifiant du commit portant ce rapport est
accessible par `git log -1 --format=%H -- docs/reports/scpt-v1-final-certification.md`.

## Contrôles locaux RC.2

Debian 13 x64, Node 24.24.0, pnpm 9.15.9, Electron 45.7.0,
better-sqlite3 13.2.0 / SQLite 3.54.1, Remotion 4.0.549.
Le [relevé structuré initial du 11 décembre](phase14-rc2-checks.json) donne commandes, codes de sortie,
durées et empreintes des journaux. Le [rapport de sécurité](phase14-dependency-remediation.md)
explique les mises à jour et l'alerte restante.

| Contrôle | État | Preuve et portée |
|---|---|---|
| Installation verrouillée | PASS | `pnpm install --frozen-lockfile`, ouverture réelle de SQLite dans Node et Electron, caches versionnés conservés. |
| Environnement, TypeScript et lint | PASS | Commandes canoniques terminées avec code 0. |
| Tests | PASS | `pnpm test`, 72 fichiers, 391 réussis, 0 échoué. Encodage et inspection audio réels ajoutés. |
| Build | PASS | `pnpm build`, main, preload et renderer produits. Les avertissements de commentaires PURE de Zod n'interrompent pas la compilation. |
| Compilation de la composition Remotion | PASS | Bundler 4.0.549 exécuté sur `src/remotion/index.ts`, composition locale produite. |
| E2E Electron local | PASS | `pnpm test:e2e:electron`, 15/15 ; profils isolés, application réelle sous Xorg, sauvegarde, restauration, exemple, fermeture et réouverture. Aucune désactivation du sandbox. |
| Audit npm production | PASS | 0 avis sur 393 dépendances comptées. |
| Audit npm complet | FAIL | 1 avis modéré dans l'outillage Squirrel, 0 élevé, 0 critique. Détail et chemins conservés dans le relevé de sécurité. |
| Génération des notices | PASS | `pnpm licenses:generate` : 330 paquets inventoriés sur Linux. 16 dossiers initialement à examiner, puis 14 après ajout de notices ; ce succès technique ne valide pas les licences. |
| Configuration Windows | PASS | `pnpm verify:win-package --config-only`, 17/17. |
| Construction Windows dans Work Linux | BLOCKED | `pnpm package:win` refuse les binaires de la mauvaise plateforme et restaure le cache SQLite Node. |
| Vérification des artefacts Windows dans Work Linux | FAIL | `pnpm verify:win-package` code 1 en l’absence de Setup et de dossier Windows ; ce constat local ne remplace pas le contrôle CI Windows. |
| Installation interactive Windows 11 | MANUAL WINDOWS VALIDATION REQUIRED | Après résolution des conditions de diffusion : assistant, raccourcis, écoute hors ligne et données après désinstallation/réinstallation. |
| Première CI Windows RC.2 | FAIL | Run 48835046070, commit `d620e0730a10711dd1b32aa8645af9101839a132`. Installation arrêtée : node-gyp 12 emploie l’ancienne API de flux tar, incompatible avec tar 8. |
| Packaging et Phase 13 Windows RC.2 | NOT RUN | La première CI s’est arrêtée avant ces étapes. Le succès Windows RC.1 ne vaut pas pour RC.2. |
| Licences de diffusion publique | BLOCKED | Éligibilité personnelle de Daniel à la Free License établie ; distribution du studio, sources GPL, avis natifs et droits d'icônes restent à compléter. Voir l'inventaire de distribution. |
| Gel 1.0.0 | BLOCKED | RC conservée, sans tag final ni début de Phase 15. |

## Vérifications complémentaires du 12 décembre

| Contrôle | État | Preuve |
|---|---|---|
| Correction du run 6 | PASS | `99d5270592b1c32c2e335a47be1422069bb6dce1`, node-gyp 13.2.0, téléchargement et vérification des en-têtes Node 24.23.0 dans un dossier neuf, installation verrouillée, environnement, types, lint, 391/391 tests, build et 15/15 E2E sur le build local. |
| [Run Windows nº 7](https://github.com/DANIELKIKUNDA/SCPT/actions/runs/48935706692) | FAIL | Installation des dépendances corrigée, audit production, types, lint, 391/391, build, NSIS 43/43 et installation réussis. 14/15 E2E sur la copie installée. Échec du contrôle du titre restauré avant le scénario vidéo. SHA-256 du Setup temporaire `3329376CB407773F60171156066FE594F75F1059CCB401BAFC53B0CC1EB032F7`. |
| Première lecture du titre du paquet Linux | FAIL | 14/15, la liste contenait le titre restauré mais la lecture immédiate du champ après sélection ne le retrouvait pas. |
| Parcours renforcé sur le même paquet Linux | PASS | Trois exécutions consécutives à 15/15 avec vérification de la valeur connue avant modification, de la modification et de la valeur après réouverture. Attente de 5 s maximum par valeur. |
| Composition et paquet de contrôle Linux | PASS | Compilation de la composition puis Electron Builder en mode répertoire avec la distribution Electron installée. 331 notices vérifiées par SHA-256. Le filtre conserve 361 fichiers Piper sur 362. Seul le modèle de diacritisation arabe est écarté. |
| Demande de clarification à Remotion | PASS | Message envoyé avec autorisation le 12 décembre. La réponse sur la distribution du studio reste attendue. |

# Historique du candidat RC.1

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

1. Sur Windows 11 x64, comparer le résultat de `Get-FileHash -Algorithm SHA256 '.\SCPT Setup 1.0.0-rc.2.exe'` au SHA-256 livré. Installer pour le compte courant dans un dossier choisi.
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

## Verdict historique Windows RC.1

Le [run nº 5](https://github.com/DANIELKIKUNDA/SCPT/actions/runs/48716948758), terminé le 11 décembre 2026, a testé le commit applicatif `0ba4307ca1eaef86494bb6ad964b7e0df904e5df`. Son [job Windows](https://github.com/DANIELKIKUNDA/SCPT/actions/runs/48716948758/job/149753699442) est terminé avec succès. Le commit documentaire qui ajoute cette section ne modifie aucun fichier applicatif, test ou workflow. Il utilise `[skip ci]` pour éviter de reconstruire à nouveau le même candidat.

| Contrôle | État | Preuve |
|---|---|---|
| CI Windows du commit applicatif | PASS | Toutes les étapes ont réussi. |
| Installation verrouillée, TypeScript, lint et build Windows | PASS | Étapes 5, 6, 7 et 9 du job. |
| Tests Windows | PASS | 71 fichiers, 390 tests réussis, 0 échoué. |
| Construction NSIS et vérification | PASS | Setup x64 créé, 31/31 contrôles réussis. |
| Installation silencieuse | PASS | Processus NSIS terminé avec succès, puis lancement de SCPT.exe depuis le dossier d’installation isolé. |
| E2E du programme installé | PASS | 15/15, y compris la restauration après modification, puis fermeture Electron avec code 0. |
| Non-régression Phase 13 | PASS | Dix scènes, narration Piper réelle, 18 segments validés, deux déclinaisons, aperçu, trois rendus Remotion et trois exports FFmpeg. Fermeture/réouverture et contrôles de persistance réussis. |
| Reproduction décodée | PASS | Durée, dimensions et codecs identiques, audio PCM identique par SHA-256 et SSIM vidéo de 1. Les deux MP4 horizontaux ont aussi le même SHA-256 dans cette exécution. |
| Désinstallation silencieuse | PASS | Le bloc final du workflow a vérifié le code de sortie du désinstalleur et l’absence de SCPT.exe. |
| Installation interactive Windows 11 | MANUAL WINDOWS VALIDATION REQUIRED | Assistant, raccourcis, écoute et conservation des données sur le poste physique à vérifier après autorisation de diffusion. |
| Absence d’un nouvel arrêt NSIS dans ce run | PASS | L’incident 0xC0000005 du run nº 4 ne s’est pas reproduit. Sa cause reste indéterminée. |
| Sécurité des dépendances verrouillées | FAIL | L’audit de production décrit plus haut conserve 42 avis, dont 3 critiques. Le succès des tests ne résout pas ces avis. |
| Redistribution publique | BLOCKED | Les conditions et notices recensées dans l’inventaire de distribution restent à établir. |
| Gel SCPT 1.0.0 | BLOCKED | Version conservée en 1.0.0-rc.1. Aucun tag 1.0.0, aucune fusion sur main et aucun installateur public. |

### Mesures Windows du scénario logarithmes

| Mesure | Résultat |
|---|---:|
| Création, voix, sous-titres et déclinaisons | 3,5 s |
| Aperçu et capture | 0,4 s |
| Rendu 16:9 | 144,4 s |
| Rendu 9:16 | 138,4 s |
| Premier export 16:9 | 14,1 s |
| Premier export 9:16 | 14,1 s |
| Réouverture et lecture des données | 0,1 s |
| Nouveau rendu et export après réouverture | 152,5 s |
| Scénario complet, comparaison incluse | 471,6 s |

Les MP4 vérifiés durent 63 834 ms, à 30 images/s, en H.264/yuv420p avec audio AAC 48 kHz. Les dimensions sont de 1920 × 1080 et 1080 × 1920. Ces mesures concernent le runner GitHub Windows et ne représentent pas un benchmark du PC de Daniel.

| Élément temporaire du run nº 5 | SHA-256 |
|---|---|
| SCPT Setup 1.0.0-rc.1.exe | `F811E7EB30996B24C4B7A6CBD891C9DE3CED33358B741A6F2F61E7EBD907B4F0` |
| MP4 horizontal et reproduction | `e8e2d064c5162195109c0a222b8dc15e0e351355efbc24094aeec637a0248aab` |
| MP4 vertical | `26631968f7647e10ca2743d7f092a3b43984e2fe763673692f74eb93f4200775` |
| Audio horizontal décodé | `bafbd25793a05447aaf8fd0c6b85b856bf120db609a70a660f51d5e9c82b25d5` |

Les exécutables et vidéos sont restés dans le runner de contrôle. Le workflow ne publie pas ces fichiers. Le Setup n’est pas signé avec un certificat éditeur. Le rendu exige Chrome local, comme indiqué dans le guide. La validation ci-dessus établit le fonctionnement du candidat testé et ne lève pas les blocages de diffusion.

## Actualisation du candidat personnel — RC.4 (13 décembre 2026)

Voir le [rapport RC.4](phase14-rc4-ux.md). Les preuves Windows de ce candidat sont 391/391 tests, E2E 18/18, paquet 49/49, audit production PASS et reproduction Phase 13 SSIM 1. Les résultats historiques RC.1 ci-dessus restent historiques. La diffusion publique et le gel 1.0.0 demeurent BLOCKED ; MANUAL WINDOWS VALIDATION REQUIRED pour la validation interactive RC.4.

## Actualisation personnelle RC.5 — 13 décembre 2026

Voir [rapport RC.5](phase14-rc5-ux.md). Tests 393/393, E2E installé 21/21, emballage 60/60, non-régression Phase 13 PASS (SSIM 1). Validation qualitative du nouveau moteur et interaction sur le PC physique : MANUAL WINDOWS VALIDATION REQUIRED. Diffusion publique et gel 1.0.0 : BLOCKED.
