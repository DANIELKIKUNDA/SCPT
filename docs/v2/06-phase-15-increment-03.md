# Phase 15 — Incrément 03 : registre de fournisseurs et compatibilité Ollama
13 décembre 2026. Base : `120be47b9b980ec946d374367ebdc4c1ea48fee2`. Phase 15 active. Aucune phase suivante démarrée, aucun nouvel installateur V2.

## Fournisseurs proposés (adaptateurs techniques, pas une certification des services)
| Moteur | Destination fixe | Clé | État |
|---|---|---|---|
| Gemini | HTTPS generativelanguage.googleapis.com | x-goog-api-key | Adaptateur testé avec simulation |
| Groq | HTTPS api.groq.com/openai/v1 | Bearer, clé Groq | Adaptateur testé avec simulation |
| OpenRouter | HTTPS openrouter.ai/api/v1 | Bearer, clé OpenRouter | Adaptateur testé avec simulation ; modèles identifiés par suffixe :free seulement |
| Local compatible OpenAI / llama.cpp | HTTP 127.0.0.1:8080/v1 | Aucune clé distante | Transport local synthétique |
| Ollama | HTTP 127.0.0.1:11434/v1 | Aucune clé distante | Transport local synthétique |

Destinations non modifiables par le renderer, pas de redirection, envoi confirmé par dialogue natif indiquant destination et contenu exact, budgets et annulation de l'incrément précédent conservés. OpenRouter est une passerelle et peut transmettre le contenu à un fournisseur du modèle ; aucune garantie de confidentialité ou de prix n'est faite. Le suffixe :free est une règle de validation locale, pas une vérification des quotas ni un plafond monétaire. Le champ provider.allow_fallbacks false est demandé à OpenRouter ; SCPT ne tente jamais un modèle ou fournisseur alternatif automatiquement. Les services et versions des modèles peuvent changer. Conditions, disponibilité RDC, modèles compatibles JSON et quota gratuit NON VÉRIFIÉS ; aucune requête distante réelle exécutée.

Les clés sont indépendantes (gemini.enc existant conservé, groq.enc, openrouter.enc) et chiffrées par safeStorage uniquement sur accord. En mode session elles ne sont pas persistées. Aucun getter exposé dans IPC. Une clé choisie n'est pas envoyée à un autre fournisseur ; la saisie est réinitialisée lors du changement de moteur. Clés personnelles uniquement, pas de clé dans Git, logs ou projets.

## Local
Découverte volontaire des modèles via GET /v1/models à l'une des deux destinations autorisées. Alias simples pour llama.cpp ; tags comme qwen2.5:1.5b pour Ollama. Identifiants et réponses validés ; pas de clé distante, prompt ni fichier pendant la découverte. La garde mémoire, les profils et budgets s'appliquent à Ollama également. Le logiciel ne lance, n'installe, ne télécharge et n'arrête aucun runtime tiers automatiquement. Aucun Ollama ni llama-server ni cache de modèles trouvé dans Work. Le test HTTP synthétique sur les deux ports est vérifié, pas l'inférence d'un vrai moteur.

Pour la future validation Windows, envisager Ollama depuis son site officiel (https://ollama.com/download/windows) ou llama.cpp depuis son projet officiel (https://github.com/ggml-org/llama.cpp), après vérification licences, version, empreinte, espace disque et modèle léger compatible. Limiter le serveur à la boucle locale, ne pas exposer ses ports au réseau. Détection explicite après démarrage. Choix de modèles par benchmark sur 8/16/32 Go ; ne pas déduire une performance du seul nombre de Go.

## Vérifications

| Contrôle | État | Preuve |
|---|---|---|
| Typecheck node/web et lint | PASS | tsc et ESLint |
| Vitest | PASS | 443/443, 78 fichiers (9 tests nouveaux) |
| Tests ciblés après précision du consentement | PASS | 22/22, IPC et écran IA |
| Build | PASS | electron-vite build |
| Découverte et transport localhost | PASS | Deux serveurs synthétiques, 8080 et 11434 (deux appels chacun) |
| Gemini/Groq/OpenRouter réels | BLOCKED | Clés non fournies, offres et quotas non vérifiés |
| Inférence locale réelle, benchmark 8 Go | BLOCKED | Runtime et poids de modèle absents |
| DPAPI, robot Electron et installateur Windows V2 | NOT RUN | Aucun candidat V2 |
| Phase 15 | BLOCKED | Gérer le cycle de vie des moteurs locaux, validation des modèles, contrôle de coût réel, benchmark matériel et expérience Windows avant passage phase 16 |

Pas de dépendance ajoutée, aucune migration, aucun modèle ou binaire téléchargé, aucun compte créé. Branches V1 et main inchangées. La construction locale réutilise les dépendances RC.6 déjà installées ; pas de nouveau job CI.
