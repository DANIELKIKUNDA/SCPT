# SCPT · Essais du 31 décembre 2026

Base de travail `283e631`, moteur de la version 2.0.0-alpha.24. Branche de qualification uniquement. Le numéro de version et le canal de mise à jour restent inchangés.

## Narration

Le processus vérifie les phrases en cache avant de charger le moteur natif. Une phrase absente ou altérée déclenche l’initialisation une seule fois. Le fondu intervient après écriture du cache, dans le tampon privé de la phrase. Les WAV incomplets sont supprimés en cas d’échec du traitement. La fréquence reste de 24 kHz.

- `node scripts/check-narration-cache.cjs` contrôle les appels avec un synthétiseur simulé. Résultat local conforme pour les changements de voix, de référence, les répétitions, les pauses, les fondus, le cache corrompu, le fichier surdimensionné et la fréquence invalide. Le scénario à cache complet compte zéro chargement du module natif.
- Essai complémentaire Linux avec le son du film de phase 19 converti en mono PCM16 à 24 kHz puis réparti dans 39 entrées de cache. Même WAV après fondus et pauses, mêmes minutages. SHA-256 du WAV obtenu `bd1e9e743d5670f6a2ef869709efaa257a0ab16346429870b35fe2c066b01e4a`. Ancienne version avec initialisation native simulée, nouvelle version sans modèle. Cet essai ne mesure pas le coût réel du modèle.
- Après compilation Windows, `node scripts/check-real-cache.cjs dist/win-unpacked/resources/resources/kokoro` compare une synthèse avec une reconstruction isolée sans modèle. À vérifier sur Windows.

## Reprise et assemblage

Lorsque le dossier était relatif, le changement de répertoire de FFmpeg faisait résoudre deux fois le même préfixe. La liste de concaténation est maintenant fournie en chemin absolu, les noms de segments restent relatifs avec le contrôle de sécurité activé.

- Test de régression avec espace dans le chemin, bloc tronqué et troisième passage intégralement réutilisé. Commande `pnpm exec vitest run src/contexts/projects/infrastructure/rendering/relative-checkpoints.test.ts`.
- Essai Linux avec le code TypeScript de reprise, FFmpeg et FFprobe système via un adaptateur Node. Le film fourni en phase 19 sert de source pour fabriquer les blocs H.264. Le test utilise ces blocs préparés à la place du calcul des scènes Remotion. Arrêt après 22 blocs sur 39, troncature du troisième bloc, reprise de 21 blocs, remplacement de 18 blocs dont les 17 restants. Passage suivant avec 39 réutilisations. Décodage intégral du flux vidéo de 11 676 images à 30 images/s en 1920 × 1080.
- Le test court a également été exécuté localement avec les assertions Node et les exécutables système. La suite Vitest complète, l’installation et les essais de mémoire Windows restent à confirmer.

## Limites

Le profil économique conserve les blocs de 10 secondes, une image en traitement, le délai entre blocs et la réserve mémoire existants. Aucun gain global de RAM ou de durée annoncé avant mesure Windows. Une variante de lecture des images par petits blocs a été écartée après mesure du pic à la sérialisation.

Le workflow Windows de mémoire limitée vise les profils 8 et 4 Go sur machine hôte plus grande. Son résultat doit être vérifié sur la révision exacte avant toute diffusion. Il ne reproduit pas les contraintes thermiques du PC physique.
