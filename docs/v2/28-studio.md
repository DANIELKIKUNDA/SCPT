# SCPT V2 Preview 18.4 · 2.0.0-alpha.7

## Parcours enseignant

L’accueil puise dans le catalogue de 21 ateliers. Le curseur permet de parcourir une scène avant de créer un projet. Le choix d'un modèle préremplit le titre, le type et l'objectif. La validation du projet ouvre l'atelier sans enregistrer de scène tant que l'utilisateur n'a pas cliqué sur « Ajouter une scène ». Un projet vierge permet de choisir une composition libre ou un atelier.

Dans les réglages de l'atelier, « Habillage et animation » propose la signature, le titre, l'accent, l'animation rythmée et la question hors programmation. Les extraits de programmation conservent la console. Le minutage mesuré de la voix est conservé quand seul l'habillage change. La narration est distincte des textes à l'écran.

## Persistance

Les préférences locales scpt:topic et scpt:signature mémorisent le dernier atelier choisi sur l'accueil et la signature explicitement enregistrée. Les scènes utilisent le marqueur SCPT-LAB/1 avec un champ look facultatif validé. Les anciennes scènes conservent leur présentation. Éviter de réenregistrer les nouveaux projets avec une version antérieure.

## Contrôles de livraison

- Source de validation Windows f41bb4d3fb18ffcac43708f0ed0386718ce2afcb. Exécution 50729851466. TypeScript, lint et 635 tests réussis.
- Windows x64, installation 2.0.0-alpha.6 puis mise à jour 2.0.0-alpha.7. Une seule inscription V2, même exécutable et répertoire de données, projet témoin rouvert. Test de désinstallation en environnement éphémère.
- Electron en 1280 × 720, démarrage libre et guidé, titre modifié puis relu, imports DOCX/PPTX/PDF, voix locale et minutage de huit ateliers.
- Remotion 50729851355, 21 images dans chacun des trois formats. Les assertions contrôlent les dimensions et la présence de contenu.
- SHA-256 de l'installateur 8b0e0921c5940f0f51e302b39301c516c06b125c98475b4f839d547b214012a0.

## Limites

Les modèles restent prédéfinis et les paramètres dépendent de chaque sujet. Les trois langages utilisent un interpréteur pédagogique limité. Les essais ne couvrent ni le poste personnel de 8 Go, ni un export long complet, ni une migration depuis V1. La démonstration MP4 est assemblée séparément avec le moteur graphique du projet et l'audio du test Windows.
