
# Changelog

## v2.0.8

- Migration des capacités de PNJ : la suppression des anciennes capacités utilise l'opérateur `ForcedDeletion` de Foundry v14 à la place de la syntaxe `-=`, obsolète (avertissement dans la console, retrait prévu en v16).

## v2.0.7

- Confrontation (règle du livre, p. 34, centrale dans Écryme) : le jet d'une compétence du personnage lance 4d6, que le joueur répartit en deux dés d'Accomplissement (réaliser l'action) et deux dés de Préservation (jouer de prudence), en cliquant sur les dés pour les échanger ; il indique la difficulté ou l'opposition de chaque colonne. Les marges sont calculées (marge de réussite limitée par la compétence) et publiées dans le chat : effet réalisé, bonus au tour suivant (par tranche de 2) ou impact subi. La règle « Confrontations » est une option du système, désactivée au départ (jet simple 2d6) ; l'option « Magie et sciences occultes » y soumet les seules compétences occultes.
- Fenêtre de préparation du jet : titre « Jet : <compétence> », fond de parchemin et texte lisible (au lieu du fond prune foncé du thème) ; chaque trait occupe une ligne avec son nom sur toute la largeur et deux boutons « +valeur » / « −valeur » (un seul actif à la fois) à la place de la liste déroulante.
- Équipement : quatre listes (armes, armures, matériel, possessions) au lieu d'une seule, disposées sur deux colonnes (armes et matériel à gauche, armures et possessions à droite), chacune avec son bouton « + » qui crée un objet du bon type ; chaque ligne affiche directement la valeur, le poids et la quantité (et les dégâts ou la protection pour les armes et armures), sans ouvrir l'objet. Le type « Consommable » devient « Possession ».
- Fiche personnage : la première arme et la première armure de l'onglet Équipement sont rappelées dans l'en-tête, visibles depuis tous les onglets.
- Compétences : chaque catégorie affiche sa jauge à gauche et un bouton « + » à droite, qui ajoute une compétence libre (nom et valeur modifiables, jet par le d6, spécialisations rattachées, suppression avec confirmation), comme en v12. L'ancienne compétence libre unique du mental reste visible tant qu'elle est remplie.
- Fiche personnage : les étiquettes de l'en-tête ont une largeur fixe par colonne, pour que les champs (Nom, Univers de jeu, Arme ; Joueur, Partie, Armure) commencent au même endroit.
- Onglet Traits : plus d'espace entre le titre de la liste et le premier trait ; l'info-bulle des étoiles indique la valeur du trait.
- Fiche de PNJ : champs de l'en-tête alignés, zones de texte (description) lisibles au lieu du fond foncé du thème. Pas de bouton de jet : le MJ ne lance pas les dés, les valeurs de catégorie servent de valeurs d'opposition.
- Fiche de PNJ : trois onglets (Compétences, Traits, Background) pour que tout reste visible, fenêtre élargie, jauge en badge `x/10` dans le titre de chaque catégorie (clic pour la modifier, comme sur le personnage), occulte en 4ᵉ colonne à droite (les trois autres colonnes reprennent la place quand l'option est désactivée), champs Faction et Rôle plus larges.
- Fiche de PNJ : les « capacités » (nom et description, sans valeur) sont remplacées par des traits, comme sur le personnage (valeur de 1 à 3, étoiles, fiche de trait, bonus ou malus). Les capacités déjà saisies sont converties en traits de valeur 1 au premier lancement, puis effacées.
- Fiche personnage : la ligne « Règles optionnelles » quitte l'en-tête pour un cinquième onglet « Informations », qui liste les règles activées avec leur description.
- Fiche de trait : une seule page, sans onglets ; les zones de texte (description, effet, exemples de bonus et de malus, notes) sont compactes, avec les exemples de bonus et de malus côte à côte.
- Fenêtres du système (fiches, fenêtre de jet) : la barre de titre reprend le fond du thème et un titre clair, au lieu d'un gris translucide où le titre se lisait mal.

## v2.0.6

- Fiches d'acteur : l'avatar est de nouveau modifiable (portrait cliquable à gauche du nom, sur les quatre types de fiche).
- Fiche personnage : « Nom » et « Joueur » sur une seule ligne (le champ « Traits », redondant avec l'onglet du même nom, est remplacé par « Joueur » ; l'ancien texte n'est plus affiché).
- Équipement : l'onglet liste désormais de vrais objets (Items `equipment`) reliés au personnage, avec ajout, ouverture de la fiche et suppression ; les anciens emplacements texte non vides s'affichent avec un bouton « Convertir en objets ».
- Nouvel onglet « Background » (biographie en texte riche et notes) ; biographie et notes ajoutées aux fiches de PNJ, de véhicule et d'organisation ; faction, rôle, menace et notes du MJ ajoutés à la fiche de PNJ ; champ « Notes » ajouté aux fiches d'objet.
- Notes (acteurs, objets, notes du MJ) : même éditeur de texte riche que le background, au lieu d'un simple champ texte.
- Éditeurs de texte riche : remplacement de l'ancien éditeur, inopérant dans ApplicationV2, par l'élément `<prose-mirror>` (description des objets comprise).
- Enregistrer un éditeur de texte riche ne referme plus les autres éditeurs ouverts de la fiche (background et notes, description et notes d'un objet).
- Valeur des compétences : champ sans bordure, pas plus haut que la ligne de texte.
- Fiche personnage : deux champs « Univers de jeu » et « Partie » (scénario ou campagne) sous « Nom » et « Joueur ».
- Suppression de la case « Formé » des compétences : elle ajoutait +2 aux jets en doublon de la spécialisation (le seul bonus de +2 prévu par les règles). Les jets valent maintenant la valeur de la compétence, plus 2 si une spécialisation est choisie.
- Traits : les boutons « appliquer comme bonus / malus » disparaissent de l'onglet Traits. Le choix se fait à la préparation du jet, dans la fenêtre qui propose déjà la spécialisation : chaque trait du personnage peut y être pris en bonus (+valeur) ou en malus (−valeur) ; les traits retenus sont rappelés dans le message de chat.
- Message de chat d'un jet : affiche enfin le libellé de la compétence, la formule, le total et le niveau de résultat (critique, réussite, partielle, échec) ; le gabarit attendait d'autres variables que celles transmises.
- Fiche personnage : troisième ligne « Règles optionnelles » sous « Univers de jeu », qui liste les règles optionnelles activées dans les réglages du monde.
- Compétences : le nom n'est plus cliquable ; un picto de dé (d6) placé après la valeur lance le jet, ce qui est plus intuitif. Le jet de la compétence personnalisée fonctionne de nouveau et le message de chat reprend le nom saisi ; les libellés de compétences sont localisés dans le message.
- Règles optionnelles : celles qui ne sont pas encore implémentées (toutes sauf « véhicules » et « organisations ») sont signalées « à venir » dans les réglages ; elles s'ajouteront petit à petit.

## v2.0.5

- Onglets des fiches : onglets plats et translucides (toute la zone cliquable est teintée, soulignement sur l'onglet actif), sans lignes parasites au-dessus ni en dessous ; trait d'en-tête des fiches d'objet adouci.
- Fiche de trait (et autres fiches d'objet) : nom non tronqué, champs lisibles (texte sombre sur fond clair), libellés au-dessus des champs, fenêtre plus grande.
- Traductions : ajout des ~44 clés `ENGRENAGES.*` manquantes (titre « Traits », jets, notifications, réglages, inventaire…) en français et en anglais ; la clé `ENGRENAGES.Roll` devient `ENGRENAGES.Roll.Label`.

## v2.0.4

- Fiche personnage : le domaine Occulte, lorsqu'il est activé, forme une quatrième colonne (la fiche passe à 860 px de large) au lieu de passer sous les trois autres ; désactivé, la section n'est plus affichée.
- Une spécialisation affiche la valeur de sa compétence (formation comprise) + 2, comme au jet.

## v2.0.3
- Fiches : tous les anciens gestionnaires d'événements sont convertis en actions ApplicationV2 (`data-action`) : jets, spécialisations, traits, capacités des PNJ, membres des organisations, équipements des véhicules
- Spécialisations : rattachées à leur compétence et affichées en dessous ; le nom est sélectionné à l'ajout ; valeur affichée = celle de la compétence + 2, appliquée au jet via une fenêtre de choix quand la compétence en possède
- Jauges : badge « valeur/maximum » dans le titre de chaque colonne, un clic ouvre la modification de la valeur actuelle et du maximum
- Colonne Physique en champ numérique comme Mental et Social ; case « formé » lisible, avec infobulle (+2 aux jets)
- Pictogrammes roue dentée et titre « Engrenages » retirés des fiches
- Lisibilité : champs, onglets et fond parchemin compatibles avec le thème de Foundry v14 ; `objectsEqual` remplacé par `foundry.utils.equals`
- Retrait du chargement de modules optionnels inexistants (erreur console `optional/specialisations.js`)

## v2.0.1 et v2.0.2
- Feuilles de style : les `@import` (`character-sheet.css`, `trait-sheet.css`) étaient placés après des règles et donc ignorés, ce qui laissait les fiches sans mise en forme ; ils sont remontés en tête et `config-form.css` est enfin chargé
- Référence à `LICENSE.txt` retirée du manifeste (le fichier n'existe pas)

## Foundry v14
- Compatibilité Foundry v14 (minimum 14, vérifié 14.371)
- Fiches d'acteur et d'objet en ApplicationV2 (HandlebarsApplicationMixin), nouvelle fiche de jauge
- Formulaire de configuration TOML en ApplicationV2 avec l'élément natif `<code-mirror>` (édition en texte brut : TOML n'est pas fourni par Foundry) ; CodeMirror 5 retiré
- Dialogues en DialogV2, helper `engSelected` en remplacement de `{{#select}}`
- Modèles de données alignés (jauges sur `system.gauges`), `CONFIG.<Document>.dataModels`
- Contrôle `tests/validate-v14-api.js` en échec strict
- Image de la tuile du système : `assets/engrenages-logo.png` (le manifeste pointait vers un fichier inexistant)
- Correctifs révélés par le test d'exécution sur Foundry 14.371 :
  - analyseur TOML (`module/lib/toml.js`) tronqué, qui échouait toujours : remplacé par smol-toml 1.9.1 (BSD-3-Clause), donc la configuration par défaut se charge enfin
  - réglage `skills.config` écrit dans une forme que le schéma d'acteur ne lisait pas (aucune compétence sur les acteurs) ; écriture réservée au MJ et seulement si elle change
  - `CONFIG.engrenages.config` n'était jamais renseigné (libellés de compétences, dialogue de trait)
  - import manquant de `EngrenagesRoll` dans `traitManager.js` (le jet depuis un trait échouait sans message)
  - contenu de l'éditeur TOML passé comme texte de `<code-mirror>` (l'attribut `value` n'était pas lu)


## v1.3.0
- 🎉 Reboot the project !
