# SCPT V2 Preview 20.3 · Façon de lire et présentation

État au 22 décembre 2026 · version 2.0.0-alpha.23 · contrôlé sous Linux, exécution Windows à lancer.

## Ma façon de lire

Dans **Narration**, SCPT écrit les nombres et les formules en toutes lettres avant de les confier à la voix. L’écran, les sous-titres et le texte enregistré ne changent pas. **Voir le texte que la voix dira** montre le résultat.

| Écrit | Lu |
|---|---|
| 72 · 95 | septante-deux · nonante-cinq |
| 3,5 | trois virgule cinq |
| x² · x³ | x carré · x cube |
| 3/4 | trois sur quatre |
| 2x + 5 = 9 | deux x plus cinq égale neuf |
| √16 | racine carrée de seize |
| log₅(32) | logarithme de trente-deux dans la base cinq |
| ln(x) | L N de x |

**Ma façon de lire** permet de choisir soixante-dix, quatre-vingt-dix ou « trois quarts », et d’ajouter des mots au dictionnaire. Les réglages valent pour tous les projets de l’ordinateur.

Limites : le genre de « 1 » n’est reconnu que devant quelques mots (heure, seconde, équation…). Les commandes LaTeX ne sont pas lues : la narration doit être écrite avec les symboles usuels. Un « 2025-2026 » est lu « 2025 à 2026 ». Une narration déjà générée ne change pas avant une nouvelle génération.

## Présentation

- Choisir une scène l’affiche dans l’aperçu, après l’apparition du contenu.
- Les durées se saisissent en secondes.
- Le bandeau de présentation des outils n’apparaît qu’en vue agrandie, ce qui laisse voir le texte de narration sur un écran de 1366 × 768.
- Dans la vidéo, les textes courts et les formules s’agrandissent selon la place. Les scènes simples en 16:9 étaient décalées vers la gauche : elles sont centrées.

## Voix naturelle française

Pocket TTS n’est pas intégré. Le moteur Sherpa-ONNX 1.13.8 déjà fourni l’exécute : essai local avec le modèle anglais officiel, plus rapide que le temps réel sur deux cœurs, environ 610 Mio de mémoire. Le modèle français reste à télécharger, à écouter et à mesurer.
