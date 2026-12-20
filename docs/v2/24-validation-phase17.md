# SCPT V2 Preview · Clôture technique de la phase 17

20 décembre 2026 · Windows x64 · version 2.0.0-alpha.3 · usage personnel

## Périmètre vérifié

La version de départ 17.3 (2.0.0-alpha.2) a été reconstruite depuis bced343714a6638ffa7599914a2883fcde55b7b0. La version livrée utilise le code de 0fc118f0a54774d9727c8637271ae15c7af8468e. La branche de livraison modifie uniquement le processus de fabrication. La branche development/v2 contient en complément des essais sur cinq extraits.

- [Exécution de référence](https://github.com/DANIELKIKUNDA/SCPT/actions/runs/50651301575) et [fabrication livrée](https://github.com/DANIELKIKUNDA/SCPT/actions/runs/50669434371) sur Windows. Les 572 tests ont réussi. Les contrôles de types, de style et du contenu de l’installation ont réussi.
- Le test crée un projet sous 17.3, lance la mise à jour NSIS sous le même compte et vérifie l’unicité de l’entrée V2 et de l’exécutable, le chemin, le profil et la réouverture du projet. La V1 reste indépendante. Aucune migration V1 vers V2 n’est incluse.
- Le parcours Electron installé vérifie les imports DOCX, PPTX et PDF sans OCR facultatif, le scénario, les sources et la réouverture. Un serveur local simulé vérifie le refus sans envoi, la transmission du seul passage avec son niveau et les consignes, puis l’application du titre seul.
- [Essai séparé avec Ollama](https://github.com/DANIELKIKUNDA/SCPT/actions/runs/50651337936) sous Linux avec Qwen 2.5 3B, identifiant court 357c53fb659c. Les 13 tests ciblés comprennent cinq appels réels sur des passages synthétiques. Les deux suites se recoupent.

| Extrait | Mot choisi |
| --- | --- |
| La Terre tourne autour du Soleil. | tourne |
| En mouvement rectiligne uniforme, la vitesse reste constante. | constante |
| Un triangle possède trois côtés. | côtés |
| Une clé primaire identifie chaque ligne de manière unique dans une table. | identifie |
| La voiture parcourt 300 m en 15 s. | parcourt |

## Portée pédagogique

Des essais de génération libre ont produit des ajouts, des confusions scientifiques et des réponses hors sujet. Avec Ollama, le modèle choisit un mot, une action et une amorce. Le logiciel construit la question à compléter et reprend le texte pour la narration. Les essais vérifient que le mot rétablit la phrase originale. L’enseignant juge la pertinence du choix et reformule les objectifs trop génériques.

Ces contrôles ne couvrent pas les fournisseurs distants en conditions réelles, les performances sur un PC de 8 Go, les rendus vidéo longs ni toutes les disciplines. La clôture porte sur la préparation du scénario et la mise à jour privée de cette version. Elle ne constitue ni un agrément externe ni une autorisation de distribution publique.

## Intégrité de l’installateur extrait

SCPT-V2-Phase17-Windows-x64.exe · 497565891 octets

SHA-256 `7c9f99ba7e6dac7ca3810fefd07efd4767525b8bdebeba7b71b95426a2f063ca`
