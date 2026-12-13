# SCPT V2 — Vision et engagements produit
Date : 13 décembre 2026. Préparation autorisée par Daniel Kikunda.
Base : RC.6, commit applicatif `667fdf74997a3f4725c01991d758a24c97ad34e9`, reçu `4a02862a5d63f1883149fa58c8e0746f890ad898`. V1 reste sur sa branche de maintenance ; gel définitif/publication publique non acquis (licences et validation physique).
Ce document complète la vision des phases 0–14 sans modifier leur périmètre ni leur historique.

## Mission
Transformer un document, des notes de cours, un exercice, un scénario ou un brief commercial en vidéo éditable. L'enseignant définit le contenu et les objectifs, le moteur propose un storyboard, des scènes, des médias explicatifs, la narration, les animations, les sous-titres et les déclinaisons. Validation humaine du contenu et du rendu avant export. Les sources restent intactes et chaque élément reste modifiable ; refaire une scène ne regénère pas tout le projet.

## Trois modes, un seul projet
1. Manuel/hors ligne : V1 et les illustrations déterministes locales, sans compte ni API.
2. Assisté en ligne : IA distante pour comprendre, structurer et produire un plan visuel, puis composition locale ; clés propres à l'utilisateur, offres gratuites lorsque disponibles, quotas et conditions variables, choix explicite des services et de ce qui quitte l'ordinateur. Aucun abonnement SCPT ni carte bancaire obligatoires pour le cœur. Ne pas promettre génération illimitée gratuite.
3. Assisté local : moteur de modèle facultatif, installation à la demande et contrôle de la RAM, support CPU et GPU selon machine ; proposer llama.cpp/GGUF après évaluation et non embarquer arbitrairement un modèle lourd. Déchargement à la fin d'un travail. Internet nécessaire uniquement pour télécharger un modèle à l'avance.

Les possibilités sont détectées, non supposées. Sur 8 Go, priorité à l'IA distante si connexion disponible, sinon éditeur et outils déterministes locaux, petits modèles seulement si mesurés. Sur 16 Go et 32 Go+ tester une gamme croissante de modèles ; aucun chiffre n'est une garantie de compatibilité. Aucun serveur permanent SCPT, ni usage du serveur EduSync de production. Le rendu distant éventuel reste optionnel, sur une autre machine isolée, avec transfert explicite d'un projet portable, jamais une dépendance.

## Illustration et simulation : quatre familles distinctes
- Construction déterministe : formules KaTeX, points, segments, angles, figures à l'échelle, courbes, vecteurs, tableaux, diagrammes, SVG et animation par paramètres. Données et unités modifiables ; vérification mathématique autant que possible.
- Simulation : états et règles calculés localement (MRU, MRUV, collisions simples, électricité, algorithmes, exécution de piles/files, bases de données). Le moteur explique chaque étape et fournit des annotations. Une simulation est identifiée comme modèle, jamais présentée comme observation réelle.
- Captures et traces réelles : capture d'un logiciel avec accord et masquage des secrets ; environnement de démonstration isolé, données fictives, traces structurées vérifiables. Exemple PostgreSQL : client → requête SQL → planificateur → parcours des tables/index → résultat. EXPLAIN décrit le plan estimé ; EXPLAIN ANALYZE exécute la requête et mesure le plan réel (seulement requêtes de démonstration autorisées, dans une base jetable, sans accès production). Aucun SQL ou shell arbitraire produit par IA exécuté automatiquement. Animation de la trace, pas une prétendue vision des opérations mémoire internes.
- Visuels génératifs facultatifs : illustrations artistiques, photos synthétiques, arrière-plans ou clips IA via un fournisseur compatible et explicitement autorisé. Ne jamais substituer une image générative à un diagramme scientifique précis sans validation. Vérifier licence et droits d'usage commercial, source ou provenance, coûts et consentement. Alternative via média local ou bibliothèque.

## Parcours de production
Document ou brief → extraction locale → objectifs/public/langue/durée → plan et storyboard sourcés → prévisualisation modifiable → validation contenu → construction des scènes et médias → narration minutée → sous-titres → animation/transitions/mixage → contrôle qualité → export 16:9, 9:16, 1:1 et formats compatibles.
L'utilisateur peut lancer le parcours guidé ou réviser chaque étape. Sauvegarde après chaque étape, reprise, édition ciblée, confirmation avant rendu final. L'IA ne publie jamais automatiquement. Génération des scènes via les cas d'usage métier existants, jamais via modifications directes de SQLite.

## Types de production
Leçon vidéo, exercice résolu pas à pas, simulation interactive exportable en vidéo, tutoriel de programmation, démonstration de logiciel, capsule de révision, présentation institutionnelle, vidéo publicitaire. Pour une publicité : cible, message, proposition de valeur, accroche, logo/photos produit, appel à l'action, durée, formats ; contrôler les affirmations et les autorisations. Pas de promesse automatique de vidéo cinématographique photoréaliste ou de génération gratuite illimitée.
Extras à évaluer dans les phases existantes : miniatures, versions multilingues, fiches de révision et quiz, export de script et de sources, identité graphique réutilisable, accessibilité (contraste, sous-titres, audio intelligible), bibliothèque locale d'éléments scientifiques.

## Avatar facultatif
Trois niveaux : portrait fixe annoté ; avatar illustré animé avec synchronisation simple ; photo parlante réaliste/lip-sync via moteur local ou fournisseur distant compatible. Une photo propre ou autorisée et une voix propre/autorisée ; consentement explicite, pas d'usurpation, pas de clonage sans accord. Données biométriques conservées localement par défaut, envoi séparément confirmé, suppression/export contrôlés. Marquage de contenu synthétique approprié. Pas de dépendance de la leçon à un avatar. Vérifier coût, licences, qualité du français, performances, synchronisation et confidentialité avant distribution ; aucune garantie de mode réaliste gratuit sur PC 8 Go.
