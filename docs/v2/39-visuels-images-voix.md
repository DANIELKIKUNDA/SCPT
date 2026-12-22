# SCPT V2 Preview 20.3 · Visuels, images, voix naturelles et robot

État au 22 décembre 2026 · version 2.0.0-alpha.23.

## Un chapitre entier
- « Cours en scènes » accepte 80 passages, 80 scènes et 150 000 caractères.
- Un bloc écrit dans la forme d’un modèle devient un schéma animé. Une notion citée en prose (mitose, méiose, atome, fonction) ajoute un seul schéma, signalé pour relecture.
- « Mon parcours › Créer la vidéo » enchaîne voix, minutage, sous-titres, format, rendu et MP4, en horizontal ou en vertical. Les étapes à jour sont reprises. Le rendu reste découpé en blocs.

## Visuels par matière
Seize modèles : courbe, logarithme, second degré, QCM d’examen, SQL, modèle de données, classes, séquence, étapes, tableur, journal comptable, mitose, méiose, dosage, atome, chronologie. Les valeurs viennent du texte. Le dessin refuse une donnée incohérente. Un QCM sans réponse écrite reste sans réponse.

## Images
- Wikimedia Commons : seules les licences CC0, domaine public, CC BY et CC BY-SA sont proposées. L’auteur et la licence restent sous l’image. Seuls les mots de la recherche partent sur Internet.
- IA : FLUX.1 schnell sur Cloudflare Workers AI, avec le compte gratuit de l’enseignant. Le jeton est chiffré par Windows. Une autorisation est demandée au premier envoi de chaque ouverture. La mention « Illustration créée par IA » reste sous l’image. Une image IA ne remplace pas un schéma exact.
- Limite : la fenêtre a été essayée avec des réponses simulées. Un essai avec Internet et un vrai compte reste à faire.

## Voix
- Estelle et Fabien (Pocket TTS, Kyutai, CC BY 4.0) s’ajoutent à Kokoro. Provenance et empreintes : `resources/kokoro/POCKET-SOURCES.md`.
- « Créer ma voix » enregistre 8 à 45 secondes, contrôle le niveau, le bruit et la saturation, puis garde le fichier dans le dossier privé de l’application.
- Le micro n’est autorisé que pendant cet enregistrement. Toutes les autres permissions du navigateur intégré sont refusées. Avant cette version, Electron les acceptait par défaut.

## Robot
`node scripts/robot-parcours.cjs` active les commandes sans risque de chaque fenêtre et relève erreurs, débordements, textes coupés ou trop petits, contrastes faibles, commandes sans nom ou recouvertes. Il n’active ni suppression, ni export, ni long calcul. Il ne juge ni la beauté ni l’exactitude d’un cours.

Premier passage : 69 défauts distincts, 265 écrans, 249 commandes. Corrigés notamment : boutons principaux invisibles au survol hors de l’éditeur, projet impossible à rouvrir après un rechargement, contrastes et textes trop petits. Reste signalé : le bouton plein écran du lecteur Remotion.

## Version 2.0.0-alpha.24
- Les fractions et les racines écrites sur une ligne (`(−b ± √Δ) / 2a`, `3/4`) sont dessinées avec une vraie barre dans les textes, les cartons, les modèles, les ateliers et les visuels. Les unités (`km/h`), les dates et les années scolaires restent sur la ligne.
- Second degré : x₁ et x₂ réunis devant la même fraction, puis valeurs remplacées, puis ensemble des solutions en valeurs exactes.
- Voix naturelles : apostrophes courbes, guillemets et points-virgules sont adaptés avant la lecture. Le modèle bégayait sur ces signes.
- Mise à jour automatique (`src/main/update/updater.ts`) : recherche à l’ouverture puis toutes les quatre heures, téléchargement des seuls blocs modifiés, bandeau « Mettre à jour ». Au-delà de 90 Mo, un accord est demandé. Aucune installation pendant une voix ou un rendu. Les versions viennent des publications GitHub du dépôt : un brouillon n’est pas visible.
- `scripts/update-check.cjs` installe réellement la version suivante sous Windows et vérifie la réouverture et la conservation d’un projet.
