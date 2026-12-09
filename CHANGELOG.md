
# Changelog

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
