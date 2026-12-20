# SCPT 18 · Ateliers pédagogiques · Première livraison Windows

Version privée 2.0.0-alpha.4 · 20 décembre 2026 · Windows x64

L’atelier est accessible depuis la liste des scènes. Une recherche et une suggestion par mots-clés guident le choix parmi quinze modèles. L’enseignant contrôle le texte oral, la durée, le cadrage et les paramètres proposés. Le bouton Ajouter une scène crée une scène Texte distincte. Une scène existante du même atelier peut être modifiée en conservant son titre. Les données de l’atelier sont sérialisées dans le champ texteAffiche avec le préfixe SCPT-LAB/1. Les anciens lecteurs ne connaissent pas ce format.

## Modèles

- Java, Python et JavaScript. Frappe, progression par ligne, variables et console. Interpréteur restreint aux extraits entiers à déclarations uniques et opérations élémentaires. Aucune exécution système, aucun compilateur intégré. La grammaire simplifiée ne détecte pas toutes les erreurs de syntaxe des langages natifs.
- Mécanique automobile. Cinématique bielle-manivelle sur deux tours et commande idéale des soupapes d’un moteur à essence. Projection orthographique animée d’une culasse simplifiée avec deux soupapes et une bougie.
- Machines et électricité. Champ tournant synchrone, commande par relais et loi d’Ohm. La vitesse de lecture est indépendante de la fréquence électrique.
- Résistance des matériaux. Poutre simplement appuyée sous force centrale. Réactions égales et diagramme de moment, flèche amplifiée sans modèle de rigidité.
- Mouvement uniforme, fonction affine, synthèse de l’eau, circulation sanguine, coordonnées géographiques et chronologie de l’indépendance du Congo.

## Vérifications

- [Windows](https://github.com/DANIELKIKUNDA/SCPT/actions/runs/50673928925) · 595 tests réussis, contrôles TypeScript et ESLint, vérification du paquet, installation de la version alpha.3 puis mise à jour alpha.4. Une seule V2 enregistrée, même chemin et projet rouvert. Essai Electron du calcul Java, de la vue de culasse et de l’enregistrement puis de la réouverture du moteur.
- [Démonstration autonome](https://github.com/DANIELKIKUNDA/SCPT/actions/runs/50674153578) · quinze modèles testés sous Chrome à 390 et 1 250 pixels de large, changement de format et de valeurs, refus d’une entrée non admise.
- Les cinq valeurs 0, −5, 20, 30 et 90 multipliées par 15 ont donné les mêmes résultats dans les exemples de l’atelier et dans les programmes exécutés séparément avec Java 21, Python 3 et Node.js. Ces comparaisons ne prouvent pas l’équivalence générale des interpréteurs.
- Les contrôles de géométrie ont parcouru 5 850 configurations. La vidéo autonome a été produite directement avec le dessin vectoriel partagé et FFmpeg. Elle contient 1 968 images à 24 images par seconde et des légendes incrustées sans audio.

## Limites de cette livraison

Le nouveau panneau concerne les ateliers. Les autres écrans conservent leur interface. Les modèles illustrent un premier ensemble de sujets. La narration proposée est un point de départ à adapter après chaque modification. Le zoom est prédéfini. Le suivi automatique de la voix, le montage cinématographique complet et la modélisation mécanique détaillée restent à développer. Le rendu intégral avec voix dans le logiciel installé et les performances sur une machine de 8 Go restent à vérifier. Ne pas utiliser les schémas pour dimensionner une installation ou une structure.

Installateur extrait · SHA-256 `7b735a35687794671c52760b3cc899f4f548763ee64d1fac93ae73f2eb5b3c8b`
