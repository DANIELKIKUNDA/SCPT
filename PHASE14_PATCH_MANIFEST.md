# Phase 14 — manifeste du candidat SCPT 1.0.0-rc.2

**Base fonctionnelle** `5eb98e4d081e19514ea1142a22ecffefe343418e`. **Base de travail** `7c65170ab4bf84174e66082d03450e75cccd2ea7`. Les deux commits ont le même arbre Git. Pour obtenir la liste exacte des fichiers, exécuter `git diff --name-status 5eb98e4 HEAD` sur la branche de la Phase 14.

| Chantier | Fichiers et changement vérifiable |
|---|---|
| Contrôles de construction | `package.json`, `.npmrc`, les deux tsconfig, `scripts/postinstall.mjs` et `swap-sqlite-binary.mjs`. TypeScript visite les deux projets. Le script conserve le binaire de Node hors du répertoire régénéré, rétablit l’ABI et signale les échecs. |
| Windows et rendu | `scripts/package-windows.mjs`, `verify-windows-package.mjs`, adaptateur Remotion, coordinateur et workflow CI. Composition compilée au packaging, résolution des exécutables décompressés et vérification des ressources effectivement livrées. |
| Frontière Electron | `src/main/index.ts`, `security/csp.ts`, `ipc/handlers.ts` et ses tests. Fenêtre principale authentifiée pour les appels IPC, navigation restreinte et menu Édition français avec les commandes de texte. |
| Médias et chemins | Import et remplacement par le dialogue natif, détection du format sur la copie locale, lecture de l’empreinte en flux. Modifications de la médiathèque, du contrat partagé, du protocole de prévisualisation et de la validation du dossier projet. |
| Sauvegardes | `src/main/reliability/project-backup.ts` contrôle l’identité et l’inventaire du snapshot. `src/renderer/src/stores/save-editor.ts` sérialise sauvegardes automatiques et manuelles. Le gestionnaire de fiabilité contrôle le point avant fermeture, conserve le verrou en cas de refus et empêche la réécriture des anciennes scènes après restauration. |
| Interface | Accueil, éditeur, styles, messages de rendu et d’export, état du service local, présentation du sélecteur des médias et affichage des erreurs. |
| Exemple | `src/main/examples/logarithmes.json`, générateur SQLite et test de réouverture. Un bouton crée une copie éditable. Le harnais Phase 13 utilise la même définition. |
| Reprise des exports | Le coordinateur FFmpeg est réactivé à la réouverture, y compris sans tâche interrompue, pour accepter un nouvel export. Un test protège ce scénario. |
| Preuves | Parcours Electron étendu à la sélection d’une image et à l’exemple. Sélecteur natif automatisé au niveau de la boîte système. Le scénario de production accepte aussi un exécutable installé. Le test de restauration réouvre le projet modifié. `scripts/compare-phase13-exports.cjs` vérifie les deux exports horizontaux après décodage audio et vidéo. |
| Documentation | README, guide d’utilisation et de récupération, inventaire de distribution et rapport de certification. |

Le lockfile de la RC.1 était identifiable par SHA-256 `886f7d8a54c470f5f207a9325d9e020bbb59b5cab50b923e6794dcdb1d9d9305`. Les changements ne modifient ni le schéma des projets ni le format du manifeste. Le répertoire `dist/`, les journaux de travail et les exécutables générés sont exclus du commit. Le spike Playwright historique est conservé dans le dépôt et exclu du paquet Windows.

## Révision RC.1 vérifiée

Le commit `0ba4307ca1eaef86494bb6ad964b7e0df904e5df` contient les corrections applicatives testées par le [run Windows nº 5](https://github.com/DANIELKIKUNDA/SCPT/actions/runs/48716948758), terminé avec succès. Il réussit 390 tests, 15 contrôles Electron installés et le scénario audiovisuel complet. Le commit suivant ne met à jour que ce manifeste et le rapport avec les résultats, sans modifier le candidat testé. La V1 reste RC et son gel public est bloqué pour les raisons consignées dans le rapport.

## Révision RC.2 — sécurité et notices

Départ de cette révision : `212b663d33710ea3bf76e19e62dffdbbe5393b20`.
Lockfile initial RC.2 SHA-256 : `b3315bcf0f18e4a788a24aec97e486aa96cb7c41f02ea602c6ac4bdb1460e19f`.

- `package.json`, lockfile et scripts SQLite : versions corrigées, caches liés aux
  versions de runtime et vérification Node-API dans les deux processus.
- Adaptateurs Remotion et FFprobe : option publique du dossier natif, retrait du
  binaire FFprobe 2018. Test natif audio ajouté sans supprimer aucun test.
- `resources/legal`, générateur d'avis tiers et vérificateur Windows : provenance,
  licences natives, inventaire des paquets et contrôle des empreintes dans le paquet.
- Workflow CI : environnement et audit de production ajoutés aux contrôles existants.
- Guide, inventaire de distribution, demande Remotion préparée et rapports RC.2 :
  preuves locales et limites de la certification, distinctes des résultats RC.1.

Aucun schéma SQLite ni format de projet ne change. Les 391 tests locaux et les
15 E2E Electron réussissent. Les contrôles Windows de la RC.2 et leurs éventuelles
corrections sont consignés dans le rapport final. Aucun fichier de cache, de
journal, de node_modules ou de build n'entre dans cette révision.

### Correction d'installation du 12 décembre

Le run Windows nº 6 a échoué avant les tests sur une installation sans cache.
Le verrouillage de node-gyp 13.2.0 permet l'utilisation de tar 8 sans revenir
à une version vulnérable. Node 24.15.0 minimum dans la branche 24.x pour la
construction. Nouvelle empreinte SHA-256 du lockfile `6d249e49a2431d62482c5e7980964ce07104316fd9e26a518ab460771b3e2811`.

### Paquet français et restauration

Le paquet exclut le modèle arabe libtashkeel, sans toucher au fichier source.
Le vérificateur exige son absence, puis vérifie les cinq exécutables et DLL
Piper conservés. Les notices ajoutées couvrent Drizzle, Victory et ses
bibliothèques D3, esbuild Windows, les avis libvips et les textes types SPDX.
Le contrôle Electron compare le titre de la courbe connu avant modification,
la valeur modifiée, puis le titre rétabli après fermeture et réouverture.
Le rapport de distribution indique la source de marque et le statut de la
demande de clarification Remotion envoyée avec autorisation.

### Commit applicatif RC.2 vérifié sous Windows

`d537bbf2546a88f44d177d8671058a239d1e241d` — [run 8](https://github.com/DANIELKIKUNDA/SCPT/actions/runs/48936498008), 391/391 tests, NSIS 44/44, 15/15 E2E installés et Phase 13 réussie. Le fichier [phase14-windows-rc2.json](docs/reports/phase14-windows-rc2.json) contient les empreintes. Le dernier commit documentaire est identifiable par `git log -1 --format=%H -- docs/reports/phase14-windows-rc2.json`. La version publique 1.0.0 reste bloquée.
