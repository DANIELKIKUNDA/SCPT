# SCPT V2 Preview 18.12 · 2.0.0-alpha.15

Dans Narration, choisissez une voix Kokoro et le texte complet des scènes. Le sélecteur Rythme du minutage conserve le comportement original par défaut. Pour générer une prise pédagogique, choisissez Classe ou Révision puis Générer avec minutage par scène. Vérifiez les repères et adaptez les durées. Le remplacement des transitions par un fondu de sortie est facultatif.

Le rythme Classe ajoute 2,5 s après les questions et Révision 0,85 s. Les pauses intermédiaires et de fin de scène sont distinguées. Les nouveaux modes développent les unités usuelles et adoucissent les bords de chaque segment sur 5 ms sans réécrire le cache audio. Les frontières des scènes sont arrondies sur la durée cumulée à 30 images par seconde. Les anciens points de reprise de rendu ne sont pas réutilisés avec ce changement de chronologie.

## Validation Windows x64

GitHub Actions 50805217928, révision 9c0da4e7bb8fc597306245beb99376f21176d2ad. Compilation, lint, 701 tests, mise à jour de la 18.11 avec une seule inscription V2 et réouverture du projet. Rendu de six scènes avec cinq repères d’exercice et fondus de 300 ms. Film H.264 1920 × 1080, 30 i/s, 55,97 s, AAC 48 kHz. Échantillonnage visuel et mesure audio au seuil de −48 dB. Silences de 2,624 s et 2,619 s avant la formule et la synthèse, en incluant les silences propres à la voix. La durée cumulée des scènes est de 55,969 s. Les rendus longs sur PC de 8 Go restent à vérifier.

SHA-256 de l’installateur

e7bcb76ee2be8ce2c24bf1811b457ce3df1b048722de4bbbbf200624187f93a2

SHA-256 du film

6b6c4cbdfb30272dded2a5dc09f80b5c3b964f60a20d45e0a2a7639d659806a6