# RC.6 — retour terrain, rendu économique et reprise

Baseline : `deb192c03fb9ec9ca1023081eb9615e79afc444e` (RC.5).
Version candidate : 1.0.0-rc.6. La reproduction de l'arrêt physique du Lenovo 8 Go n'est pas effectuée : la cause exacte n'est pas diagnostiquée. Ne pas relancer un ordinateur instable ni neutraliser une protection thermique.

## Changements

- Remotion : parallélisme de rendu et threads vidéo limités à un, encodage séquentiel, H.264 veryfast en BT.709 plage limitée sans B-frames pour permettre une concaténation à cadence exacte. La résolution des formats reste inchangée.
- Blocs de 20 secondes dans le temporaire de la tâche ; empreinte SHA-256 des données et paramètres de rendu, empreinte de chaque bloc, contrôle FFprobe des dimensions, du nombre d'images, du codec et de la cadence. Reprise des blocs complets lors d'une nouvelle tentative du même travail. Concaténation sans réencodage, contrôle final et suppression des checkpoints après réussite. Les blocs peuvent être supprimés par un nettoyage manuel lorsque la tâche n'est pas active.
- Export final FFmpeg : threads limités, preset veryfast, durée maximale de traitement étendue à une heure pour les machines lentes. Aucun changement de schéma SQLite ; les scènes, médias, voix et sous-titres RC.5 sont préservés.
- Sous-titres : contraste des champs et libellés, zoom horizontal et accès par segment ; formats et rendu adaptés au thème actif.
- Pas de rendu distant, de changement de résolution, d'IA V2 ni de publication publique dans ce candidat. La chaleur réelle et les durées de calcul sur le Lenovo doivent être mesurées après diagnostic.

## Contrôles

| Contrôle | État | Preuve |
|---|---|---|
| Environnement | PASS | Node 24.24.0, pnpm env:check |
| Typecheck et lint | PASS | pnpm typecheck ; pnpm lint |
| Suite Vitest | PASS | 397/397, 73 fichiers ; mécanisme ABI Node officiel |
| Reprise et corruption | PASS | test interruption, réutilisation, modification du fichier, changement de source |
| Concaténation FFmpeg | PASS | 1201 images H.264 à 30 i/s, 160×90 ; dernier bloc d'une image, contrôle FFprobe. Premier essai a détecté un défaut de cadence lié aux B-frames ; corrigé et nouvelle suite complète réussie |
| Build | PASS | pnpm build |
| Electron Linux réel | BLOCKED | lancement tenté deux fois ; serveur X indisponible, Xorg ne peut ouvrir ses sockets dans cet environnement |
| Packaging NSIS et Electron Windows | PASS | seconde CI, 60/60 et robot Electron installé 22/22 |
| Non-régression intégrée Phase 13 | PASS | seconde CI, 16:9 et 9:16, export, réouverture, reproductibilité SSIM 1 |
| Installation et rendu sur le Lenovo | MANUAL WINDOWS VALIDATION REQUIRED | diagnostic thermique/électrique avant un rendu, sauvegarde du projet, puis essai RC.6 |
| Distribution publique | BLOCKED | obligations de redistribution restantes |
| Gel V1 | BLOCKED | RC.6 tant que les gates ne sont pas satisfaits |

L'ancien rendu RC.5 n'a pas produit de checkpoints : son avancement de 56 % n'est pas récupérable. Le projet lui-même n'est pas censé être modifié par cette mise à jour. La mesure de baisse de température, de RAM et de durée ne peut pas être déduite des seuls paramètres du moteur.

## Première CI Windows (candidat initial)

[Run 49129503854](https://github.com/DANIELKIKUNDA/SCPT/actions/runs/49129503854), commit `d2d9d556a36a98b547764a07c17a26cde4c8828a` : packaging NSIS 60/60 PASS, robot Electron installé PASS (y compris contraste et zoom), Phase 13 FAIL au contrôle d'un bloc. La reproduction locale avec les images JPEG et le FFmpeg natif de Remotion a montré `yuvj420p` (plage complète) malgré la demande yuv420p ; le profil BT.709 avec conversion de plage donne `yuv420p`, 30 images et cadence 30/1. Correction à la source, nouveau test natif ; aucune diminution des critères. Le premier EXE n'a pas été publié.

Micro-essai synthétique de 3 s en 720p dans Work (encodeur seul) : medium automatique, 364324 KiB pic RSS et 3,76 s CPU ; veryfast 1 thread sans B-frames, 107036 KiB et 0,80 s CPU. Ce n'est ni une mesure du projet MRU ni un test thermique sur son PC.

## Seconde CI Windows

[Run 49130770597](https://github.com/DANIELKIKUNDA/SCPT/actions/runs/49130770597), commit applicatif `667fdf74997a3f4725c01991d758a24c97ad34e9` : PASS, installation dépendances verrouillées, audit production, typecheck, lint, tests 397/397, build, packaging 60/60, robot installé 22/22, installation/désinstallation silencieuses PASS. Prototype Phase 13 : rendus 16:9 (210,8 s) et 9:16 (198,8 s), réouverture et reproduction (208,6 s), SSIM décodé 1, audio identique. SHA-256 du Setup produit par le runner : `b30ba233a0245c8ccb6a14ccbed0b16c4316fe7ac28b8e6a38e0e4133f771f46`.

Second micro-essai local sur 90 images JPEG 720p avec le FFmpeg natif de Remotion : medium automatique 347656 KiB pic RSS (3,88 s CPU), profil BT.709 économique 94000 KiB (1,10 s CPU). Pas un benchmark complet ni un résultat thermique.

## Livraison personnelle vérifiée

Deux transferts monolithiques ont expiré. Le [job de transfert 49133227678](https://github.com/DANIELKIKUNDA/SCPT/actions/runs/49133227678) a fractionné les octets chiffrés existants en dix parties, sans reconstruction. SHA-256 du fichier chiffré réassemblé : `292dcdf129219448edebac73bffabc7c5baa8f59d97802c56b1206772e850886`. Déchiffrement authentifié et comparaison du SHA-256 de l'EXE au runner : PASS. Taille 497043564 octets. Enregistrement privé vérifié dans la bibliothèque de Daniel. Le canal personnel est actualisé uniquement après ce contrôle. La publication publique et le gel restent bloqués par les obligations de redistribution et la validation physique.
