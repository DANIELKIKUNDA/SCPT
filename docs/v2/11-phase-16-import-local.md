# Phase 16 · Import local et essai de narration

Premiers lots sur development/v2, destinés aux essais. Les cours restent locaux.
Le choix d’un document ne sollicite aucun fournisseur d’IA.

## Essayer en classe

1. Créer ou sélectionner une scène Texte. Dans ses propriétés, choisir **Importer un document**.
2. Ouvrir un PDF, un DOCX ou un PPTX de 16 Mio maximum. Choisir une page PDF, un bloc Word ou une diapositive dans l’ordre de la présentation.
3. Relire le passage, corriger les symboles et raccourcir le texte. Les retouches de la boîte de dialogue sont temporaires. Changer de passage recharge son texte original.
4. Choisir **Ajouter à l’écran** ou **Ajouter à la narration**. Le contenu précédent reste en place. La limite est de 20 000 caractères par champ. Sauvegarder le projet.
5. Dans Narration, sélectionner Siwis Studio, Michael ou Kokoro classique et choisir **Tester la voix sans créer de prise**. Le lecteur reçoit un court WAV local. On peut comparer les voix avant de générer la narration complète. Le test porte sur le début du texte, jusqu’à 220 caractères, ou sur une phrase de démonstration si le texte est vide.

Pour un exercice de physique, le professeur peut organiser les scènes en lecture de l’énoncé, données, inconnues, formules, opérations détaillées et contrôle du résultat. Pour le français, il peut préférer une phrase en contexte, le repérage du verbe, la règle puis le réemploi. Le logiciel ne fixe ni la matière ni cet ordre.

## Portée et limites

- La provenance est visible pendant le choix. Seul le texte accepté est conservé dans la scène. Il reste à enregistrer une référence durable au document et à l’emplacement de chaque extrait.
- Les fichiers restent en mémoire pendant la lecture. Aucun chemin du document n’est envoyé au processus principal. L’import ne lance ni macro, ni objet incorporé, ni lien externe.
- DOCX et PPTX utilisent fflate 0.8.4. Limites de 2 000 entrées, 6 Mio de XML sélectionné, 5 000 blocs Word et 120 diapositives. Les cellules simples sont séparées par une barre verticale. Word est découpé par blocs car sa pagination dépend du logiciel et des polices.
- PDF.js 6.5.438 utilise un module de travail local. Maximum 120 pages. La reconnaissance optique est facultative et se lance page par page. Une page sans texte détectable n’ajoute rien tant que le champ est vide. Les colonnes, tableaux complexes et formules nécessitent une vérification. L’ordre du texte extrait peut différer de l’ordre visuel.
- Limite globale de 400 000 caractères. L’analyse XML est synchrone, le délai de 30 secondes ne constitue pas une limite stricte de calcul. La robustesse face à des documents hostiles et la consommation mémoire sur 8 Go restent à tester.
- Pour les images et les formules, voir le [guide du deuxième lot](12-phase-16-illustrations.md). Les marqueurs sont à relire avant insertion. Les présentations protégées, anciens formats DOC/PPT, notes du présentateur et fichiers à macros ne font pas partie de ce lot.
- Le profil Michael est expérimental. Le test de lecture ne valide ni l’accent ni l’intonation. Pour conserver sa propre voix, importer un enregistrement WAV ou MP3. Les essais de synthèse utilisent un répertoire temporaire dédié, supprimé après génération hors arrêt brutal.
- Les licences de PDF.js et fflate figurent dans resources/legal. Les restrictions de diffusion précédentes restent à étudier séparément.

## Reproduire le contrôle Electron

Prérequis de développement uniquement. Node 24, pnpm 9.15.9, dépendances du projet, modèle Kokoro et runtime Sherpa-ONNX 1.13.8 correspondant à la plateforme. Les exemples synthétiques utilisent Python avec python-docx, python-pptx, Pillow et reportlab. Le parcours nominal requiert Tesseract avec les données françaises. Sur une installation sans module français, définir SCPT_TEST_OCR=absent pour vérifier le message et la poursuite du parcours.

```sh
python scripts/phase16-fixtures.py dist/phase16/cours
pnpm build
node scripts/swap-sqlite-binary.mjs electron
pnpm test:e2e:phase16 dist/phase16/cours dist/phase16/captures
node scripts/swap-sqlite-binary.mjs node
```

Le robot utilise Electron et Playwright avec un profil temporaire. Il fournit les fichiers à l’entrée de sélection, sans piloter le sélecteur natif Windows. Il vérifie les extraits, l’ajout sans écrasement, la page sans texte, le refus du fichier endommagé, la sauvegarde et la réouverture depuis le catalogue. Les deux sons doivent être décodables et différents en durée, sans création de prise. Douze captures documentent chaque parcours.
