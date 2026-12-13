# Phase 15 — Contrat de réalisation (préparation)
Statut : PREMIER INCRÉMENT IMPLÉMENTÉ, certification de phase non acquise. Les étapes suivantes spécifient le socle avant que les phases 16–27 ne l'utilisent.

## Invariants
Desktop Windows x64, Electron/React/TypeScript, domaine indépendant, SQLite, Remotion/FFmpeg/Piper/Kokoro conservés. Aucune API payante indispensable, aucun backend cloud imposé, aucun modèle lourd installé automatiquement. V1 fonctionne sans Internet et sans clé ; projets V1 compatibles. Pas d'avatar, d'import intelligent, de storyboard complet ou de montage avancé dans cette phase. La branche release/phase14-rc reste réservée aux correctifs V1.

## Architecture cible
- Domaine : demande IA typée (objectif, mode demandé, capacités, langue, limites de données), résultat structuré validé, provenance, fournisseur et modèle, erreur normalisée. Port abstrait, routeur explicite, budget local en requêtes/tokens si disponible, estimation de coût indicative et limite stricte de tentatives ; aucun fallback payant ou envoi distant silencieux.
- Infrastructure : adaptateurs indépendants pour APIs distantes. Candidats historiques Gemini, Groq, OpenRouter ; évaluer au moment de l'implémentation leurs modèles, disponibilité en RDC, modalités de clés, quotas gratuits, termes, confidentialité et capacité de retour structuré. Ne promettre aucun niveau de gratuité permanent. Modèles locaux candidats llama.cpp/GGUF ; inventorier licences et modèle, RAM/disque, CPU/GPU, temps de réponse ; téléchargement volontaire vérifié par empreinte. Aucun envoi vers service inconnu, aucune exécution arbitraire du texte généré.
- Electron main : accès réseau et clés uniquement côté main, coffre OS (DPAPI via safeStorage si disponible), pas de clé en clair en SQLite, logs, renderer, export, fichier projet ou Git. Secrets jamais embarqués. Si stockage sûr indisponible, usage en mémoire seulement. Endpoints autorisés/validés, TLS, délai, annulation, retry borné avec backoff, statut explicite 401/403/429/5xx/timeout/offline, respect backoff et limites fournisseur. Validation Zod IPC. Pas de serveur local exposé au réseau.
- UI : mode manuel, IA en ligne et IA locale facultative ; détecter les capacités (RAM disponible, CPU, GPU, disque, connexion) de manière non intrusive et contextualisée, afficher limites et statut. Préférences de modèle et de fournisseur ; tester connexion uniquement à la demande. Montrer exactement ce qui sort de la machine et demander consentement avant envoi de documents/personnes/données. Ne pas transférer documents complets par défaut. Option sans Internet toujours accessible. Mode économique limite concurrence et mémoire, décharge modèle avant rendu lourd, cache local et annulation. Aucune garantie performance fondée sur RAM seule.
- Stockage : paramètres non sensibles et historique d'opérations minimisé, versionné ; pas de contenu confidentiel dans logs. Cache par empreinte de source, configuration, modèle, version de schéma ; invalidation contrôlée et suppression. Ne pas réutiliser de données entre projets sans accord.

## Séquence technique à l'implémentation
1. Audit des ports/use-cases et frontières IPC existantes, architecture et tests V1 ; ADR et schémas.
2. Contrats déterministes + fake provider ; routeur, erreurs, consentement et budgets.
3. Adaptateur distant pilote choisi après vérification des conditions actuelles ; tests simulés sans appels facturables, test réel volontaire avec clé utilisateur uniquement si disponible.
4. Adaptateur local facultatif selon benchmark et licences ; jamais télécharger par défaut.
5. Intégration UI des réglages, accessibilité et diagnostics, tests IPC.
6. Tests non-régression existants, build, benchmark 8 Go réel si disponible et état explicite des tests non exécutés. Aucun passage phase 16 avant décision de sortie.

## Gates de sortie
| Contrôle | Preuve attendue |
|---|---|
| Compatibilité V1 sans Internet | Tests existants, ouverture/rendu/export, pas de changement destructif |
| Routeur | Tests mode manuel, local, distant, préférences, indisponibilité, annulation et budget |
| Confidentialité | Tests absence de clés dans renderer/logs/projets, consentement, refus envoi, données minimales |
| Fournisseur | Contrat JSON, validation, réponses invalides, erreurs 429/timeouts, pas de bascule payante |
| Local facultatif | Pas de téléchargement automatique, arrêt/déchargement et diagnostics ; mesure matérielle |
| UX | Choix compréhensibles, modes disponibles, états vides et erreurs en français |
| Distribution | Licences, contraintes régionales, coûts/quotas explicités, tests packagés |
| État | PASS/FAIL/BLOCKED/NOT RUN/MANUAL WINDOWS VALIDATION REQUIRED selon preuves, pas de déclarations anticipées |

Ne pas créer un compte vendeur, saisir une clé réelle ou envoyer un document privé sans autorisation explicite. Ne pas utiliser le serveur EduSync. La V2 conserve une voie gratuite de base pour tous les enseignants, mais la synthèse réaliste, la génération d'images et les vidéos IA distantes peuvent nécessiter des quotas ou des frais indépendants de SCPT.
