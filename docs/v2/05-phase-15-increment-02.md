# Phase 15 — Incrément 02 : contrôle des ressources et découverte locale
13 décembre 2026. Base `c6739078643c0b93177823397065e0bb7382ec45`. Phase 15 reste active, aucun développement en phase 16–27 ni modification RC.6.

## Capacités
- Profils explicites économique (par défaut, 1 000 caractères de question, 256 tokens de sortie demandés) et standard (2 000 caractères, 1 024 tokens). Le plafond est transmis au fournisseur ; ce n'est pas une garantie sur la facturation, les tokens de raisonnement ou la taille réelle de réponse. Le schéma et le routeur appliquent les restrictions, le dialogue natif précise le plafond avant consentement.
- Garde locale : refus sous 768 Mio de mémoire libre pour le profil économique, sous 1 536 Mio pour le standard. Seuils heuristiques de précaution, pas un calcul de la mémoire requise par un modèle ni une garantie de fonctionnement sur 8 Go. Pas de blocage par la garde locale pour Gemini. L'utilisateur doit démarrer un modèle compatible séparément ; il n'est pas installé ni géré par SCPT.
- Budget par processus/session : 10 tentatives cumulées, 4 096 tokens de sortie **réservables**, décomptés avant transfert ; conservation des réservations même sur erreur ou annulation. Aucun retry/fallback ni demande automatique. Affichage du budget restant et du nombre de tentatives locales/distantes, sans journaliser prompts, réponses ou clés. Ce budget est remis à zéro au redémarrage ; aucun plafond de facturation monétaire ni quota persistant n'est prétendu.
- Découverte locale volontaire via GET fixe `http://127.0.0.1:8080/v1/models`, limite 5 secondes et 64 Kio, redirections refusées, schéma borné, alias valides dédupliqués ; identifiants non compatibles (par exemple chemins de modèles) ignorés, utiliser un alias de serveur simple. Aucun envoi de clé, prompt ou document, aucune inférence. Bouton dans le dialogue IA.
- Annulation d'une confirmation native en cours : empêche l'envoi même si le dialogue est accepté après annulation. Les changements de clé sont bloqués pendant confirmation, découverte et requête.
- Aucun changement de version, lockfile, bibliothèque ou base SQLite. Les limites existent côté main, pas seulement dans l'interface.

## Vérification réelle du transport
```sh
mkdir -p dist/phase15
node_modules/.bin/esbuild src/main/ai/http-adapter.ts src/main/ai/local-discovery.ts --bundle --platform=node --format=esm --packages=external --outdir=dist/phase15 --out-extension:.js=.mjs
node scripts/phase15-loopback-smoke.mjs
```
Serveur synthétique Node sur le port 8080 local : GET liste, POST JSON, vérification de deux appels, sans clé ni accès distant. PASS. Ce n'est pas un test d'un LLM réel. Lancer seulement si le port est libre.

## Restant
Pas de disponibilité Gemini/Groq/OpenRouter ou quotas gratuits confirmés, aucun appel réel initié, aucun modèle local préinstallé. Le choix et les licences du runtime, la gestion des processus et téléchargements à la demande, le benchmark sur Windows 8 Go et plus, limites persistantes éventuelles, test API volontaire avec clé utilisateur et validation DPAPI/installation Windows restent dans la phase 15. Aucune nouvelle release ni consommation de services IA ou de CI GitHub pour cet incrément.

## Bilan de l'incrément
| Contrôle | État | Preuve |
|---|---|---|
| Typecheck node/web et lint | PASS | Commandes locales tsc/ESLint réussies |
| Vitest | PASS | 434/434, 78 fichiers ; 10 tests supplémentaires |
| Build | PASS | electron-vite build |
| Transport local | PASS | découverte et réponse de serveur synthétique sur localhost |
| Inférence Gemini ou modèle local réel | BLOCKED | clé/runtime/modèle non fournis |
| Windows physique, packaging V2, scénarios E2E | NOT RUN | Aucun candidat distribuable |
| Certification Phase 15 | BLOCKED | gates restantes décrites ci-dessus |
