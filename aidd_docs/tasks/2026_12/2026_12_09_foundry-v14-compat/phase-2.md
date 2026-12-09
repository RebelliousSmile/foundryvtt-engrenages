---
status: pending
---

# Instruction: Manifeste, dépôt et nettoyage du code mort

## Architecture projection

> Tree of the final files from the project root, each folder ending in `/`. ✅ create · ✏️ modify · ❌ delete

```txt
.
├── system.json                          ✏️
├── module/
│   ├── engrenages.mjs                   ❌
│   ├── register-models.js               ❌
│   ├── helpers/                         ❌
│   ├── items/sheets/
│   │   ├── base-item-sheet.js           ❌
│   │   └── index.js                     ❌
│   ├── utils/gauge-manager.js           ✏️
│   ├── utils/token-hud.js               ✏️
│   ├── config/config-manager.js         ✏️
│   └── applications/config-form.js      ✏️
└── .github/workflows/release.yml        ✅
```

## Test Scope

| Scenario | Action | Observable outcome | Actor |
| -------- | ------ | ------------------ | ----- |
| Setup | phase 1 terminée, protocole `scripts/v14-smoke` prêt | monde `smoke` disponible sur `dataPath` jetable | cli |
| Happy path | démarrer Foundry v14 et ouvrir le monde `smoke` | le système est listé sans `REQUIRES_CORE_DOWNGRADE`, le jeu atteint `ready`, `window.toml.parse` existe | browser |
| Edge case | `grep -rn "GAUGE_TYPES" module` | aucune occurrence : tout est en `TYPES_JAUGE` | cli |
| Edge case | `node tests/run-all-tests.js` après suppression des fichiers morts | les 3 validations passent encore (aucun test ne référence un fichier supprimé) | cli |
| Teardown | supprimer le `dataPath` jetable | aucun fichier hors scratchpad | system |

## Tasks to do

### `1)` Compatibilité du manifeste (#1)

> Supprimer le blocage de chargement.

1. Dans `system.json`, remplacer `compatibility` par `{"minimum": "14", "verified": "14.371"}` sans `maximum`.

### `2)` Grille (#2)

> Utiliser les constantes numériques de v14.

1. Remplacer `grid.type: "square"` par `1` et `grid.diagonals: "equidistant"` par `0`.

### `3)` TOML et jauges cassés par le WIP (#15)

> Rendre le dernier commit fonctionnel.

1. Déclarer `"scripts": ["module/lib/toml.js"]` dans `system.json` pour que `window.toml` existe.
2. Dans `config-manager.js` et `config-form.js`, remplacer les `toml.parse` restants (L.190, L.244) par `window.toml.parse`.
3. Dans `gauge-manager.js`, remplacer `GAUGE_TYPES` par `TYPES_JAUGE` (L.105, 268-277, 310, 345-348, 362-392, 415-421). `TYPES_JAUGE` ne contient que `physical`, `social`, `mental`, `occult` : un simple renommage de `.HEALTH`, `.WILL`, `.SOCIAL`, `.STAMINA` donnerait `undefined`. Mapper `HEALTH`→`physical`, `WILL`→`mental`, `SOCIAL`→`social`, `STAMINA`→`occult` (libellés et conséquences conservés, à corriger si le sens ne colle pas), et vérifier `token-hud.js`.

### `4)` Dépôt et distribution (#13)

> Faire pointer le manifeste sur le nouveau dépôt.

1. `url`, `manifest` et `download` pointent vers `RebelliousSmile/foundryvtt-engrenages` ; `manifest` vers `releases/latest/download/system.json`, `download` vers l'archive versionnée.
2. Ajouter `.github/workflows/release.yml` qui construit `engrenages.zip` et `system.json` à la publication d'une release.

### `5)` Suppression du code mort (#14)

> Ne pas migrer ce qui n'est jamais chargé.

1. Supprimer `module/engrenages.mjs`, `module/helpers/`, `module/register-models.js`, `module/items/sheets/base-item-sheet.js`, `module/items/sheets/index.js`.
2. Vérifier avec `grep` qu'aucun fichier restant ni test ne les importe ; conserver `module/models/actor-types.js` et `item-types.js` (utilisés par `tests/validate-models.js`).

## Test acceptance criteria

| Task | Acceptance criteria |
| ---- | ------------------- |
| 1 | Foundry v14 liste le système et permet de créer un monde ; aucun message `REQUIRES_CORE_DOWNGRADE` |
| 2 | `game.scenes` créé avec grille carrée sans avertissement de validation de `grid` |
| 3 | console sans `toml is not defined` ni `GAUGE_TYPES`, `window.toml.parse("a=1")` renvoie `{a: 1}` |
| 4 | `system.json` ne contient plus `tnntwister` ; le workflow produit un zip dont la racine est le dossier du système |
| 5 | `node tests/run-all-tests.js` passe ; aucune importation cassée au chargement (console propre à `init`) |
