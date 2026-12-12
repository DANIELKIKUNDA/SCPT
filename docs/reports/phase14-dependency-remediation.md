# Phase 14 — corrections des dépendances du candidat RC.2

Les mises à jour sont limitées à la sécurité, à la compatibilité des outils de
construction et aux notices. Aucune fonction SCPT V2 n'est activée. La liste
exacte des versions et dépendances transitives est fixée par `pnpm-lock.yaml`.

| Contrôle | État | Résultat du 12 décembre 2026 |
|---|---|---|
| Audit npm de production | PASS | 393 dépendances comptées, 0 alerte. La RC.1 conservait 42 avis, dont 3 critiques. |
| Audit npm complet | FAIL | 944 dépendances comptées : 1 avis modéré, 0 élevé, 0 critique. Le relevé complet avant correction comptait 200 avis. |
| Analyse de tous les binaires natifs par un scanner CVE dédié | NOT RUN | L'audit npm n'analyse pas le code embarqué de FFmpeg, Piper, Chromium ou des DLL. Il ne constitue pas une certification globale de sécurité. |

Les [résultats structurés](phase14-rc2-security.json) conservent métadonnées,
empreintes des relevés bruts, identifiant et chemins de la seule alerte restante.
Il s'agit de [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g),
`glob@7.2.3`, via `electron-winstaller → temp → rimraf` dans le module Squirrel
d'Electron Builder. SCPT construit NSIS et n'utilise pas Squirrel. Ce graphe est
un outil de développement, pas une dépendance de production. L'avis concerne
les motifs d'exclusion absolus lorsque le dossier contient des accolades.
L'avis n'est ni masqué ni déclaré corrigé. Remplacer globalement glob 7 par une
version 14 modifierait son API à callbacks ; ce remplacement n'a pas été imposé.

## Changements vérifiables

- Electron 45.7.0 et Builder 26.18.0 ; Vite 7.3.8, electron-vite 6.0.0,
  Vitest 4.1.12. Le module Squirrel est explicitement aligné avec Builder,
  car sa résolution automatique conservait une seconde chaîne Builder 25.
- Remotion 4.0.549 pour tous ses composants, KaTeX 0.19.1 également dans
  react-katex, correctifs de sharp, file-type, music-metadata et Zod.
- Resolver de formulaires compatible avec Zod 4 et React Hook Form associé.
- Overrides ciblés pour esbuild, tar, minimatch et ASAR. Les API employées par
  la construction doivent aussi passer le packaging Windows, distinct des
  contrôles TypeScript et Vitest locaux.
- SQLite 13.2.0 utilise Node-API 10 : le postinstall ouvre réellement une base
  dans Node 24 et Electron, puis alimente les caches versionnés existants.
  Les commandes pretest/predev/postdev/prepackage/postpackage sont conservées.
- Remotion reçoit son dossier natif décompressé par l'option publique
  `binariesDirectory`. Le code ne modifie plus ses objets CommonJS internes.
- FFprobe provient du compositeur Remotion épinglé ; le paquet ffprobe-static
  et son binaire Zeranoe 4.0.2 sont retirés. FFmpeg d'export reste local.
- Un test encode réellement une onde audio puis vérifie durée, codec et
  fréquence avec les deux exécutables natifs. Aucun double de moteur n'y est utilisé.

## Reproduction

Utiliser Node 24.x à partir de 24.15.0 et pnpm 9.15.9. Exécuter `pnpm install --frozen-lockfile`,
puis les commandes canoniques décrites dans le README. `pnpm licenses:generate`
produit l'inventaire local. Le packaging génère cet inventaire sur Windows et
vérifie version, plateforme, empreinte du lockfile, notices et ressources Piper.
La CI exige également un audit de production sans alerte.

Les droits de distribution et les contrôles physiques Windows restent décrits
dans le rapport de certification. Une suite réussie ne les remplace pas.

Le 12 décembre, la récupération dans un dossier neuf des en-têtes de Node
24.23.0 avec node-gyp 13.2.0 a réussi, y compris la vérification SHA-256.
Le verrouillage de cet outil corrige le défaut découvert par le run Windows nº 6.
