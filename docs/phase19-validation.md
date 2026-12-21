# SCPT V2 Preview · Phase 19

## Résultat du 21 décembre 2026

[Exécution Windows x64](https://github.com/DANIELKIKUNDA/SCPT/actions/runs/50886323698) · [Code testé](https://github.com/DANIELKIKUNDA/SCPT/commit/7e298fad325a9419035af35ab54f0dbf387366f3) · version 2.0.0-alpha.20

Le scénario a annulé une tâche de rendu à 56 % et relancé la même tâche. Le deuxième essai a réutilisé 11 blocs vérifiés sur 20. L’export final et la lecture hors ligne dans Edge ont abouti.

| Contrôle | Résultat |
|---|---|
| TypeScript, lint, tests | 733 tests réussis |
| Mise à jour de la 18.17 | Dossier et inscription Windows conservés, projet rouvert |
| Cours | Loi d’Ohm, 25 scènes, 16 exercices |
| Durée | 389,2 s |
| Vidéo | H.264, 1920 × 1080, 30 images/s |
| Son | AAC, 48 kHz |
| Temps écoulé du début de composition à la vérification du rendu intermédiaire | Environ 23 min 23 s, interruption comprise |
| Lecteur hors ligne | Questions, corrections, réécoute et reprise dans Edge |

## Mesures et limites

La machine Windows disposait de 16 379 Mio de mémoire physique. La somme des mémoires résidentes des processus déclarés par Electron a atteint 403 Mio sur 94 relevés espacés d’environ 15 secondes. Cette mesure exclut les processus externes que l’API Electron ne recense pas. Le processus principal a atteint 104 Mio aux contrôles de blocs. La mémoire système libre minimale observée à ces contrôles était de 13 290 Mio. Ces relevés ne donnent pas le pic de consommation de l’ensemble de la chaîne.

Le film du test utilise des schémas calculés, sans images externes. Le chargement sélectif des images est couvert séparément par un test automatisé. Le scénario Windows simule une annulation logicielle et une relance. La coupure de courant, le comportement thermique et la stabilité sur une machine physique de 8 Go restent à vérifier. Aucun gain de temps par rapport à la version précédente n’est revendiqué.

## Utilisation

Dans Rendus, cliquez sur **Relancer** sur la tâche existante. Si les sources restent identiques, le moteur réutilise les blocs de 20 secondes dont l’empreinte et les caractéristiques vidéo sont valides. Un bloc inachevé ou invalide est recalculé. Les anciens blocs de la 18.17 sont écartés au changement de moteur.

Le calcul d’une composition et l’encodage final sont mis en file pour limiter la concurrence. Le moteur lit les images du bloc courant. Chaque cache multimédia configuré est plafonné à 64 Mio pour les machines de 9 Gio ou moins, 128 Mio au-delà. Si la mémoire libre est inférieure à 640 Mio au contrôle, le moteur attend jusqu’à 30 secondes. Fermez les applications inutiles et relancez la tâche en cas d’échec. Le contrôle d’espace disponible réserve 384 Mio, plus la taille des blocs avant assemblage.

## Empreintes relevées dans le journal Windows

- Installateur Windows x64, 497 673 511 octets, SHA-256 `39491e1b32fe52d7420dd2eda8f0ab8284355e5cc01c1ed1f84b3eca49eec596`
- Film, 17 509 813 octets, SHA-256 `39b69349f7e1e33d96f0076790a874f75b69293d1b486112446358092e8d4077`
