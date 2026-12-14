# Phase 16 · Retrouver les sources d’une scène

## Utilisation

Après un ajout depuis **Importer un document**, ouvrir **Sources de la scène** dans les propriétés. Chaque ligne indique le fichier, la page PDF, le bloc Word ou la diapositive de départ et la destination (écran ou narration). Le type distingue le texte, le tableau complet et un ajout par lecture d’image. Survoler l’empreinte abrégée pour lire le SHA-256 complet du fichier.

**Extrait inchangé** signifie que le texte accepté se trouve encore à la position d’insertion. La comparaison prend pour référence le brouillon accepté, avec les corrections de l’enseignant. **Extrait modifié ou déplacé** apparaît si les caractères ont changé, si l’extrait a été supprimé ou si une modification précédente a décalé le passage. L’historique reste visible. Il ne retrouve pas automatiquement une citation déplacée et ne certifie pas la fidélité au document original.

Les références sont enregistrées dans la base SQLite du projet, avec la scène, y compris lors de sa duplication. Les projets antérieurs acquièrent une colonne facultative sans reconstitution rétroactive. Chaque scène accepte jusqu’à 100 références. L’historique contient le nom du fichier, deux empreintes, le repère, la destination, le mode, la position et la longueur. Il ne contient aucun chemin de dossier ni copie intégrale du document. Choisir des noms non confidentiels avant de partager une base de projet. Les références ne sont pas incrustées dans le MP4.

## Mathématiques et numérisation

- Les équations Office structurées peuvent maintenant inclure des fonctions, des délimiteurs simples, des indices et puissances combinés, des racines d’ordre entier positif et des matrices rectangulaires jusqu’à 20 lignes et 20 colonnes. La restitution est linéaire. Les colonnes et les lignes sont groupées entre crochets. Une matrice irrégulière demande une vérification.
- Pour les images, SCPT prépare une copie en niveaux de gris. Si la première lecture ne donne aucun texte, une seconde tentative compare l’encre au fond local. Les deux essais partagent une limite de 45 secondes pour le moteur. Aucun traitement ne change le document original. Si du texte erroné est déjà renvoyé à la première lecture, la seconde n’est pas déclenchée.
- Les contrôles utilisent un scan synthétique flouté, compressé et peu contrasté en plus du scan net. Vérifier les valeurs et les unités, en particulier pour les photos, les pages inclinées et les manuscrits. Le test ne prouve pas la lecture de toutes les écritures.
- La référence du tableau est le bloc sélectionné. La traçabilité concerne les ajouts de texte. La bibliothèque de médias conserve son propre nom d’origine et ses droits. Un même fichier image dédupliqué ne reçoit pas une liste des occurrences.

## Vérification

Reprendre le parcours du guide 11 en régénérant les documents avec le script actuel. Le robot compare les empreintes Word et PowerPoint avec les fichiers de départ, corrige puis rétablit le texte et vérifie le changement de statut. Il vérifie aussi la matrice et, en présence du module français, la valeur « Distance = 30 m ». Pour un programme déjà installé, SCPT_E2E_EXECUTABLE sélectionne l’exécutable. Le parcours Windows automatisé cible une installation isolée sans module de reconnaissance française. L’essai sur un PC physique de 8 Go avec ce module reste distinct.
