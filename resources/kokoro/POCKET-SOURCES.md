# Pocket TTS, voix françaises

- Poids : Pocket TTS, © Kyutai, licence CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Source : https://huggingface.co/kyutai/pocket-tts
- Conversion ONNX int8, six couches (modifiée par rapport à l’original) : https://huggingface.co/zephxs/pocket-tts-onnx-fr-6l, révision 4be5c3891d34ad47cce9e0c12194b5d03fa10f05, archive SHA-256 ce3f8bfd232847936912d0f5a62365ae71ea8786a0e7d44e5ddf8a62bb32de96
- Voix de référence Estelle et Fabien : https://huggingface.co/Duf-1/pocket-tts-sherpa-onnx, révision d92afeb9a95280981a81ab4af17f5fd665312419, archive SHA-256 e8ade9d1043dfec6e5d0e85770171cf5363d2def53196e9c19dbb1624095f9ef
- Moteur : le même Sherpa-ONNX 1.13.8 que Kokoro.

« Ma voix » utilise un enregistrement fait dans SCPT par la personne elle-même. Le fichier reste dans le dossier privé de l’application, n’entre dans aucun projet et peut être supprimé à tout moment. Utiliser la voix d’une autre personne demande son accord explicite.

Réglage retenu le 22 décembre 2026 : réseau principal int8, réseau de flux et décodeur en précision complète, quatre pas, température 0,5. Sur 60 phrases par réglage relues par Whisper medium, l’ancien réglage donnait 13 phrases fautives et le nouveau 1. La cause principale était l’apostrophe courbe, inconnue du modèle. Une réécoute humaine reste nécessaire.

Mesure sur une machine Linux à deux fils : environ 0,35 seconde de calcul par seconde de voix.
