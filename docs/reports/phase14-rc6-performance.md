# RC.6 — retour terrain, rendu économique et reprise

Baseline : `deb192c03fb9ec9ca1023081eb9615e79afc444e` (RC.5).
Version candidate : 1.0.0-rc.6. La reproduction de l'arrêt physique du Lenovo 8 Go n'est pas effectuée : la cause exacte n'est pas diagnostiquée. Ne pas relancer un ordinateur instable ni neutraliser une protection thermique.

## Changements

- Remotion : parallélisme de rendu et threads vidéo limités à un, encodage séquentiel, H.264 veryfast sans B-frames pour permettre une concaténation à cadence exacte. La résolution des formats reste inchangée.
- Blocs de 20 secondes dans le temporaire de la tâche ; empreinte SHA-256 des données et paramètres de rendu, empreinte de chaque bloc, contrôle FFprobe des dimensions, du nombre d'images, du codec et de la cadence. Reprise des blocs complets lors d'une nouvelle tentative du même travail. Concaténation sans réencodage, contrôle final et suppression des checkpoints après réussite. Les blocs peuvent être supprimés par un nettoyage manuel lorsque la tâche n'est pas active.
- Export final FFmpeg : threads limités, preset veryfast, durée maximale de traitement étendue à une heure pour les machines lentes. Aucun changement de schéma SQLite ; les scènes, médias, voix et sous-titres RC.5 sont préservés.
- Sous-titres : contraste des champs et libellés, zoom horizontal et accès par segment ; formats et rendu adaptés au thème actif.
- Pas de rendu distant, de changement de résolution, d'IA V2 ni de publication publique dans ce candidat. La chaleur réelle et les durées de calcul sur le Lenovo doivent être mesurées après diagnostic.

## Contrôles

| Contrôle | État | Preuve |
|---|---|---|
| Environnement | PASS | Node 24.24.0, pnpm env:check |
| Typecheck et lint | PASS | pnpm typecheck ; pnpm lint |
| Suite Vitest | PASS | 396/396, 73 fichiers ; mécanisme ABI Node officiel |
| Reprise et corruption | PASS | test interruption, réutilisation, modification du fichier, changement de source |
| Concaténation FFmpeg | PASS | 1201 images H.264 à 30 i/s, 160×90 ; dernier bloc d'une image, contrôle FFprobe. Premier essai a détecté un défaut de cadence lié aux B-frames ; corrigé et nouvelle suite complète réussie |
| Build | PASS | pnpm build |
| Electron Linux réel | BLOCKED | lancement tenté deux fois ; serveur X indisponible, Xorg ne peut ouvrir ses sockets dans cet environnement |
| Packaging NSIS et Electron Windows | NOT RUN | CI Windows à venir |
| Non-régression intégrée Phase 13 | NOT RUN | CI Windows à venir |
| Installation et rendu sur le Lenovo | MANUAL WINDOWS VALIDATION REQUIRED | diagnostic thermique/électrique avant un rendu, sauvegarde du projet, puis essai RC.6 |
| Distribution publique | BLOCKED | obligations de redistribution restantes |
| Gel V1 | BLOCKED | RC.6 tant que les gates ne sont pas satisfaits |

L'ancien rendu RC.5 n'a pas produit de checkpoints : son avancement de 56 % n'est pas récupérable. Le projet lui-même n'est pas censé être modifié par cette mise à jour. La mesure de baisse de température, de RAM et de durée ne peut pas être déduite des seuls paramètres du moteur.
