# RC.7 — droits des médias et réutilisation du rendu
Incident terrain du 14 décembre 2026 : le rendu MRU 1080p est terminé ; l'export demande de renseigner les droits. La correction administrative de ces droits changeait l'empreinte globale et rendait le rendu obsolète.

## Correction
- L'empreinte de version audiovisuelle ignore uniquement les droits et la version administrative du média. Les autres champs (checksum, statut, association, dimensions, etc.), scènes, narration et sous-titres restent contrôlés.
- L'empreinte historique utilisée par les sauvegardes reste inchangée ; les sauvegardes enregistrent toujours les droits.
- Migration transparente des empreintes héritées qui correspondent encore au contenu courant. Si l'ancienne empreinte ne correspond plus, aucune équivalence n'est inventée.
- Contrôle des droits à la demande, à la relance, en préparation et avant la livraison de l'export. Un média interdit, inconnu ou indisponible reste bloquant.
- Alerte en interface avant un nouveau rendu coûteux quand les droits sont non renseignés.
- RC.7 reste candidate privée ; canal personnel RC.6 inchangé tant que le nouveau paquet n'est pas effectivement vérifié et livré.

## Rendu MRU réalisé sous RC.6
Le rendu terminé est conservé. Si la version source a déjà été incrémentée dans RC.6, la seule correction du code ne prouve pas que ce rendu historique correspond au contenu actuel. La récupération de ce rendu précis nécessite une preuve indépendante (par exemple une sauvegarde antérieure au changement de droits et les hashes correspondants) ou un nouveau rendu. Ne jamais modifier arbitrairement les numéros de version ni retirer les contrôles d'intégrité ou de droits.

## Contrôles
Tests ciblés SQLite et export : PASS 26/26. Test composant de rendu : PASS 3/3 (après adaptation du mock IPC et ajout du scénario droits inconnus). Typecheck et lint : PASS. Build Electron : PASS. Suite complète : PASS 402/402 (73 fichiers). Packaging et validation Windows : NOT RUN à cette étape.
