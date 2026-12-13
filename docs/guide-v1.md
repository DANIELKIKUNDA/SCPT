# Prendre en main SCPT V1

## Installer le studio

Le poste cible est Windows 11 x64. Le dimensionnement prévu est de quatre cœurs, 8 Go de mémoire, 10 Go libres **hors projets** et un écran de 1366 × 768. Pour travailler en 1080p, la configuration recommandée est de six cœurs, 16 Go de mémoire, un SSD avec 30 Go libres et un écran de 1920 × 1080. Le rendu et les copies de sécurité requièrent de l’espace supplémentaire. Ces configurations sont des objectifs du produit.

Utilisez l’installateur correspondant au candidat approuvé par votre établissement. Vérifiez son empreinte SHA-256 lorsqu’elle est fournie. Ouvrez **SCPT Setup 1.0.0-rc.6.exe**, choisissez l’installation pour votre compte et confirmez le dossier. Démarrez **SCPT** depuis le Bureau ou le menu Démarrer. L’utilisateur final peut travailler sans Node.js, pnpm ni dépôt source. Prévoyez Google Chrome installé localement pour le rendu. Un administrateur peut indiquer un autre exécutable Chromium compatible avec la variable `SCPT_RENDER_BROWSER`.

## Préparer la première leçon

1. Sur l’accueil, choisissez **Créer l’exemple « Les logarithmes »** pour ouvrir une copie personnelle des dix scènes. Elle contient le texte des voix, les formules et les six points de la courbe. La prise audio, les sous-titres minutés et les exports se produisent sur le poste.
2. Pour partir d’une page vide, choisissez **Nouveau projet**, puis renseignez le titre et le type de vidéo dans la fenêtre centrale. Cliquez sur **Continuer**, puis précisez l’objectif, le public et la langue source. Cliquez sur **Créer et ouvrir**.
3. Choisissez un type et ajoutez une scène avec **Nouvelle scène**. Modifiez le titre, le contenu visible, la durée en millisecondes, la transition et le texte à lire. Les scènes acceptent le texte, les formules KaTeX, les diagrammes, le code et les images. La liste sert à les remettre dans l’ordre.
4. Dans **Médias**, cliquez sur **Importer un média**, choisissez le fichier et renseignez ses droits. Pour l’afficher, sélectionnez une scène image et cliquez sur **Associer**. Si un fichier interne est signalé manquant, utilisez **Remplacer**. Le studio conserve une copie de la source dans le projet.
5. Utilisez **Sauvegarder** ou **Ctrl+S**. Attendez **Sauvegardé**. Le studio enregistre aussi les modifications après une courte pause. **Projets** ferme le projet puis revient au catalogue.

## De la voix au MP4

| Étape | Action et résultat attendu |
|---|---|
| Narration | Dans **Narration**, relisez le texte, sélectionnez SIWIS, Voix claire ou Voix grave, puis choisissez **Générer la voix**, ou importez une voix WAV/MP3. Écoutez les prises et sélectionnez la prise finale. |
| Sous-titres | Cliquez sur **Synchroniser**, corrigez les segments et leurs temps, puis **Valider**. La piste validée peut être exportée en SRT ou VTT. Après un changement de voix, resynchronisez-la. |
| Aperçu | Dans le lecteur, choisissez **Scène** ou **Projet**. Utilisez **Lecture**, **Pause**, **Début** et les zones sûres pour vérifier les titres et sous-titres. |
| Formats | Dans **Formats**, créez la déclinaison 16:9 (1920 × 1080), 9:16 (1080 × 1920) ou 1:1 (1080 × 1080). Vérifiez l’aperçu, validez la déclinaison puis marquez-la **Prête**. Après modification de la source, revérifiez sa version. |
| Rendus | Lancez le rendu de la déclinaison prête. Gardez le studio ouvert, consultez la progression ou annulez la tâche. Après incident, consultez son diagnostic et relancez-la depuis le projet. |
| Export final | Sélectionnez le rendu terminé et cliquez sur **Créer le MP4 final**. Attendez la vérification FFprobe. Ouvrez le fichier ou son dossier. Le résultat prévu est une vidéo H.264 avec audio AAC 48 kHz. |

Les flèches gauche et droite parcourent les onglets de production. Début et Fin sélectionnent le premier et le dernier. Les préférences permettent de choisir le thème et de réduire les animations.

## Protéger ou déplacer ses projets

**Fiabilité** permet de lancer un audit et de créer un point de récupération. Pour restaurer un projet, attendez la fin des tâches actives, choisissez le point voulu et utilisez **Restaurer**. Le studio contrôle l’intégrité et crée un point de sécurité avant la restauration. Rouvrez le projet et vérifiez les scènes et les médias.

Pour une copie indépendante du disque, fermez tous les projets, quittez SCPT et copiez **tout le profil**. Dans une installation Windows ordinaire, recherchez sous `%APPDATA%` le dossier SCPT contenant `scpt-catalog.sqlite` et `projects`. Dans chaque dossier de projet figurent `project.scpt.json`, `database/project.sqlite` et les sous-dossiers de médias, voix, sauvegardes et rendus. Le catalogue est nécessaire pour retrouver les projets dans l’accueil. Sur un nouveau poste, conservez d’abord une copie du profil de destination, puis restaurez la copie complète dans le profil SCPT fermé. Copier uniquement un MP4 permet de lire la vidéo, mais le montage exige les données du projet.

