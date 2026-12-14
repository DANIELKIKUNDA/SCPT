# Phase 16 · Illustrations, tableaux et lecture des pages scannées

## Du document à la scène

1. Dans une scène Texte, cliquer sur **Importer un document**, puis choisir le passage.
2. Pour une illustration PNG ou JPEG incorporée à Word ou PowerPoint, choisir l’image dans le bloc ou la diapositive. Pour un PDF, utiliser **Voir la page en image**. La page complète est dessinée à la demande, avec son texte, ses schémas et ses marges.
3. Cliquer sur **Ajouter aux médias**. Cette action enregistre une copie dans le projet même si on ferme ensuite la fenêtre sans ajouter de texte. Elle ne remplace aucune scène. L’image est convertie en PNG et limitée à 2 400 pixels sur le grand côté, ou 2 100 pour une page PDF.
4. Créer ou sélectionner une scène Image. Dans **Médias**, vérifier les droits et associer l’illustration à cette scène. Une nouvelle image a des droits inconnus. Pour une image identique déjà disponible, le projet réutilise la première copie et ses droits.
5. Pour exploiter un scan, cliquer sur **Lire le texte de l’image en français**. Relire et corriger le résultat. Vérifier en particulier les valeurs, signes, accents et unités. Cliquer sur **Ajouter le texte reconnu à l’extrait**, puis choisir l’écran ou la narration. Aucun texte reconnu ne rejoint le cours automatiquement.

## Traiter les exercices

Une équation Office simple devient du texte linéaire. La fraction de numérateur 30 et de dénominateur 3 donne « 30 / 3 ». Les indices, exposants et racines carrées simples sont pris en charge. Une notation non prise en charge peut afficher « Formule à vérifier ». Pour préserver l’apparence de la formule, conserver sa page PDF comme image. La lecture automatique d’un scan ne certifie pas les signes mathématiques.

Dans Word, sélectionner une ligne ou choisir **Reprendre tout le tableau** avant de modifier le brouillon. Les lignes gardent leur ordre et les cellules sont séparées par une barre verticale. Un tiret signale une cellule vide. Les fusions détectées et les tableaux imbriqués demandent une vérification. La grille et la mise en forme ne sont pas reconstruites. PowerPoint garde les lignes avec le reste de la diapositive.

## Limites et confidentialité

- Aucune installation automatique. L’OCR nécessite Tesseract et les données françaises sur la machine. Le programme cherche Tesseract-OCR/tesseract.exe dans Program Files sous Windows, ou /usr/bin/tesseract sous Linux. Le paquet Windows et son installation restent à valider. Les images et extraits restent utilisables sans ce module.
- Les relations externes ne sont pas suivies. Le lecteur ne récupère pas les vidéos, les objets liés, les images vectorielles ou les images internes d’un PDF séparément. Le nom du média reprend une partie du nom du fichier et le bloc, la page ou la diapositive. Éviter un nom contenant des données personnelles. Pour les ajouts de texte, voir le [guide des sources](13-phase-16-sources.md).
- Limites de 24 Mio cumulés pour les illustrations Office décompressées, de 16 Mio et 16 mégapixels par image soumise au traitement. Un seul traitement à la fois. La lecture française dispose de 45 secondes avec un seul fil de calcul OpenMP demandé. Aucune garantie de performance sur un portable de 8 Go sans essai matériel.
