---
status: pending
---

# Instruction: Modèles de données et types de documents

## Architecture projection

> Tree of the final files from the project root, each folder ending in `/`. ✅ create · ✏️ modify · ❌ delete

```txt
.
├── system.json                          ✏️
├── template.json                        ❌
├── module/
│   ├── engrenages.js                    ✏️
│   └── models/data-models.js            ✏️
└── tests/validate-models.js             ✏️
```

## Test Scope

| Scenario | Action | Observable outcome | Actor |
| -------- | ------ | ------------------ | ----- |
| Setup | monde `smoke` sans acteur | prêt | browser |
| Happy path | créer un acteur de chaque type (character, npc, vehicle, organization) | `actor.system` est une instance du modèle ; aucun avertissement de template.json | browser |
| Happy path | créer un objet de chaque type (skill, equipment, trait, gauge) | `item.system` est une instance du modèle | browser |
| Edge case | modifier `system.gauges.physique.value` à 3 | valeur conservée après rechargement | browser |
| Edge case | renseigner un champ biographie | stocké comme HTML, présent dans `htmlFields` du manifeste | browser |
| Teardown | supprimer le monde `smoke` | baseline restaurée | system |

## Tasks to do

### `1)` Alignement des schémas (#5)

> Les modèles doivent couvrir les champs que fiches et code lisent, sinon l'activation les rend invisibles.

1. Inventorier les chemins `system.*` lus par les templates et par `module/` (jauges, ressources, spécialisations, capacités, équipements, `traitType`, exemples de bonus/malus).
2. Dans `data-models.js`, compléter chaque modèle avec ces champs (avec valeurs initiales) ; trancher entre `system.resources.*` et `system.gauges.*` en gardant `gauges` (déjà au schéma) et en alignant le code de `gauge-manager.js` et `token-hud.js` (déjà touché en phase 4, qui s'exécute avant celle-ci) si nécessaire.
3. Remplacer les `ObjectField` de `specialisations`, `abilities`, `equipements` par des structures indexées par id, supprimables via `_del`.
4. `registerDataModels()` (`engrenages.js:82`) passe avant `registerSettings()` (`:167`) alors que `defineCompetencesSchema` lit `game.settings.get("engrenages", "skills.config")` et appelle même `game.settings.set(...)` dans `defineSchema`. Supprimer l'écriture (effet de bord), et soit déplacer l'enregistrement des réglages avant celui des modèles, soit retomber sur une valeur par défaut sûre quand le réglage n'est pas encore enregistré.
5. Ajouter `GaugeDataModel` (absent) pour le type `gauge` ; retirer l'enregistrement de `GroupDataModel` (`engrenages.js:58`), aucun type `group` n'étant déclaré.
6. Ajouter `migrateData` pour accepter les anciennes formes (mondes en coreVersion 12) sans perte.

### `2)` Raccordement

> Utiliser le seul nom lu par Foundry.

1. `engrenages.js:53,62` : `CONFIG.Actor.dataModels` et `CONFIG.Item.dataModels` à la place de `systemDataModels`.
2. `system.json` : déclarer `documentTypes` (Actor : character, npc, vehicle, organization ; Item : skill, equipment, trait, gauge) avec `htmlFields` (`biography`, `description`).
3. Supprimer `template.json`.
4. `tests/validate-models.js` importe `actor-types.js` / `item-types.js`, pas `data-models.js` (qui dépend de `foundry.abstract`, indisponible sous Node). Y ajouter un contrôle textuel : chaque type de `system.json` `documentTypes` a une entrée `CONFIG.<Doc>.dataModels` dans `engrenages.js` ; la cohérence des champs avec les fiches est vérifiée à l'exécution (monde `smoke`).

## Test acceptance criteria

| Task | Acceptance criteria |
| ---- | ------------------- |
| 1 | `node tests/validate-models.js` passe ; aucun champ lu par un template n'est absent du schéma |
| 2 | `node tests/run-all-tests.js` passe ; le serveur ne signale plus `template.json` ; `actor.system instanceof` le modèle déclaré |
