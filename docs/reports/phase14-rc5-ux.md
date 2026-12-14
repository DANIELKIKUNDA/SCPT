# RC.5 — retour utilisateur MRU : ergonomie, narration et minutage

Base RC.4 : `903ec4649429cbdd9c942b67428b24e41a144d17`.

Retour terrain : le premier cours MRU comporte dix scènes, les formules et le graphique sont fonctionnels après sélection du bon type. Les voix Piper disponibles étaient jugées peu naturelles et intermittentes. La correction d'une scène imposait sa recréation ; le menu Mes projets ne naviguait pas depuis l'accueil.

Décisions UX : navigation directe explicite (catalogue et recherche locale), préservation d'identité des scènes lors d'une conversion, commandes Monter/Descendre alternatives au glisser-déposer, aide de démarrage selon le contexte. Ces patterns s'appuient sur la visibilité du statut, la reconnaissance plutôt que le rappel, le contrôle utilisateur et la prévention des erreurs. L'identité visuelle SCPT est conservée.

Kokoro est ajouté comme option locale, avec Piper toujours disponible. Le processus isolé utilise des buffers copiés compatibles Electron, des segments courts, un plafond de crête numérique, deux threads et un cache temporaire vérifié. La génération avec minutage par scène mesure les durées réelles ; l'utilisateur peut appliquer les durées sans changer les textes, identifiants ni médias. Les textes inchangés sont réutilisés si le cache est disponible. Les sous-titres et les pauses pédagogiques restent à vérifier.

## Preuves locales

| Contrôle | État | Preuve |
|---|---|---|
| TypeScript et lint | PASS | pnpm typecheck ; pnpm lint |
| Vitest | PASS | 393/393, 72 fichiers |
| Build | PASS | pnpm build |
| Electron réel | PASS | 20/20, vrai Electron Linux avec Kokoro |
| Menu Mes projets, conversion et persistance | PASS | robot, catalogue direct, type retrouvé après réouverture |
| Restauration du prototype | PASS | robot, récupération après modification |
| Kokoro réel et minutage | PASS | extrait français PCM 24 kHz, génération par scène du robot |
| Cache local | PASS | WAV identiques après nouvelle génération, SHA-256 2687e09ad70887f72ad875b6ea1eb2f730d961c3ef73dec2b299f43c0e4b823f |
| Diction naturelle du nouveau moteur | NOT RUN | écoute subjective sur le vrai cours MRU à valider par Daniel |
| Packaging Windows et E2E installé | PASS | CI Windows 60/60, Electron installé 21/21 |
| Installation interactive sur le PC de Daniel | MANUAL WINDOWS VALIDATION REQUIRED | vérifier projet MRU sauvegardé, écouter et appliquer le minutage |
| Redistribution publique | BLOCKED | obligations Remotion et binaires tiers, y compris les nouvelles notices Kokoro |
| Gel 1.0.0 | BLOCKED | maintien du candidat RC.5 |

L'essai local Python a généré un extrait français de 11,704 s en 19,2 s, 403 Mio de pic RSS, crête 0,49 ; ces mesures ne sont pas un benchmark Windows ni une garantie subjective d'intelligibilité. Deux scènes (1,435 s et 1,758 s) ont produit 3,193458 s de WAV. L'ancienne tentative Sherpa 2.0 ne prenait plus en charge la phonémisation eSpeak de la même manière ; version 1.13.8 épinglée. Un premier test Electron a détecté l'interdiction des buffers externes ; corrigé avec `enableExternalBuffer: false` (aucune protection affaiblie). Le catalogue avait conservé un filtre masquant le projet restauré ; remise à zéro du filtre après fermeture et restauration, puis suite 20/20.

La mise à jour ne change pas le schéma SQLite des scènes ou des narrations. Les preuves concernent des projets synthétiques, pas le profil physique de Daniel. Le canal personnel ne sera actualisé qu'après livraison effective et contrôlée.

## Validation Windows et livraison

Le [run 49107862069](https://github.com/DANIELKIKUNDA/SCPT/actions/runs/49107862069) du commit `042c34821b9839e45dd37387c6956f7e0632d761` a réussi : 393/393 tests, 60/60 vérifications NSIS, 21/21 parcours Electron installé, génération/écoute Kokoro et minutage, conservation du prototype Phase 13 (SSIM 1). Installation et désinstallation silencieuses PASS. Le Setup privé a été sauvegardé et vérifié. Taille : 497041891 octets. SHA-256 : `28bae418efe1375c6b77f83d932c2d40992fdcc793cd487fa05836d92be653da`. Le canal personnel a été actualisé après sauvegarde.
