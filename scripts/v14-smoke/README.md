# Test d'exécution jetable sous Foundry v14

Objectif : charger le système dans Foundry v14 sans toucher aux données réelles (`Data/`) ni au monde `resistances` (coreVersion 12, ne jamais l'ouvrir ici).

1. Créer un dossier jetable (parent existant, hors du dossier de l'application Foundry), par exemple `<temp>/foundry-smoke`, avec `Data/systems/`, `Data/worlds/` et `Config/`.
2. Copier le système dans `<temp>/foundry-smoke/Data/systems/engrenages` (hors `.git`, `node_modules`, `aidd_docs`).
3. Copier `Config/license.json` du Foundry réel dans `<temp>/foundry-smoke/Config/` : sans licence, l'écran de licence bloque le lancement. Cette copie reste locale, elle est supprimée avec le dossier et n'est jamais committée.
4. Créer `Data/worlds/smoke/world.json` : `{"id":"smoke","title":"smoke","system":"engrenages","coreVersion":"14.371","compatibility":{"minimum":"14","verified":"14.371"}}`.
5. Lancer (arguments au format `--clé=valeur`) :
   `node "C:/Program Files/Foundry Virtual Tabletop/resources/app/main.mjs" --dataPath=<temp>/foundry-smoke --world=smoke --port=30001 --adminPassword=smoke`
   (si l'exécutable principal diffère, utiliser celui de l'installation ; le Foundry réel doit rester sur son propre port).
6. Ouvrir `http://localhost:30001`, rejoindre le monde et lire la console du navigateur (aucune erreur, aucun avertissement `deprecated`).
7. Arrêter le serveur et supprimer le dossier jetable.

Ne jamais pointer `--dataPath` vers `Data/` réel.
