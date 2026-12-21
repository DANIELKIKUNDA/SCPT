# SCPT V2 Preview 18.8 · 2.0.0-alpha.11

Dans Cours en scènes et Ateliers, l’option « Exercice résolu en 5 étapes » est disponible pour la loi d’Ohm, le mouvement uniforme, la cylindrée unitaire, les engrenages et le transformateur. Les étapes conservent les calculs précédents et révèlent la réponse à la fin. La présentation habituelle reste disponible. Les anciennes scènes sans option conservent leur présentation.

Les inconnues calculées sont respectivement l’intensité, la distance, la cylindrée, la vitesse de sortie et la tension secondaire. Les modèles utilisent un circuit résistif, une vitesse constante, un piston cylindrique, des engrenages extérieurs et un transformateur idéal. Les vitesses des schémas sont pédagogiques. Les valeurs sont arrondies à deux décimales au besoin. Les engrenages supposent 600 tr/min en entrée et le transformateur 24 V au primaire.

Conservez une ligne de narration par étape. Une nouvelle synthèse avec minutage est nécessaire après une modification des données ou de la narration. Vérifiez toute narration personnalisée avant le rendu.

## Validation

- Source Windows 080e6df7f255656efa30ebbcf9361d0e9c350b2d · exécution 50769216480. Compilation, lint et 677 tests réussis.
- Mise à jour Windows x64 depuis 2.0.0-alpha.10 avec la même inscription NSIS, une seule installation V2 et réouverture du projet témoin.
- Contrôles locaux sur 7 380 états graphiques couvrant les cinq sujets, les valeurs limites, les deux orientations et les mouvements réduits.
- Test Electron du cours « Loi d’Ohm : U = 18 V, R = 6 Ω ». Vérification de l’absence de réponse à l’étape Formule. Repères vocaux en millisecondes 4158, 3144, 4852, 2053, 3219. Format et lancement du rendu par l’interface interne du logiciel puis export MP4 par le bouton de SCPT.
- Vidéo H.264 Full HD et AAC 48 kHz, 17,43 secondes. Vérification des cinq images et du signal audio. L’export a porté sur le circuit uniquement. Les performances d’une longue production sur un PC de 8 Go restent à mesurer. L’essai HTML autonome utilise un rythme indicatif sans voix.
- SHA-256 de l’installateur b7be286912e445f5e40aff5ec9ab223b7d9253624357c935eb8c2fd46be64a82.
- SHA-256 du MP4 0689c7fb10ef1d8a552064572dfc1b373f855ae9bf59cb64988aac14498834e3.
