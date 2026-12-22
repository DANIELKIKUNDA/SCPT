# SCPT V2 Preview · Phase 20

État au 22 décembre 2026 · version 2.0.0-alpha.22 · usage personnel

| Volet | État |
|---|---|
| 20.1 Profil 8 Go | Contrôlé sous Windows x64 |
| 20.2 Contrôle qualité | Contrôlé sous Linux, exécution Windows à lancer |
| Sécurité des dépendances | Aucune vulnérabilité connue en production |
| Essai sur un ordinateur physique de 8 Go | À faire |
| Essai sur des cours réels, chronométré | À faire |
| Diffusion publique | Bloquée |

**La phase 20 n’est pas close.** Elle le sera après l’exécution Windows de la 20.2 et les deux essais réels. La diffusion publique est une décision séparée.

## 20.1 · Mesures Windows

[Exécution 50976339545](https://github.com/DANIELKIKUNDA/SCPT/actions/runs/50976339545), révision 9a237f1, version 2.0.0-alpha.21. 737 tests réussis, mise à jour depuis la phase 19 et projet rouvert.

| Mesure | Résultat |
|---|---|
| Limite de mémoire imposée à l’ensemble des processus | 4 096 Mio |
| Pic de l’ensemble des processus (mémoire engagée) | 1 033 Mio |
| Pic d’un seul processus | 478 Mio |
| Reprise après interruption à 56 % | 23 blocs réutilisés sur 39 |
| Film | 389,6 s, H.264 1920 × 1080, 30 images/s, AAC 48 kHz |

La machine du test possède 16 379 Mio de mémoire. La limite de 4 Gio porte sur l’application et ses processus. Elle ne reproduit ni un processeur lent, ni la chaleur, ni un disque presque plein. Elle ne remplace pas l’essai sur un vrai poste de 8 Go.

## 20.2 · Contrôle qualité

Voir [le guide](v2/37-controle-qualite.md).

- 821 tests réussis sous Linux, avec Node 22 et FFmpeg du système. Typage et lint sans erreur.
- 28 cas de défaut introduits un par un, tous détectés.
- Aucune fausse alerte « À corriger » ou « À vérifier » sur les 24 ateliers, aux réglages par défaut et aux limites, ni sur six cours de référence en électricité, mécanique, mathématiques, programmation, français et histoire. Ces cours sont synthétiques.
- Parcours complet dans l’application Electron sous Linux : constats, ouverture de la scène, relecture, validation, rapport, sauvegarde et restauration.
- Le scénario Windows contrôle aussi le cours de 25 scènes avant son rendu.

## Sécurité et licences

`semver` 7.5.3, utilisé par Remotion Studio, passe à 7.8.6 pour corriger GHSA-rfgr-cjwv-66j6. `pnpm audit --prod` ne signale plus de vulnérabilité.

L’inventaire local compte 330 paquets, dont 14 à examiner. Il a été établi sous Linux. L’inventaire Windows est produit avec l’installateur. Les blocages décrits dans [distribution-v1.md](distribution-v1.md) restent ouverts : réponse de Remotion, sources correspondantes de FFmpeg, eSpeak NG et Piper, chaîne native Kokoro, provenance de l’icône. L’installateur n’est pas signé numériquement.

## Essais à faire par Daniel

1. **Ordinateur de 8 Go** : installer la 20.2, produire un cours d’au moins cinq minutes, interrompre le rendu puis le relancer. Noter la durée, les ralentissements et tout message d’erreur.
2. **Cours réels** : un cours de mathématiques, un de sciences, un de niveau universitaire et un de formation technique. Pour chacun, noter le temps de préparation, le temps d’export, les corrections nécessaires et les fausses alertes du contrôle qualité.

L’objectif de 15 à 20 minutes pour une première vidéo reste à démontrer.