## Dépannage

| Symptôme | Action |
|---|---|
| Le projet ne s’ouvre plus après une interruption | Conservez une copie du profil fermé avant toute intervention. Au prochain démarrage, consultez **Fiabilité** et le dernier point disponible. Un manifeste d’une version ultérieure exige une version compatible du studio. |
| Un média manque après déplacement | Rouvrez **Médias**, sélectionnez **Remplacer**, puis vérifiez la scène et les droits. |
| La génération vocale échoue | Vérifiez la présence du moteur et de la voix dans l’installation. Réparez l’installation ou importez une narration WAV/MP3. |
| Le rendu ne démarre pas | Vérifiez la disponibilité de Chrome local, la prise finale et l’état **Prête** de la déclinaison. Après une édition, régénérez la déclinaison devenue obsolète. |
| Export interrompu ou espace insuffisant | Libérez de l’espace sur le disque du profil, conservez les médias et les sauvegardes, puis relancez l’export. **Fiabilité** permet de nettoyer les fichiers temporaires lorsque les tâches sont arrêtées. |
| Diagnostic nécessaire | Consultez le diagnostic de la tâche. Le journal du studio installé se trouve sous `logs/scpt.log` dans le profil. Les journaux peuvent contenir des noms de fichiers locaux. |

Le périmètre V1 et les contrôles encore ouverts sont détaillés dans le [rapport du candidat](reports/scpt-v1-final-certification.md).


### Assistant et mises à jour

Dans l'atelier de production, activez ou masquez l'assistant selon votre
préférence. Les boutons Précédent et Suivant permettent de parcourir les
sept outils sans obligation de terminer chacune des étapes. Agrandir les
outils libère l'espace de travail et Afficher les scènes restaure les
panneaux. Les contenus défilent à l'intérieur de la fenêtre. Dans le menu
Aide, Premiers pas explique le parcours et Vérifier les mises à jour consulte
le numéro du dernier candidat personnel. La vérification exige Internet,
les fonctions essentielles restent locales. Le Setup privé est fourni
séparément. Fermez le logiciel avant de l'installer et conservez une copie
de sauvegarde de vos projets.

**Affichage :** le bouton Taille normale restaure la fenêtre et le zoom. F11 bascule le plein écran, Échap le quitte et Ctrl+0 restaure la taille normale.

### RC.5 : navigation et narration

**Fichier → Mes projets** (Ctrl+Maj+O) ouvre directement le catalogue, sans devoir défiler jusqu'à celui-ci. La recherche est locale ; les projets ne sont ni déplacés ni supprimés. Dans une scène existante, utilisez **Type de scène** pour changer entre texte, formule, image, diagramme et code sans changer son identifiant. Les boutons Monter et Descendre offrent une alternative au glisser-déposer.

Kokoro (voix française) est un moteur local supplémentaire, chargé uniquement lors de la génération. Les voix Piper et les enregistrements existants restent disponibles. Pour une narration enregistrée dans chaque scène, cliquez sur **Reprendre le texte des scènes**, puis **Générer avec minutage par scène**. Écoutez la prise, sélectionnez-la, et cliquez sur **Adapter les durées des scènes** si vous souhaitez appliquer les durées mesurées. Cette action modifie les durées, pas les contenus. Les segments inchangés sont réutilisés depuis un cache temporaire local ; après nettoyage, ils sont régénérés. Les sous-titres doivent être vérifiés séparément. La qualité subjective de diction doit être validée sur un vrai cours, et les pauses pédagogiques peuvent nécessiter des ajustements manuels.

### RC.6 : PC modestes et reprise du rendu

Le rendu conserve la résolution du format validé. Il traite une image à la fois, encode avec un nombre de threads limité et divise la vidéo en blocs de 20 secondes. Les blocs terminés sont contrôlés et gardés temporairement dans le projet ; une relance de la même tâche avec les mêmes sources peut les réutiliser. Les blocs incomplets ou altérés sont recalculés. La reprise RC.5 ne peut pas récupérer des blocs que RC.5 n'avait pas créés. L'ouverture d'un projet peut relancer automatiquement une tâche interrompue ; ne rouvrez pas le projet sur un ordinateur encore instable ou brûlant. Le nettoyage manuel des temporaires peut supprimer les blocs d'une tâche inactive. Prévoyez de l'espace pour le rendu, les blocs et l'export.

La préparation est plus économe en parallélisme mais peut durer plus longtemps ; elle ne remplace pas le diagnostic d'un appareil qui s'éteint seul. Ne désactivez jamais ses protections thermiques. La résolution 720p et un mode de rendu sur une autre machine ne font pas partie de ce candidat.

Dans **Sous-titres**, le zoom 1×/2×/4×/8× permet de parcourir une longue chronologie sans superposer les segments. Cliquez sur un segment pour retrouver son éditeur. Les panneaux Sous-titres, Formats et Rendus utilisent des couleurs adaptées au thème actif.
