# SCPT V2 Preview 18.7 · 2.0.0-alpha.10

## Réalisation depuis le cours

Dans « Cours en scènes », ouvrez « Comment obtenir un schéma animé ? ». La reconnaissance locale associe dix notations chiffrées aux ateliers existants et reconnaît le cycle à quatre temps. Elle contrôle les unités et les plages. Elle laisse en texte les entrées non reconnues. Les exemples figurent dans Exemples.txt. Les valeurs sont modifiables dans les limites des modèles. Les engrenages demandent une entrée de 600 tr/min et le transformateur une tension primaire de 24 V. Les nombres binaires sont limités à quatre bits. Pour le MRU, utilisez les m/s et les secondes entières. Utilisez un paragraphe par cas.

L’aperçu de scénario est silencieux. Les boutons numérotés permettent de revoir chaque étape. Avant la synthèse, la durée est une estimation. Après l’ajout au montage, générez la voix Kokoro avec minutage et appliquez les durées mesurées. Conservez une ligne de narration par étape. Les légendes dans les illustrations proviennent du modèle et des paramètres. Si vous réécrivez la narration, vérifiez que le découpage et le texte affiché correspondent toujours à vos explications. Les scènes pédagogiques précédentes qui utilisent LessonSlide suivent désormais la durée de la scène pendant le rendu.

## Vérification

- Source de construction bcc5486742faf066f816f955b905b4abf5fb13ba, exécution Windows 50750878081. TypeScript, lint et 670 tests réussis.
- Windows x64, installation de la 18.6 puis mise à jour vers la 18.7 avec une seule inscription V2. Même chemin, même répertoire de données, projet témoin rouvert.
- Electron, préparation du circuit à partir de la ligne « Loi d’Ohm : U = 18 V, R = 6 Ω ». Voix locale, deux segments de 3 799 et 4 936 ms. Sélection de la prise finale. Format horizontal validé, rendu et export MP4 par SCPT. Le test combine des actions à l’écran et l’interface interne de l’application pour la préparation du format et le lancement du rendu.
- Vidéo de 8,73 s en H.264 1920 × 1080, AAC 48 kHz. Contrôle du signal sonore, de deux images et de la somme de contrôle. Essai court sans mesure de performance sur un poste de 8 Go. Les autres situations ne sont pas toutes exportées en vidéo.
- SHA-256 installateur 8b87b9847bbec81394d139e3665418d19aee59d55c6a690b234792489c6a9dd0.
- SHA-256 MP4 644cebe7cbb406a134490749cc50ea4a69f0f4e5556ba2136d2feef8f0f5149b.
