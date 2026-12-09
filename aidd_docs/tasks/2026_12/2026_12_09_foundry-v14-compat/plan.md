---
objective: "Le système engrenages se charge sans erreur ni avertissement de dépréciation dans Foundry v14 build 371, et les 15 issues du jalon « Foundry v14 » sont fermées."
status: pending
---

# Plan: Compatibilité Foundry v14 du système engrenages

Source: issues #1 à #15 de RebelliousSmile/foundryvtt-engrenages (jalon « Foundry v14 »), code de Foundry v14 build 371 dans `C:\Program Files\Foundry Virtual Tabletop\resources\app`.

## Phases

| #   | Phase | File | Depends on |
| --- | ----- | ---- | ---------- |
| 1   | Filet de sécurité : branche, contrôle statique v14, ligne de base | [`phase-1.md`](./phase-1.md) | none |
| 2   | Manifeste, dépôt et nettoyage du code mort (#1 #2 #13 #14 #15) | [`phase-2.md`](./phase-2.md) | 1 |
| 3   | API globales supprimées ou déplacées (#3 #4 #9 #11) | [`phase-3.md`](./phase-3.md) | 2 |
| 4   | Hooks et interfaces natives (#6 #7 #8 #10) | [`phase-4.md`](./phase-4.md) | 3 |
| 5   | Modèles de données et types de documents (#5) | [`phase-5.md`](./phase-5.md) | 3 |
| 6   | Fiches et dialogues en ApplicationV2 (#12) | [`phase-6.md`](./phase-6.md) | 4, 5 |

## External sources

| URL | What it settled |
| --- | --------------- |
| https://foundryvtt.com/api/v14/ — source locale installée : `client/client.mjs`, `common/utils/helpers.mjs`, `common/data/operators.mjs` | table des globales dépréciées, syntaxe `-=` dépréciée au profit de `_del` / `ForcedDeletion` |
| https://foundryvtt.com/api/v14/ — source locale installée : `common/data/fields.mjs` (TypeDataField), `common/packages/sub-types.mjs`, `dist/packages/system.mjs` | `CONFIG.<Doc>.dataModels` est le seul nom lu, `template.json` est déprécié (v14 → v16), `documentTypes` de `system.json` le remplace |
| https://foundryvtt.com/api/v14/ — source locale installée : `client/applications/api/application.mjs`, `document-sheet.mjs`, `handlebars-application.mjs`, `sheets/actor-sheet.mjs` | `TABS`, `PARTS`, `actions`, `_prepareContext`, `_onRender`, action `tab`, `editImage` |
| https://foundryvtt.com/api/v14/ — source locale installée : `client/applications/api/dialog.mjs`, `documents/abstract/client-document.mjs` (`createDialog`) | `DialogV2.confirm/prompt/wait`, option `types` de `createDialog` |
| https://foundryvtt.com/api/v14/ — source locale installée : `client/applications/ux/context-menu.mjs`, `sidebar/tabs/combat-tracker.mjs` | hook `getCombatantContextOptions`, entrées `label` / `visible` / `onClick` avec HTMLElement |
| https://foundryvtt.com/api/v14/ — source locale installée : `client/applications/elements/codemirror/element.mjs`, `applications/handlebars.mjs` (helper `editor`) | élément `<code-mirror language=…>`, `{{editor}}` produit encore un éditeur ProseMirror |

## Impact

| Category | Verdict and evidence | Handled in |
| -------- | -------------------- | ---------- |
| runtime | Le système ne se charge pas en v14 : `compatibility.maximum` 12.331 donne `REQUIRES_CORE_DOWNGRADE`, `mergeObject`, `duplicate` et `CONST.CHAT_MESSAGE_TYPES` sont supprimés, `gauge-manager.js` utilise `GAUGE_TYPES` alors que la constante s'appelle `TYPES_JAUGE`, `window.toml` n'est jamais défini | 2, 3 |
| regression | Le monde `resistances` (acteurs `character`) est déclaré en 12.331 : il ne doit pas être migré par un lancement de test. Activer les modèles de données change la forme des données (spécialisations, jauges, ressources) | 5, 1 |
| architecture | 5 fiches AppV1 + 1 formulaire `FormApplication` + 6 `Dialog` deviennent AppV2 ; `Application`, `Dialog`, `FormApplication` sont supprimés en v16 | 6 |
| documentation | `documentation/structure-projet.md`, `nomenclature.md` et un `CHANGELOG` à mettre à jour (versions de compatibilité, fichiers supprimés, fiches AppV2) | 6 |

## Rules

| Rule | Why it applies |
| ---- | -------------- |
| `.windsurfrules` : lancer `node tests/run-all-tests.js` après toute modification des données ou modèles | les phases 3 et 5 touchent les modèles et les templates |
| `AGENTS.md` / `CLAUDE.md` : `pnpm` à la place de `npm`, préfixer par `rtk` les commandes filtrées | commandes de test et de git |
| Ne jamais merger soi-même ; description de PR terminée par la ligne de génération Claude Code | clôture des issues |

## Decisions

| Decision | Why |
| -------- | --- |
| Cible minimale `compatibility.minimum: 14`, vérifiée en `14.371`, sans `maximum` | `_del` et `ForcedDeletion` (remplacement de `-=`) n'existent qu'à partir de v14 (`-=` déprécié `since: 14` dans `common/utils/helpers.mjs`) ; un maximum bloque toute future version |
| Les modèles de données sont alignés sur les fiches et templates réels avant d'être activés | les modèles actuels (`list`, `resources.health`) ne correspondent pas aux champs lus (`specialisations`, `gauges`, `resources.physical`) ; les activer tels quels détruirait ou masquerait des données |
| Les types sont déclarés dans `system.json` (`documentTypes`) et `template.json` est supprimé | `template.json` est déprécié depuis v14 ; les modèles apportent `htmlFields` |
| Migration AppV2 complète en une phase, sans pont AppV1 | `ActorSheet`/`ItemSheet` sont supprimés en v15 et `Application`/`Dialog`/`FormApplication` en v16 |
| Tests d'exécution sur un `dataPath` jetable, jamais sur `Data/` réel | éviter de migrer le monde `resistances` |
