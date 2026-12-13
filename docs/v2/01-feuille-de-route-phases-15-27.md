# SCPT V2 — Feuille de route préparatoire
La succession des phases 15–27 décidée précédemment est conservée. Les précisions suivantes constituent le périmètre préparatoire et les critères de sortie proposés ; elles ne sont pas des fonctionnalités livrées. Appliquer les règles de `docs/implementation/06-regles-non-negociables.md` : une phase active, tests avant progression, aucune nouvelle dépendance hors phase, V1 maintenue indépendamment.

| Phase | Objectif et périmètre | Critère de sortie vérifiable |
|---|---|---|
| 15 | Socle IA hybride : ports, fournisseurs distants, moteur local optionnel, contrôle ressources, consentement, clés, budgets, erreurs/quota ; voir document 02 | Tests contrat et faux fournisseurs, zéro fuite de secret, fonctionnement hors ligne V1 intact, refus et reprise après panne réseau |
| 16 | Import intelligent PDF/Word/PowerPoint : extraction texte, pages et provenance, images, tableaux, OCR local facultatif à évaluer | Documents texte, numérisés, formules, tableaux et documents malformés ; provenance page, non-destruction, limite taille |
| 17 | Assistant pédagogique : niveau, objectifs, restructuration, explications, exercices, corrections, citations ; modes cours/exercice/tutoriel/brief publicité | Évaluation humaine de corpus, références vérifiées, signalement incertitudes, distinction source/ajout IA |
| 18 | Document → storyboard automatique modifiable : durée, scènes, narration, type visuel, citations, passage via cas d'usage | Créer un projet existant compatible avec validation, annulation et édition ; import → prévisualisation sans manipulation scène par scène |
| 19 | Moteur scientifique avancé : géométrie, calcul, graphiques, physique, diagrammes, simulations et traces de démonstration informatique | Exactitude/échelle/unités, MRU, géométrie, tracer une requête PostgreSQL sur base jetable ; test des états et rendu reproductible |
| 20 | Narration et voix : ponctuation/prononciation, transcription, alignement, voix locales et distantes facultatives, segmentation et reprise | Diction évaluée, durée/narration sous-titres synchronisés, pas de dégradation des voix V1, coût affiché, consentement |
| 21 | Génération et mise en scène audiovisuelle assistée : médias, scènes, transitions, publicités, portrait/avatars facultatifs, IA images/vidéos si disponible | Leçon et brief publicitaire complets, droits et consentement vérifiés, alternative locale à chaque service distant |
| 22 | Timeline et montage avancé : scènes, pistes, relecture vidéo, édition ciblée, aperçu proxy, cache et rendu par blocs | Rendu/annulation/reprise sans perte, commandes accessibles à 1024×620, performance sous contraintes 8 Go mesurées |
| 23 | Déclinaisons : formats horizontaux/verticaux/carrés, sous-titres, miniatures, profils résolution (dont 720p) | Vérifier cadres sûrs, lisibilité, ratios et exports ; 720p sur matériel modeste mesuré |
| 24 | Contrôle qualité : cohérence pédagogique et scientifique, droits médias, accessibilité, audio, rapport, validation humaine | Corpus de défauts détectés, pas de faux verdict garanti, contrôles techniques automatisés et grille humaine |
| 25 | Bibliothèque et modèles graphiques : modules disciplinaires, chartes de marque, ressources réutilisables, modèles promotionnels et pédagogiques | Réutilisation, recherche, installation à la demande, provenance/licences, portabilité hors ligne |
| 26 | Benchmark PDF→vidéo, plusieurs disciplines et briefs ; cible 15–20 min pour un cas de référence, non promesse universelle ; tests 8/16/32 Go, connexion dégradée | Mesurer temps actif humain, temps rendu, RAM, coût, reprise, exactitude, qualité audio/visuelle ; benchmark réel et documenté |
| 27 | Certification et livraison V2 : non-régression V1, packaging Windows, migration sûre, documentation, licences et validation terrain | Tests réels, audit, installateur signé si possible, SHA-256 et contrôle machine cible, décision de version explicite |

## Cas pilotes proposés
1. MRU : partir des notes de 4e scientifique et obtenir une capsule 5–8 min avec formule, graphique, mouvement simulé, exercices, narration et MP4. Comparer avec le projet de Daniel réalisé à la main.
2. Géométrie : exercice avec construction exacte annotée, pas une image IA approximative.
3. Informatique : explication PostgreSQL via simulation puis trace mesurée dans une base de démonstration isolée et données fictives.
4. Publicité : bref produit + identité visuelle → storyboard, voix, accroche, appel à l'action et déclinaisons ; aucun média non autorisé.
5. Portrait parlant : option à tester seulement en phase 21, à consentement vérifié, alternative portrait fixe.
6. Document universitaire : extraction dense, références, formules, progression pédagogique.

Les phases 15–27 ne commencent pas toutes ensemble. La préparation ne change aucune version ; le premier incrément de Phase 15 est suivi dans son rapport. Les phases 16–27 ne sont pas commencées.
