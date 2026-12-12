# Avis des ressources natives

Ces textes amont complètent les notices Piper et CC BY 4.0 présentes dans
`resources/piper/LICENSES` et `resources/voices`. `provenance.json` consigne
les adresses consultées et les empreintes des textes copiés sans modification.
`piper-runtime-sha256.json` identifie les binaires examinés.

Le moteur Piper porte une licence MIT, mais sa distribution inclut notamment
eSpeak NG sous GPLv3. La licence MIT du moteur ne remplace pas celle des DLL.
ONNX Runtime 1.14.1, fmt 10.0.0 et spdlog 1.12.0 sont les versions déclarées
par les fichiers de construction amont du moteur et de sa phonémisation.
Les notices libtashkeel et piper-phonemize proviennent de leurs dépôts amont.
Le modèle arabe est exclu du paquet. Piper ne l'active que pour la voix
eSpeak ar, comme indiqué dans https://github.com/rhasspy/piper/blob/2023.11.14-2/src/cpp/main.cpp#L165
La licence du code libtashkeel n'établit pas à elle seule celle du modèle ORT.

La fiche de la voix précise SIWIS, CC BY 4.0 pour le jeu de données, et le
modèle de départ Hi-Fi TTS `en_US-hifi-tts-92-medium`, voix Cori Samuel.
Le catalogue Piper Voices se déclare MIT et Piper précise ne pas imposer
de restriction supplémentaire aux modèles. Ces références et les fichiers
de voix doivent rester ensemble.

FFmpeg Windows installé par `ffmpeg-static@5.3.0` est le build Gyan
`6.1.1-essentials_build-www.gyan.dev`, sous GPLv3. Son README complet donne
sa configuration et la révision source FFmpeg `e38092ef93`.
Les exécutables FFmpeg/FFprobe du compositeur Remotion ont une provenance
distincte. Leurs versions doivent être vérifiées séparément.

**La collecte de notices n'est pas une certification de redistribution.**
La fourniture des sources correspondantes des binaires GPL, leurs scripts
de construction restent des
conditions de diffusion publique à résoudre. Le paquet candidat demeure
réservé aux contrôles internes tant que ces conditions ne sont pas établies.
Voir `docs/distribution-v1.md` dans le dépôt SCPT.

Les références SPDX 3.27.0 sont les textes types complémentaires. GPL version 2
correspond au minimum indiqué pour FFmpeg de Remotion (GPLv2+), LGPL version 3
à libvips (LGPLv3+), WTFPL à truncate-utf8-bytes. Les mentions « ou ultérieure »
restent applicables. Le texte MIT générique accompagne les paquets déclarés MIT
dont le texte manque, notamment react-katex et des sous-paquets Remotion.
L'inventaire donne les auteurs déclarés. Un texte type ne permet pas d'établir
le titulaire des droits. Ces dossiers restent signalés pour examen.
