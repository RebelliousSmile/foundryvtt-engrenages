# Challenge: Plan de migration du système engrenages vers Foundry v14 (issues #1 à #15)

## Round 1

Aim: Le système se charge et fonctionne dans Foundry v14 build 371 sans erreur ni dépréciation, et les 15 issues sont fermées.

### Deal breakers

- `EngrenagesRoll.rollCompetence` est appelée par `character.js:140`, `npc.js:100` et `traitManager.js:194` mais n'existe pas, et aucune phase ne l'ajoute : le jet d'une compétence lève un `TypeError` en v14 comme avant, evidence `grep -rn rollCompetence module` (3 appelants, 0 définition ; `grep rollCompetence` sur les phases : 0 résultat) → tâche 6 ajoutée en phase 3 (méthode dédiée, car `rollSkill` lit `actor.system.skills`, structure absente des fiches).
- Le protocole de test sur `dataPath` jetable ne peut pas démarrer : un `dataPath` vierge n'a pas de `Config/license.json`, evidence `ls Config` du Foundry réel (`license.json` présent) et `launchDefaultWorld` exige `license.needsSignature` faux (`dist/init.mjs`) → phase 1 précise la copie locale de `license.json`, `--port`, `--adminPassword` et le format `--clé=valeur`.
- `foundry.data.operators._del` n'existe pas (`_del` est une globale, `client/client.mjs:68`) et `ForcedDeletion` n'existe qu'en v14 (`-=` déprécié `since: 14`), donc `compatibility.minimum: 13` était faux, evidence `common/utils/helpers.mjs:463`, `client/client.mjs:68` → phase 3 utilise la globale `_del` et le minimum passe à 14.
- Le hook `getCombatantContextOptions` n'est qu'une annotation `@fires` ; le hook appelé est `get{NomDeClasse}ContextOptions`, donc `getCombatTrackerContextOptions`, evidence `client/applications/api/application.mjs:2262` et `combat-tracker.mjs:164` → phase 4 corrigée.
- `GAUGE_TYPES.HEALTH/WILL/SOCIAL/STAMINA` n'ont pas d'équivalent exact dans `TYPES_JAUGE` (`physical/social/mental/occult`) : un renommage seul donne `undefined`, evidence `gauge-manager.js:11-16, 268-421` → phase 2 précise le mappage et les lignes 362-392 et 415-421.

### To decide

- Passer le minimum à 14 coupe les utilisateurs de v13, alors que le but affiché est « compatible v14 », evidence `system.json` et dépréciation `-=` en v14 → garder `minimum: 14` seul (aucun double chemin de code, recommandé) ou conserver v13 avec une branche sur `game.release.generation` pour la suppression de clés ?

### Suggestions

- Exécuter les phases 4 puis 5 dans cet ordre pour que `token-hud.js` ne soit réécrit qu'une fois → noter l'ordre dans la phase 5 (fait).

### Holds

- Les 15 issues ont chacune au moins une tâche (relecture indépendante : `Requirements ✓`).
- Les numéros de ligne cités existent (`item.js`, `hooks.js`, `organization.js`, `roll.js`, `templates.js`, `combat.js`, `engrenages.js`, `config-manager.js`, `gauge-manager.js`), de même que `foundry.documents.collections.Actors/Items`, `foundry.applications.handlebars.renderTemplate/loadTemplates`, `renderChatMessageHTML`, l'option `types` de `createDialog` et `<code-mirror>`.
- Les fichiers morts de la phase 2 ne sont importés par aucun fichier vivant : `grep` des imports ne trouve que des références entre fichiers morts (`engrenages.mjs`, `helpers/settings.mjs`, `register-models.js`) ; `items/sheets/index.js` n'importe que `trait.js`.

## Round 2

Aim: Le système se charge et fonctionne dans Foundry v14 build 371 sans erreur ni dépréciation, et les 15 issues sont fermées.

### Deal breakers

- None

### To decide

- None

### Suggestions

- None

### Holds

- Chaque correction du round 1 est présente dans les phases et `validate-plan.cjs` retourne 0 (`exit=0`) ; la tâche `rollCompetence`, le protocole de licence, `_del`, `getCombatTrackerContextOptions`, le mappage des jauges et `minimum: 14` y figurent.
- L'ordre des phases tient : 3 avant 4 et 5, 4 avant 6 ; aucune phase ne lit un fichier supprimé avant (la phase 2 supprime `base-item-sheet.js`, la phase 6 le recrée).
- Le champ `scripts` de `system.json` charge `toml.js` comme script classique (UMD qui pose `window.toml`) ; le critère de la phase 2 (`window.toml.parse("a=1")`) le vérifie à l'exécution.
