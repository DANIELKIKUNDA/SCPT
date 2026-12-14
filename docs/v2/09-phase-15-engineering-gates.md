# Phase 15 — bilan d'ingénierie et validation personnelle
13 décembre 2026. Socle applicatif `a7f3e5f6b30ddf3a37302f2f7ed89c11ecec8b95`, correctif robot `46acd6634a2ed10fa06ab30f815d2636edf2f7b0`. V1 RC.6 non modifiée ; phase 16 non commencée.

## Preuves acquises avant le candidat à identité distincte
- Work : 476/476 tests, 83 fichiers, typecheck/lint/build PASS.
- [Run 49148533329](https://github.com/DANIELKIKUNDA/SCPT/actions/runs/49148533329) : Ollama réel sur Linux (job 151189788000), runtime officiel v0.40.22, empreinte de l'asset Linux vérifiée, manifeste qwen2.5:0.5b vérifié, JSON réel en 1570 ms, usage 84/8/92 tokens annoncé, déchargement vérifié. Pas de mesure sur le Lenovo ni de validation scientifique.
- Premier job Windows : tests 476/476, NSIS 60/60, robot hérité 22/22 ; échec du nouveau robot avant inférence synthétique à cause d’un sélecteur ambigu.
- [Run 49149515969](https://github.com/DANIELKIKUNDA/SCPT/actions/runs/49149515969), job 151192933603 : PASS, tests 476/476, NSIS 60/60, installation/désinstallation isolées, Phase 12 22/22. SHA-256 installer de CI non publié : `19a3fbdcac52fc150f073d9e0f43271feb316931f6eb5e74a0a7c09cad4a2d60`. Robot phase 15 PASS : véritable fenêtre Electron, isolation, consentement refusé puis décision simulée en test, TCP localhost synthétique, usage, déchargement, pull synthétique et empreinte, coffre Windows, redémarrage et suppression. Aucun vrai fournisseur distant contacté et aucune clé réelle. Le premier échec est conservé dans le rapport 07.

## Candidat isolé à valider
Le candidat **SCPT V2 Preview 2.0.0-alpha.1** permet à Daniel de vérifier les derniers gates sans remplacer RC.6. Identité NSIS `com.scpt.v2.preview`, nom et raccourci distincts, dossier d'installation par défaut séparé, profil `%APPDATA%/SCPT-V2-Preview` configuré avant initialisation des services ; refus d'un chemin explicite pointant sur le profil stable, son parent ou ses sous-dossiers. Aucun transfert automatique des projets ou clés RC.6. Le menu de mise à jour du candidat ne contacte plus le canal RC.6. Désinstallation préserve les données du candidat. Distribution privée chiffrée — aucune publication publique et aucun poids LLM embarqué. L'ancienne preuve de packaging n'est pas une preuve de ce nouveau paquet ; nouveau robot et contrôle du profil par défaut nécessaires.

## Décision phase 15
| Gate | État |
|---|---|
| Fonctionnalités du socle, contrôle technique, budgets, confirmations, préférences | PASS sur le code validé |
| Moteur Ollama réel et déchargement | PASS Linux runner |
| Robot Electron installé et coffre Windows | PASS sur candidat CI précédent |
| Candidat V2 personnel isolé | NOT RUN à cette étape du rapport |
| Test réel d'un fournisseur distant personnel, tarifs/quotas/disponibilité RDC | BLOCKED : compte et clé personnels non disponibles ; ne pas transmettre de secret par chat |
| Test sur ordinateur physique 8 Go, stabilité et performances | MANUAL WINDOWS VALIDATION REQUIRED |
| Certification complète phase 15 | BLOCKED jusqu'à la recette personnelle ; phase 16 non commencée |

Le rapport 08 détaille la recette réelle. Le développement du socle est suffisamment avancé pour la validation expérimentale, ce qui ne permet pas de déclarer un service distant gratuit ni de transformer le candidat en version de production.

## Préparation de la livraison isolée
Le candidat personnel alpha a désormais une identité de paquet explicitement distincte : nom npm scpt-v2-preview, version 2.0.0-alpha.1, appId com.scpt.v2.preview, produit/EXE/raccourci SCPT V2 Preview, répertoire d'installation imposé séparé du produit RC.6, profil SCPT-V2-Preview. Les tests de chemin rejettent les chemins hérités et leurs parents/enfants. Le bootstrap établit le profil avant les imports des services. Le robot vérifie le nom, la version, le dossier temporaire explicite puis le profil par défaut sur Windows. La version de développement ne reprend pas le canal de mise à jour RC.6. Le bouton Qwen2.5 0.5B préremplit le manifeste du modèle vérifié par CI ; aucune installation sans choix et confirmation de l'utilisateur.

La préparation locale (typecheck/lint, suite 483/483 avant ajout du bouton pilote, tests ciblés 11/11 après ajout, build et configuration NSIS) ne constitue pas la preuve de l'installateur définitif. Le runner Windows doit valider la version exacte. Le chiffrement RSA/AES-GCM et le fractionnement ont été testés sur une fixture locale. Seule la clé publique figure dans le dépôt ; le runner ne publie que des fragments chiffrés si l'installation et les deux robots ont réussi.

Première CI alpha [49151098308](https://github.com/DANIELKIKUNDA/SCPT/actions/runs/49151098308) : 484/484 tests PASS, packaging 60/60, robot hérité PASS ; dernier contrôle du profil par défaut FAIL, car le paramètre booléen de lancement ne supprimait pas effectivement l'argument --user-data-dir de la fixture. Le code applicatif est inchangé ; correction du robot puis nouveau packaging/installation. Aucun EXE rejeté n'est distribué.

## Validation du candidat isolé (run 49151890521)
- Commit de packaging/robot `6feb6a5801d2243f731144a7c0b542fc471354f4`. Application identique à `c576ea4752f0906bfc10df3480d0d3b3d4be838f`, correction du test seulement.
- [CI Windows 49151890521](https://github.com/DANIELKIKUNDA/SCPT/actions/runs/49151890521) : PASS, **484/484 tests**, build, NSIS 60/60, robot phase 12 22/22, robot phase 15 PASS. Isolation du profil par défaut vérifiée, consentement refusé et simulé, TCP localhost, usage, déchargement/pull synthétiques, coffre Windows, redémarrage et suppression de clé.
- SHA-256 du Setup avant chiffrement : `053c46f0a69c907c6e084b021af6cb4488ebc8ddef4b49b3eb7b5d378801c798`. Enveloppe chiffrée SHA-256 `56d40543d5431fe9ad5702f743988d065aaec15577523b64d99783db74b35e61`, 10 fragments.
- Le candidat isolé (configuration, installation, robot, profil) passe désormais la gate technique. Livrable personnel à enregistrer après contrôle des octets.
- Certification du socle technique phase 15 : preuves acquises. Recette finale sur ordinateur personnel et véritable fournisseur distant : toujours à réaliser ; pas de déclaration de gratuité illimitée ni de version de production. Phase 16 non entamée.

Les dix fragments ont été récupérés et leur archive ZIP vérifiée. Après concaténation, l'empreinte de l'enveloppe correspond à celle de CI ; après déchiffrement authentifié, le fichier NSIS de 497 045 095 octets correspond exactement au SHA-256 de la CI ci-dessus. PASS intégrité du livrable local. Aucune publication publique.

## Correctif terrain après livraison alpha.1
Le correctif RC.7 sur la séparation des droits des médias et du contenu audiovisuel est porté sur la branche de développement. 489/489 tests (84 fichiers), typecheck et lint PASS en Work. Ce correctif ne change pas le précédent installateur alpha.1 déjà livré ; le prochain candidat V2 l’intégrera.
