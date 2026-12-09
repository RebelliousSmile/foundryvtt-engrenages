---
status: pending
---

# Instruction: Migration complète vers ApplicationV2

## Architecture projection

> Tree of the final files from the project root, each folder ending in `/`. ✅ create · ✏️ modify · ❌ delete

```txt
.
├── module/
│   ├── engrenages.js                    ✏️
│   ├── applications/config-form.js      ✏️
│   ├── actors/sheets/
│   │   ├── base-actor-sheet.js          ✅
│   │   ├── character.js                 ✏️
│   │   ├── npc.js                       ✏️
│   │   ├── vehicle.js                   ✏️
│   │   └── organization.js              ✏️
│   ├── items/sheets/
│   │   ├── base-item-sheet.js           ✅
│   │   ├── trait.js                     ✏️
│   │   ├── equipment.js                 ✅
│   │   ├── skill.js                     ✅
│   │   └── gauge.js                     ✅
│   ├── traits/traitManager.js           ✏️
│   └── utils/token-hud.js               ✏️
├── templates/                           ✏️
├── styles/                              ✏️
└── tests/validate-v14-api.js            ✏️
```

## Test Scope

| Scenario | Action | Observable outcome | Actor |
| -------- | ------ | ------------------ | ----- |
| Setup | monde `smoke` avec un acteur de chaque type et un objet de chaque type | prêt | browser |
| Happy path | ouvrir chaque fiche | s'affiche, onglets cliquables, sans erreur | browser |
| Happy path | modifier un champ puis fermer/rouvrir | valeur persistée (`submitOnChange`) | browser |
| Happy path | changer l'image via la fiche | sélecteur de fichiers s'ouvre, image mise à jour | browser |
| Happy path | ajouter puis supprimer une spécialisation, confirmation par DialogV2 | ligne ajoutée puis retirée | browser |
| Happy path | ouvrir le formulaire de configuration, éditer le TOML, enregistrer | TOML analysé, réglages enregistrés | browser |
| Edge case | TOML invalide | message d'erreur, rien d'enregistré | browser |
| Edge case | fiche en lecture seule (joueur observateur) | champs désactivés | browser |
| Teardown | supprimer le monde `smoke` | baseline restaurée | system |

## Tasks to do

### `1)` Base de fiches (#12)

> Fiches en `ActorSheetV2` / `ItemSheetV2` avec `HandlebarsApplicationMixin`.

1. Créer `base-actor-sheet.js` et `base-item-sheet.js` : `DEFAULT_OPTIONS` (classes `engrenages sheet`, `form.submitOnChange`, `actions`), `_prepareContext`, `_onRender`.
2. Enregistrer avec `foundry.documents.collections.Actors.registerSheet` / `Items.registerSheet` (`makeDefault: true`). La fiche core v14 est `foundry.applications.sheets.ActorSheetV2` / `ItemSheetV2` (enregistrée sous `core` dans `client/applications/sheets/_module.mjs:122`) : remplacer les `unregisterSheet("core", ActorSheet)` / `ItemSheet` de `engrenages.js:114` et `:161` par ces classes, ou les retirer si `makeDefault` suffit.
3. Déplacer l'enregistrement des fiches véhicule et organisation (aujourd'hui dans `Hooks.once("ready")`, `engrenages.js:151`) dans `init`.

### `2)` Fiches d'acteur

> Porter les quatre fiches.

1. `character`, `npc`, `vehicle`, `organization` : `PARTS` (un template par partie), `TABS` pour le personnage, actions `data-action` à la place des écouteurs jQuery, `_del` pour les suppressions.
2. Adapter les templates : plus de `<form class="{{cssClass}}">`, navigation par `data-action="tab"`, `{{editor}}` en `prose-mirror`, `data-action="editImage"`.

### `3)` Fiches d'objet

> Fiche pour chaque type, aujourd'hui seuls trait et un gabarit existent.

1. Porter `trait.js` ; créer `equipment.js`, `skill.js` et `gauge.js` sur la base commune.

### `4)` Dialogues et formulaire de configuration

> Retirer `Dialog` et `FormApplication`.

1. Remplacer les 6 `Dialog.confirm` par `foundry.applications.api.DialogV2.confirm`, et les `new Dialog` (token-hud, traitManager) par `DialogV2.wait` / `prompt`.
2. Réécrire `config-form.js` en `HandlebarsApplicationMixin(ApplicationV2)` avec `<code-mirror language="toml">`, sans chargement dynamique de CodeMirror 5 ; conserver import, export, réinitialisation.
3. Supprimer le code jQuery résiduel (`$`, `html.find`) dans `module/`.

### `5)` Documentation et contrôle strict

> Verrouiller le résultat.

1. Passer `tests/validate-v14-api.js` en échec strict (supprimer le mode `--report` par défaut dans `test:v14`).
2. Mettre à jour la documentation (`README`, `documentation/`) : version minimale 13, vérifiée 14.371, fiches AppV2.

## Test acceptance criteria

| Task | Acceptance criteria |
| ---- | ------------------- |
| 1 | les fiches héritent de `ActorSheetV2`/`ItemSheetV2` ; aucun `ActorSheet`/`ItemSheet` restant |
| 2 | chaque fiche d'acteur s'ouvre, modifie, supprime sans erreur console |
| 3 | un objet de chaque type s'ouvre sur sa fiche dédiée |
| 4 | `grep` ne trouve plus `Dialog(`, `Dialog.confirm`, `FormApplication`, `html.find` dans `module/` hors `lib/` ; le formulaire TOML fonctionne |
| 5 | `node tests/validate-v14-api.js` renvoie 0 ; `node tests/run-all-tests.js` passe ; console propre en v14 |
