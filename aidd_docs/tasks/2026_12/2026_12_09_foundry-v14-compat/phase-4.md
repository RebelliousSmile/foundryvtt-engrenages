---
status: pending
---

# Instruction: Hooks et interfaces natives

## Architecture projection

> Tree of the final files from the project root, each folder ending in `/`. ✅ create · ✏️ modify · ❌ delete

```txt
.
└── module/
    ├── engrenages.js                    ✏️
    ├── core/module-manager.js           ✏️
    ├── modules/combat.js                ✏️
    ├── dice/roll.js                     ✏️
    ├── utils/
    │   ├── hooks.js                     ✏️
    │   └── token-hud.js                 ✏️
    └── actors/actor.js                  ✏️
```

## Test Scope

| Scenario | Action | Observable outcome | Actor |
| -------- | ------ | ------------------ | ----- |
| Setup | monde `smoke`, modules `vehicles` et `organizations` désactivés, un jeton de personnage sur une scène | prêt | browser |
| Happy path | ouvrir le HUD d'un jeton | 4 jauges apparaissent dans la colonne droite, clic ouvre la modification | browser |
| Happy path | créer un acteur depuis le bouton de l'onglet Acteurs | la liste des types ne propose que personnage et PNJ | browser |
| Happy path | clic droit sur un combattant dans le combat tracker | l'entrée « Coup spécial » est présente pour un propriétaire | browser |
| Edge case | activer le module `vehicles` puis rouvrir la création | « véhicule » apparaît | browser |
| Edge case | message de chat de jet affiché | classe `engrenages-roll` présente, boutons de relance actifs, une seule fois après re-rendu | browser |
| Teardown | restaurer les réglages | baseline restaurée | browser |

## Tasks to do

### `1)` HUD de jeton (#6)

> `html` est un HTMLElement en AppV2.

1. Dans `token-hud.js`, `_onRenderTokenHUD(app, html)` : utiliser `html.querySelector(".col.right")` et `append`, sans jQuery pour le conteneur ; garder `app.object.actor`.
2. Transformer les helpers `_addXGauge` pour construire des éléments DOM (`createElement` / `insertAdjacentHTML`) et attacher les clics avec `addEventListener`.
3. Remplacer le `Dialog` de `_onGaugeClick` par `DialogV2.wait` (traité avec la phase 6 pour la partie dialogue).

### `2)` Création d'acteur (#7)

> Filtrer les types sans lire un titre de fenêtre.

1. Supprimer les trois hooks `renderDialog` (`engrenages.js:182`, `module-manager.js:97`, `traitManager.js:12`) ; le troisième est mort, vérifier à la lecture puis supprimer l'import ou l'appel d'enregistrement.
2. Dans `EngrenagesActor`, surcharger `static async createDialog(data, createOptions, options)` et passer `types` calculé à partir des settings `modules.vehicles` et `modules.organizations` ; ce calcul vit à un seul endroit (`EngrenagesConfig`).
3. Ne plus modifier `game.i18n.translations.ACTOR.*` ni réaffecter `CONFIG.Actor.types` (`engrenages.js:109,232,237`) : `createDialog` lit `this.TYPES` et `CONFIG.Actor.typeLabels` (`client-document.mjs:800-807`). Déclarer les libellés `TYPES.Actor.*` dans `lang/*.json` et, si besoin, `CONFIG.Actor.typeLabels`.

### `3)` Menu contextuel du combat (#8)

> Utiliser le hook v13+ et le format d'entrée actuel.

1. `combat.js:71` : `Hooks.on("getCombatTrackerContextOptions", (app, options) => …)`. Le nom `getCombatantContextOptions` n'est qu'une annotation `@fires` : `_createContextMenu` (`application.mjs:2262`) appelle `get{NomDeClasse}ContextOptions` pour chaque classe de `inheritanceChain()`, donc `CombatTracker` donne `getCombatTrackerContextOptions` ; entrée `{label, icon: "fa-solid fa-fist-raised", visible: li => …, onClick: (event, li) => …}` avec `li.dataset.combatantId`.

### `4)` Messages de chat (#10)

> `renderChatMessageHTML` reçoit un HTMLElement.

1. `engrenages.js:260` et `hooks.js:13` : `Hooks.on("renderChatMessageHTML", (message, html) => …)`.
2. `roll.js activateListeners` et `hooks.js _onRenderChatMessage` : `html.classList.add(...)`, `html.querySelectorAll(selector).forEach(b => b.addEventListener("click", …))`.

## Test acceptance criteria

| Task | Acceptance criteria |
| ---- | ------------------- |
| 1 | les 4 jauges s'affichent une seule fois par ouverture de HUD, sans erreur `html.find is not a function` |
| 2 | `Actor.createDialog()` n'énumère que les types actifs ; aucun hook `renderDialog` restant dans `module/` |
| 3 | l'entrée apparaît dans le menu du combattant et son clic s'exécute ; `getCombatTrackerEntryContext` n'a pas de shim de dépréciation (l'ancien hook est ignoré en silence), donc le contrôle est visuel plus `grep` |
| 4 | les boutons de relance déclenchent un jet ; aucun avertissement sur `renderChatMessage` |
