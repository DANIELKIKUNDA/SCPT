# SCPT V2 Preview 20.2 · Contrôle qualité

Dans l’éditeur, cliquez sur **Contrôle qualité**, à côté de Mon parcours. SCPT enregistre le montage, relit le cours sur l’ordinateur et classe les constats en trois niveaux.

| Niveau | Effet |
|---|---|
| À corriger | Empêche la validation du cours |
| À vérifier | L’enseignant décide |
| Conseils | Amélioration possible |

Le bouton **Ouvrir** mène à la scène ou à l’outil concerné.

## Contrôles automatiques

- **Contenu** : montage ou scène vide, animation illisible, écran répété, titre absent, cours de cinq scènes ou plus sans question ou sans synthèse.
- **Sciences** : calculs numériques écrits à l’écran ou dans la narration, valeurs lues par la voix mais absentes de l’animation.
- **Lisibilité** : écran de plus de 320 caractères ou 10 lignes, contraste inférieur à 3 pour 1, image de moins de 1 280 pixels de large.
- **Voix** : prise finale absente ou ancienne, écart de plus d’une seconde avec les scènes, débit supérieur à 200 mots par minute, long silence, scène sans narration.
- **Sous-titres** : absents, à resynchroniser, superposés, plus de 21 caractères par seconde, placés après la fin du film.
- **Droits** : média introuvable, interdit ou d’origine inconnue, lorsqu’une scène l’utilise.

## Relecture et validation

L’enseignant confirme cinq points : exactitude, niveau, image, voix et droits. Il indique son nom, puis valide. **Enregistrer le rapport** crée une page HTML à imprimer ou à joindre au cours.

La validation est liée à une empreinte du contenu. Une modification du texte, des durées, des fonds, des médias utilisés, de la voix finale ou des sous-titres demande une nouvelle relecture. Elle est enregistrée dans `quality/validation.json`, dans le dossier du projet.

## Limites

- Un cours sans constat n’est pas garanti exact. Le contrôle ne juge ni une définition, ni un raisonnement, ni une source.
- Les calculs avec inconnue, exposant, parenthèses, pourcentage, base 2 ou addition d’unités différentes ne sont pas jugés. Les nombres écrits en lettres non plus.
- L’enregistrement audio n’est pas analysé. La prononciation et la qualité du son restent à écouter.
- Les couleurs de fond propres à un format ne sont pas contrôlées, ni le contraste des images et des animations.
- La validation n’est pas incluse dans les points de récupération. Après une restauration, elle reste valable seulement si le contenu est identique.
- L’empreinte repère une modification. Ce n’est pas une signature électronique.
