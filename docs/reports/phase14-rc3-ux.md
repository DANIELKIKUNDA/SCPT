# Phase 14 — corrections ergonomiques après l'installation RC.2

Le retour du premier utilisateur (Daniel, Windows 11) signale que les commandes
d'écoute de narration sont cachées, le menu est insuffisant et les libellés
techniques gênent l'utilisation. L'inspection de la véritable application RC.2
reproduit les commandes partiellement coupées à 1366 × 768, entièrement hors
viewport à 1366 × 650, et une liste de prises masquée à 1024 × 620.

RC.3 conserve l'identité de marque, les données et les moteurs de V1.
La fenêtre respecte la zone de travail de l'écran. La grille s'adapte à sa
hauteur réelle. Les panneaux défilent, les prises ne sont plus supprimées sur
une largeur réduite et les commandes de lecture sont placées avant la forme
d'onde. L'atelier peut être agrandi sans fermer le projet. L'assistant propose
sept étapes, chacune accompagnée d'une instruction et de boutons précédent /
suivant. Le menu natif contient des fonctions Projet, Édition, Affichage et
Aide, notamment les premiers pas et le numéro de version.

Principes UX retenus : navigation explicite, aide dans le contexte, liberté
de quitter une étape, visibilité des commandes et langage métier. Les modèles
de travail par pages (DaVinci Resolve), les panneaux adaptés à l'espace
(Adobe Premiere Pro) et l'aide contextuelle sont des références de conception,
sans reproduction de leur interface.

| Contrôle | État |
|---|---|
| Installation verrouillée | PASS |
| TypeScript, lint | PASS |
| Vitest | PASS — 391/391, 72 fichiers |
| Build | PASS |
| Electron local | PASS — 16/16, incluant 1366 × 650 et 1024 × 620 |
| Packaging, E2E installé et Phase 13 Windows | NOT RUN — CI après push |
| Installation interactive Windows | MANUAL WINDOWS VALIDATION REQUIRED |
| Redistribution publique | BLOCKED |

Le canal personnel GitHub contient uniquement le numéro de la dernière
candidate livrée. Le menu Aide peut consulter ce numéro à la demande.
L'absence de connexion est gérée. Aucun téléchargement ou installation
automatiques, aucun secret et aucun lien d'installateur privé dans le canal
public. Une future distribution avec mise à jour automatique nécessitera
un flux vérifié et autorisé. Réinstaller le Setup du même appId conserve les
données utilisateur ; le contrôle physique sur le poste reste à effectuer.
