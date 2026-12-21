# SCPT V2 Preview · Phase 18.3 · Sciences appliquées

21 décembre 2026 • Version personnelle 2.0.0-alpha.6 pour Windows x64

## Périmètre

Les six modèles ajoutés portent le total à 21. La cylindrée unitaire, les engrenages, les réactions d’appui et le moment maximal d’une charge ponctuelle décentrée, la transformation des tensions, l’addition binaire et la presse hydraulique sont paramétrables. Les scènes conservent les repères de narration introduits en 18.2. Un filtre par discipline facilite la recherche. Les six exercices avec correction sont fournis séparément dans la page HTML autonome.

## Contrôles

- [Application installée et mise à jour](https://github.com/DANIELKIKUNDA/SCPT/actions/runs/50723536493) · 634 tests réussis. TypeScript, ESLint, vérification du paquet, mise à jour depuis la version 18.2, même clé NSIS, une seule V2, même chemin et réouverture du projet. Vérification du changement de rapport d’engrenage de 20/40 à 20/30. Production et relecture de 28 repères vocaux Kokoro répartis sur huit scènes.
- [Rendus Remotion](https://github.com/DANIELKIKUNDA/SCPT/actions/runs/50723536498) · 63 images, une par modèle en paysage, portrait et carré. Contrôle automatique des dimensions et de la présence de dessin. Ces échantillons ne couvrent pas tous les textes modifiés par les utilisateurs.
- [Exercices interactifs](https://github.com/DANIELKIKUNDA/SCPT/actions/runs/50723775472) · Chrome en largeurs simulées de 390 et 1 280 pixels. Six réponses correctes, essais incorrects, réinitialisation et changement de paramètres dans les deux tailles.
- Contrôles numériques locaux sur 2 040 configurations de charge et les 256 couples d’entiers non signés sur quatre bits. Vérification géométrique de 8 856 dessins issus de 54 réglages avec et sans mouvements réduits.
- Démonstrations avec voix française issue du test Windows. Les six scènes durent 108,672 secondes pour la piste audio. L’extrait vertical dure 16,536 secondes pour la piste audio. MP4 encodés à 25 images/s et décodés intégralement pour contrôle. Les sous-titres sont déjà visibles. Les fichiers SRT permettent une reprise séparée du texte.

## Limites

Les vidéos ont été assemblées séparément avec les dessins de SCPT, les repères enregistrés, l’audio produit sous Windows et FFmpeg. L’export complet avec voix depuis le bouton de l’application reste à vérifier. Les tests ne mesurent pas les performances d’un PC de 8 Go. Les modèles sont des représentations idéalisées à but pédagogique. Les profils des dents, les enroulements, les dimensions et les vitesses d’animation ne doivent pas servir à construire ou dimensionner du matériel. La réalisation cinématographique et la refonte générale de l’interface restent à poursuivre.

Empreinte SHA-256 de l’installateur extrait · `a1f87ef9ff00e5a5b219e354a8871731dd7c717a806090d00dd61b1dd7937a4b`
