---
status: pending
---

# Instruction: Filet de sécurité

## Architecture projection

> Tree of the final files from the project root, each folder ending in `/`. ✅ create · ✏️ modify · ❌ delete

```txt
.
├── tests/
│   ├── validate-v14-api.js          ✅
│   └── run-all-tests.js             ✏️
├── scripts/
│   └── v14-smoke/                   ✅
│       └── README.md                ✅
└── package.json                     ✏️
```

## Test Scope

| Scenario | Action | Observable outcome | Actor |
| -------- | ------ | ------------------ | ----- |
| Setup | `git switch -c foundry-v14` depuis `main`, puis `node tests/run-all-tests.js` | les 3 validations existantes passent (ligne de base) | cli |
| Happy path | `node tests/validate-v14-api.js` sur le code actuel | liste chaque usage d'API supprimée ou dépréciée avec `fichier:ligne`, code de sortie 1 | cli |
| Edge case | un fichier de `module/lib/` ou `module/helpers/` contient `duplicate(` | ignoré, la liste d'exclusion est explicite | cli |
| Teardown | aucun état modifié | baseline restaurée | system |

## Tasks to do

### `1)` Branche et ligne de base

> Travailler hors de `main` et fixer ce qui passe déjà.

1. Créer la branche `foundry-v14`.
2. Lancer `node tests/run-all-tests.js` et noter le résultat dans le message de commit.

### `2)` Contrôle statique des API v14

> Un test qui échoue tant qu'un usage supprimé ou déprécié subsiste.

1. Créer `tests/validate-v14-api.js` qui parcourt `module/**/*.js` (hors `module/lib/`) et signale : `mergeObject(` et `duplicate(` sans préfixe `foundry.utils.`, `CHAT_MESSAGE_TYPES`, `renderTemplate(`, `loadTemplates(`, `Actors.`, `Items.`, `extends ActorSheet|ItemSheet|FormApplication|Application|DocumentSheet`, `new Dialog(`, `Dialog.confirm`, `renderChatMessage"`, `renderDialog`, `getCombatTrackerEntryContext`, `evaluate({ async`, `.-=`, `systemDataModels`, `html.find`.
2. Brancher le script dans `tests/run-all-tests.js` en dernier, avec un indicateur `--report` (rapport sans échec) pour les phases 2 à 5, et échec strict à partir de la phase 6.
3. Ajouter `"test:v14": "node tests/validate-v14-api.js"` dans `package.json`.

### `3)` Protocole d'exécution jetable

> Pouvoir démarrer Foundry v14 sans toucher au monde réel.

1. Documenter dans `scripts/v14-smoke/README.md` : copier le dossier du système dans un `dataPath` temporaire sous le bloc-notes de la session, y créer un monde vide `smoke` qui utilise `engrenages`, lancer Foundry avec `--dataPath=<temp>`, `--world=smoke`, `--port=30001` et `--adminPassword=<jetable>` (arguments au format `--clé=valeur`, `dataPath` hors du dossier de l'application et dont le parent existe), et lire la console du navigateur. Un `dataPath` vierge exige une licence : copier `Config/license.json` du Foundry réel dans `<temp>/Config/` (copie locale, supprimée avec le dossier jetable, jamais committée), sans quoi l'écran de licence bloque le lancement. Le monde `smoke` déclare `coreVersion` 14.371 et `system: engrenages`.
2. Préciser que `Data/worlds/resistances` ne doit jamais être ouvert par ce protocole.

## Test acceptance criteria

| Task | Acceptance criteria |
| ---- | ------------------- |
| 1 | `git branch --show-current` affiche `foundry-v14` ; la ligne de base est consignée |
| 2 | `node tests/validate-v14-api.js` retourne le nombre exact d'occurrences par règle sur le code actuel (≥ 7 `mergeObject`, ≥ 8 `duplicate`) et `--report` sort en code 0 |
| 3 | un tiers peut suivre le README sans autre information et sans écrire dans `Data/worlds/resistances` |
