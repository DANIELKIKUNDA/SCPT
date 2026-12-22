# Clôture fonctionnelle de la phase 16 et plan V2

La référence figée de la phase 16 est [0f64919](https://github.com/DANIELKIKUNDA/SCPT/commit/0f649190c4bda00eafc839ea4c2192f98ed55f22). Le [contrôle Windows](https://github.com/DANIELKIKUNDA/SCPT/actions/runs/50594140864) a validé le typage, le lint, 542 tests, le paquet Windows x64, l’installation utilisateur, le parcours Electron et la désinstallation. Les contrôles de saisie vérifient la conservation du texte initial lors de l’ajout d’un extrait et après réouverture.

Le périmètre comprend les imports locaux Word, PDF et PowerPoint, les images et tableaux, les sources, le mode de résolution guidée et son tableau progressif, ainsi que les huit modèles MRU, question, comparaison, synthèse, équation, graphique, optique et solide. Les guides 11 à 18 détaillent l’utilisation et les limites.

La validation Windows utilise un profil temporaire sans données OCR françaises. Restent à vérifier sur le poste physique de 8 Go, le rendement d’un export long avec audio et la reconnaissance des photos de classe avec le module français. Le test automatique ne mesure ni le naturel de la voix ni l’utilisabilité de toutes les mises en page. La préversion reste destinée aux essais personnels. Aucune autorisation de diffusion publique du logiciel n’est déduite de ce contrôle.

## Plan regroupé en vingt phases

La V1 demeure sur sa ligne de livraison. La V2 se développe sur development/v2. Les réalisations anticipées de la phase 16 sont à réutiliser.

| Phase | Périmètre |
|---|---|
| 15 | Fondations de l’assistance hybride |
| 16 | Importation et premiers modèles pédagogiques |
| 17 | Analyse pédagogique, découpage, scénario, validation par l’enseignant et création de scènes |
| 18 | Moteur scientifique, illustrations, animations 2D et 3D, mise en scène, bibliothèque de modèles |
| 19 | Narration, alignement audiovisuel, montage et déclinaisons multiformats |
| 20 | Contrôle qualité, performances, évaluation sur documents réels, licences, certification et livraison |

Le critère de bout en bout est une première vidéo exploitable en 15 à 20 minutes, vérification humaine comprise. Mesurer séparément la préparation et l’export sur le matériel réel avec des documents de mathématiques, sciences, université et formation technique. Ce critère reste à démontrer.

État de la phase 20 : [bilan au 22 décembre 2026](../phase20-validation.md).
