# SCPT — Studio de Création Pédagogique et Technique

SCPT permet à un enseignant de composer une leçon, de la narrer et d’en exporter une vidéo MP4 sur son ordinateur. Le catalogue et les projets utilisent SQLite. Le studio, les voix et les médias fonctionnent localement. Le rendu utilise un navigateur Chromium disponible sur le poste.

**Cible Windows 11 x64 · Version candidate 1.0.0-rc.1.** Le verdict de la Phase 14 et les réserves de distribution figurent dans le [rapport de certification](docs/reports/scpt-v1-final-certification.md).

- [Installer et utiliser le studio](docs/guide-v1.md)
- [Ressources distribuées et licences](docs/distribution-v1.md)
- [Manifeste de la Phase 14](PHASE14_PATCH_MANIFEST.md)
- [Preuves historiques du prototype « Les logarithmes »](docs/reports/phase13-prototype-validation.md)

## Développement et vérification

Installez Node.js 24.x, pnpm 9.15.9 et la chaîne native de compilation pour SQLite (Python et outils C++). Lancez les commandes depuis la racine du dépôt.

```sh
pnpm install --frozen-lockfile
pnpm env:check
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm test:e2e:electron
```

`pnpm dev` ouvre le studio. Les scripts choisissent l’ABI SQLite de Node pour Vitest et celle d’Electron pour le studio. Exécutez les opérations qui changent cette ABI l’une après l’autre.

Sur Windows x64, `pnpm package:win` prépare la composition Remotion puis l’installateur NSIS dans `dist/`. `pnpm verify:win-package` exige les artefacts. L’option `--config-only` contrôle uniquement les paramètres. Le scénario de référence se lance avec `node scripts/run-phase13-prototype.mjs` et utilise un profil de validation séparé dans `dist/phase13/`.

SCPT est un logiciel propriétaire. Les composants tiers conservent leurs conditions respectives.
