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

## 1er janvier 2027 · Contrôle du MP4 et du banc de mesure

Les recherches GitHub Actions par révision pour `de83311`, `376b81f` et `72855d0` ne renvoient aucune exécution à ce stade. Aucun journal Windows de ces révisions n’est disponible. Le succès historique de la phase 20 ne valide pas ces changements.

Le robot lisait le fichier vidéo entier en mémoire pour comparer son empreinte, puis recommençait pour le dossier de classe. Il utilise désormais un tampon de 256 Kio. Comparaison Linux sous Node 24.24.0 sur le MP4 de contrôle de 48 385 134 octets. Cinq processus indépendants par méthode en alternance, mesures médianes sur une vérification.

| Méthode | Pic résident du processus Node | Durée |
|---|---:|---:|
| Lecture complète | 83,1 Mio | 61 ms |
| Tampon réutilisé | 37,2 Mio | 39 ms |

Les dix empreintes SHA-256 concordent. Le gain de 45,9 Mio concerne le vérificateur isolé. Il ne mesure ni la mémoire globale du studio ni la vitesse de composition.

Le robot sépare maintenant les tentatives d’un même journal et vérifie l’ordre et le nombre des blocs de la dernière tentative. Des journaux synthétiques ont permis de vérifier le refus de blocs manquants, répétés, inversés ou réutilisés seulement lors d’une tentative antérieure. Le décompte des blocs économiques repose sur les images décodées. Par exemple, une durée de 300 001 ms arrondie à 9 000 images à 30 images/s donne 30 blocs de 10 s, alors que le calcul direct en millisecondes en attendait 31.

Le contrôle local FFmpeg a décodé les 11 676 images et la piste audio du MP4 de contrôle. Deux essais négatifs ont rejeté une vidéo sans son et une copie tronquée. Les essais utilisent le film de contrôle issu du cours existant. La compilation Windows, les modèles natifs et le parcours complet restent à vérifier.

## 1er janvier 2027 · Journaux Windows retrouvés

Pour rechercher les exécutions par commit, préciser explicitement **event = push**. Sans ce filtre, le connecteur a renvoyé une liste vide même pour les exécutions existantes.

Les deux profils Windows de chacune des révisions [de83311](https://github.com/DANIELKIKUNDA/SCPT/actions/runs/53041003329), [376b81f](https://github.com/DANIELKIKUNDA/SCPT/actions/runs/53041224165), [72855d0](https://github.com/DANIELKIKUNDA/SCPT/actions/runs/53041410794) et [ee84e6a](https://github.com/DANIELKIKUNDA/SCPT/actions/runs/53059681684) ont échoué à la préparation du modèle Kokoro, avant le parcours Electron. Les huit journaux signalent une empreinte incorrecte au premier appel d’installation. Sur ee84e6a, les essais du cache simulé et de la reprise avec FFmpeg passent sous Windows avant cette erreur.

Le banc de qualification autorise désormais une source de secours pour le modèle seul. En cas de divergence, l’archive est rejetée. Le contrôle s’appuie sur la taille et l’empreinte SHA-256 déjà inscrites dans le téléchargeur de la version alpha.24. Le script extrait uniquement le modèle de l’installateur vérifié, sans l’exécuter. Le modèle doit porter l’empreinte de provenance attendue et contenir ses fichiers obligatoires. Les empreintes des dépendances n’ont pas changé. Le comportement reste strict hors de ce banc.

Contrôle local du découpage de l’installateur de phase 19 avec le même format NSIS, puis extraction avec libarchive. Les 378 fichiers correspondent à l’extraction de référence. Le test rejette un faux installateur et un téléchargement incomplet. La validation de la source alpha.24 et du parcours Windows nécessite les résultats de la nouvelle révision.
