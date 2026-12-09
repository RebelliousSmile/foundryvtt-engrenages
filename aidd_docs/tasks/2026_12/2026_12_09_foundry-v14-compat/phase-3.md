---
status: pending
---

# Instruction: API globales supprimées ou déplacées

## Architecture projection

> Tree of the final files from the project root, each folder ending in `/`. ✅ create · ✏️ modify · ❌ delete

```txt
.
└── module/
    ├── engrenages.js                    ✏️
    ├── dice/roll.js                     ✏️
    ├── items/item.js                    ✏️
    ├── utils/
    │   ├── hooks.js                     ✏️
    │   ├── templates.js                 ✏️
    │   └── gauge-manager.js             ✏️
    ├── actors/sheets/                   ✏️
    ├── modules/vehicles.js              ✏️
    └── applications/config-form.js      ✏️
```

## Test Scope

| Scenario | Action | Observable outcome | Actor |
| -------- | ------ | ------------------ | ----- |
| Setup | monde `smoke` avec un personnage et un PNJ | acteurs créés | browser |
| Happy path | lancer une compétence depuis la fiche personnage, puis depuis la fiche PNJ | un message de chat de jet apparaît, `message.rolls.length` vaut 1, sans erreur | browser |
| Happy path | `item.damage(1)`, `item.repair(1)` sur un équipement | `system.properties.durability.value` change sans erreur | browser |
| Edge case | ouvrir la console après le démarrage | aucun avertissement `deprecated since v13` ni `v14` visant `mergeObject`, `duplicate`, `renderTemplate`, `loadTemplates`, `Actors`, `Items` | browser |
| Edge case | supprimer une spécialisation | la clé disparaît via `_del`, sans avertissement de syntaxe `-=` | browser |
| Teardown | supprimer le monde `smoke` | baseline restaurée | system |

## Tasks to do

### `1)` Utilitaires (#3)

> Retirer les globales supprimées.

1. Remplacer `mergeObject(` par `foundry.utils.mergeObject(` dans les 7 emplacements (fiches, `config-form.js`).
2. Remplacer `duplicate(` par `foundry.utils.deepClone(` dans `item.js` (L.143, 162, 182, 202), `hooks.js` (L.234, 263) et `organization.js` (L.111, 149).

### `2)` Message de chat de jet (#4)

> Respecter le modèle de données de ChatMessage v14.

1. Dans `roll.js` `_displayRollResult`, supprimer `type: CONST.CHAT_MESSAGE_TYPES.ROLL` et remplacer `roll: roll` par `rolls: [roll]`.
2. Dans `hooks.js` `_processRollResult`, lire `message.rolls[0]` au lieu de `message.roll`.

### `3)` Évaluation des jets (#9)

> Supprimer l'option `async`.

1. `roll.js:21` : `roll.evaluate()` ; `gauge-manager.js:180` : `new Roll("1d6").evaluate()`.

### `4)` Espaces de noms déplacés (#11)

> Utiliser les chemins `foundry.*` valables jusqu'en v15 et au-delà.

1. `renderTemplate` → `foundry.applications.handlebars.renderTemplate` (`roll.js:214`) ; `loadTemplates` → `foundry.applications.handlebars.loadTemplates` (`templates.js:40`).
2. `Actors` → `foundry.documents.collections.Actors` et `Items` → `foundry.documents.collections.Items` dans `engrenages.js` et `vehicles.js`.
3. `ActorSheet` / `ItemSheet` : remplacés dans la phase 6, laisser en l'état ici.

### `5)` Syntaxe de suppression de clé

> Remplacer `-=key` déprécié (v14, retrait en v16).

1. Pour `system.specialisations`, `system.abilities` et `system.equipements`, écrire `{[\`system.x.${id}\`]: _del}` avec la globale `_del` (singleton `ForcedDeletion` posé par `client/client.mjs:68`, v14 uniquement ; `foundry.data.operators` n'exporte que les classes `ForcedDeletion`, `ForcedReplacement`, `DataFieldOperator`).

### `6)` Méthode `rollCompetence` manquante

> Trois appelants (`character.js:140`, `npc.js:100`, `traitManager.js:194`) invoquent `EngrenagesRoll.rollCompetence`, qui n'existe pas dans `roll.js` : le jet d'une compétence lève un `TypeError`.

1. Ajouter `static async rollCompetence(actor, {category, competence, label, value, bonus = 0, flavor})` à `roll.js` : formule `defaultDiceFormula + value + bonus`, `create`, `_getResultData`, puis `_displayRollResult` avec `label` et `flavor` ; renvoie le `Roll`.
2. Ne pas réutiliser `rollSkill` : il lit `actor.system.skills[skillKey]`, structure absente des fiches.

## Test acceptance criteria

| Task | Acceptance criteria |
| ---- | ------------------- |
| 1 | `node tests/validate-v14-api.js --report` ne signale plus `mergeObject` ni `duplicate` |
| 2 | un jet crée un `ChatMessage` dont `isRoll` est vrai et dont `rolls[0].total` est numérique |
| 3 | aucun avertissement `async` dans la console lors d'un jet ou d'un impact de jauge |
| 4 | les feuilles se chargent ; aucun avertissement sur `renderTemplate`, `loadTemplates`, `Actors`, `Items` |
| 6 | un clic sur une compétence de la fiche personnage et du PNJ, puis un jet avec bonus de trait, créent un message de chat sans `TypeError` |
| 5 | après suppression, `actor.system.specialisations[id]` est `undefined` et la console ne mentionne pas `-=` |
