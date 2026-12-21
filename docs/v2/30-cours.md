# SCPT V2 Preview 18.6 · 2.0.0-alpha.9

## Cours en scènes

Le bouton se trouve dans la liste des scènes sous Ateliers. Importez un DOCX, PPTX ou PDF avec du texte lisible, ou collez un cours. Séparez les unités pédagogiques par des lignes vides. Gardez les instructions d'un programme dans un même paragraphe. Un document est traité par passages (bloc Word, diapositive ou page PDF). Les passages ne sont pas fusionnés entre eux.

Le moteur local reconnaît des rubriques françaises et garde l'ordre du texte. L’option de lecture abrégée affiche la première phrase de certains paragraphes tout en conservant la suite dans la narration. Les animations sont proposées lorsqu'une structure est reconnue. Les programmes utilisent l'interpréteur restreint existant. Les calculs pris en charge, y compris les équations linéaires à coefficients entiers, peuvent produire une explication calculée. Relisez toujours le résultat et les unités. Le débit donne une durée indicative.

Avant l'ajout, vérifiez chaque scène, modifiez son titre, son texte ou sa narration, réorganisez les scènes et consultez la source. Désactivez l'animation pour modifier le texte à l'écran. Les scènes sont enregistrées une par une à la fin du montage. En cas d'interruption, les scènes déjà créées restent dans le projet. Les propositions non ajoutées sont temporaires.

## Limites

- Au plus 16 Mio par fichier, 30 passages, 60 000 caractères et 30 scènes par lot. La lecture directe porte sur le texte. Les images et l'OCR restent dans l'import individuel.
- Synthèse vocale, rendu et export MP4 restent des opérations séparées.
- Les blocs de code compatibles acceptent au plus sept lignes de 32 caractères. Une affectation ou un affichage par ligne. Aucune exécution système.
- Le fichier HTML d'essai utilise le même découpage sur texte. Il ne sauvegarde pas les projets.

## Résultats

Source de construction f431811b1249b7a6810bc7d9a5e875246a3f3690, exécution Windows 50746836454.
Compilation TypeScript, lint et 651 tests réussis. Mise à jour 18.5 vers 18.6, une installation V2 et réouverture du projet témoin. Essais Electron en 1280 × 720, import direct des deux premiers blocs Word puis ajout de six scènes depuis le texte. Vérification Java 18 × 12, titre modifié, narration et sources relus dans le projet. Les tests d'import précédents DOCX, PPTX et PDF passent. Le nouvel assistant n'a pas fait l'objet d'un test complet de chaque format jusqu'au MP4, ni d'un essai sur un PC de 8 Go.

SHA-256 de l'installateur a457d2253ff2f45eca742f3eecf1252493763a88d6e7aadfaed799325e044032.
