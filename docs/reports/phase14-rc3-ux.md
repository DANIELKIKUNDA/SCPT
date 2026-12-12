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
| Packaging, E2E installé et Phase 13 Windows | PASS — run 48992929873, NSIS 44/44, Electron installé 16/16, Phase 13, SSIM 1 |
| Installation interactive Windows | MANUAL WINDOWS VALIDATION REQUIRED |
| Redistribution publique | BLOCKED |

Le canal personnel GitHub contient uniquement le numéro de la dernière
candidate livrée. Le menu Aide peut consulter ce numéro à la demande.
L'absence de connexion est gérée. Aucun téléchargement ou installation
automatiques, aucun secret et aucun lien d'installateur privé dans le canal
public. Une future distribution avec mise à jour automatique nécessitera
un flux vérifié et autorisé. Réinstaller le Setup du même appId conserve les
données utilisateur ; le contrôle physique sur le poste reste à effectuer.


Le 12 décembre 2026, la CI Windows du commit 780c72b5f5350da69fc62473be396219e614013f a réussi. Le Setup privé a été vérifié et sauvegardé pour Daniel. SHA-256 : 70125e37273c0708423a671993dbe47c82bcb33a502a18550a64e328081f6b42. Taille 300838573 octets. Le canal personnel indique RC.3 après livraison.
