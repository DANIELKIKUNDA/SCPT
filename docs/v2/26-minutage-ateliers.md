# SCPT V2 Preview · Phase 18.2 · Synchronisation par étapes

Version personnelle Windows x64 2.0.0-alpha.5 · 20 décembre 2026

## Ce qui change

Les quinze ateliers proposent un texte réparti en étapes. Les réglages et les calculs alimentent le texte proposé. Une correction de l’enseignant est conservée tant qu’il ne confirme pas le recalcul. Les repères de la voix Kokoro, pauses comprises, pilotent la progression de l’animation dans les scènes reconnues. Ils sont enregistrés avec la scène. Cette méthode associe des étapes et des lignes de texte. Elle ne fait pas de reconnaissance de mots dans un fichier audio importé.

Le moteur pédagogique à essence indique les états des soupapes, la bielle et les angles du vilebrequin et de l’arbre à cames. Les temps ont des durées de présentation différentes pour suivre l’explication orale. La cinématique représentée ne permet pas de déduire un régime réel.

## Validation

- [Essai Windows installé](https://github.com/DANIELKIKUNDA/SCPT/actions/runs/50678747753) · 613 tests réussis. Mise à jour depuis la version alpha.4, même inscription NSIS et même chemin. Un projet préexistant a été rouvert. L’essai vocal a généré une prise Kokoro en français avec deux scènes et neuf étapes puis a relu les repères enregistrés dans le projet.
- [Rendu de contrôle Remotion](https://github.com/DANIELKIKUNDA/SCPT/actions/runs/50677530789) · 45 images, une par modèle et par format, avec des durées synthétiques. Les contrôles automatiques portent sur la résolution, le nombre d’images prévu et la présence du dessin. Ils ne garantissent pas la lisibilité de chaque texte personnalisé.
- Sur les quinze modèles, 375 répartitions simulées et 4 950 positions ont été vérifiées autour des changements d’étape.
- Prise réelle obtenue en test sous Windows, en millisecondes. Admission 6 671, compression 5 844, détente 7 138 et échappement 6 026. Saisie Java 3 909, puis instructions de 1 525, 1 697, 2 449 et 2 143. Total 37 402.
- Le MP4 fourni a été assemblé séparément avec le moteur de dessin des ateliers, les mesures, la prise issue du logiciel et FFmpeg. Contrôle du décodage, du niveau sonore par segment et de la durée des pistes. Vidéo H.264 1280 × 720 à 25 images/s, son AAC. La différence de durée de 38 ms est inférieure à une image.

## Limites

La lecture dans l’atelier montre l’animation. L’écoute de la prise s’effectue dans Narration. Après une modification ou un changement de prise, refaire le minutage et vérifier le résultat. L’export de bout en bout par l’interface Windows avec voix, la fluidité sur 8 Go, la prononciation de toutes les variables et les longues vidéos restent à valider. L’interpréteur de programmation couvre des extraits simples. La refonte globale du studio, les modèles mécaniques détaillés et les mouvements de caméra avancés restent ouverts.

SHA-256 de l’installateur extrait · `6367524f1ac3b7ef145f5070d2f8d7181ccc50cb2ee3cf10c71984c7962bc13c`
