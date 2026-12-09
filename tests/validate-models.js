/**
 * Contrôle statique des modèles de données (Foundry v14).
 *
 * Vérifie que chaque sous-type déclaré dans `documentTypes` (system.json) a un
 * modèle enregistré dans `CONFIG.<Document>.dataModels` (module/engrenages.js),
 * que chaque type a son libellé `TYPES.<Document>.<type>`, et qu'aucun vestige
 * de l'ancien mécanisme (template.json, systemDataModels) ne subsiste.
 *
 * Exécuter avec Node.js : node tests/validate-models.js
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const BASE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(BASE, p), 'utf8');
const errors = [];

const system = JSON.parse(read('system.json'));
const engrenages = read('module/engrenages.js');
const dataModels = read('module/models/data-models.js');
const lang = JSON.parse(read('lang/fr.json'));

if (!system.documentTypes) errors.push('system.json : documentTypes absent');

for (const [doc, types] of Object.entries(system.documentTypes ?? {})) {
    const block = engrenages.match(new RegExp(`CONFIG\\.${doc}\\.dataModels\\s*=\\s*\\{([^}]*)\\}`));
    if (!block) {
        errors.push(`engrenages.js : CONFIG.${doc}.dataModels absent`);
        continue;
    }
    for (const type of Object.keys(types)) {
        if (!new RegExp(`\\b${type}\\s*:`).test(block[1])) {
            errors.push(`engrenages.js : aucun modèle pour ${doc}.${type}`);
        }
        if (!lang.TYPES?.[doc]?.[type]) errors.push(`lang/fr.json : TYPES.${doc}.${type} manquant`);
    }
    // Chaque modèle enregistré doit être déclaré dans documentTypes
    for (const [, key, cls] of block[1].matchAll(/(\w+)\s*:\s*(\w+)/g)) {
        if (!types[key]) errors.push(`engrenages.js : ${doc}.${key} non déclaré dans documentTypes`);
        if (!new RegExp(`export class ${cls}\\b`).test(dataModels)) errors.push(`data-models.js : classe ${cls} introuvable`);
    }
}

if (/systemDataModels/.test(engrenages)) errors.push('engrenages.js : systemDataModels (nom ignoré depuis v12)');
if (fs.existsSync(path.join(BASE, 'template.json'))) errors.push('template.json présent (déprécié, utiliser documentTypes)');

if (errors.length) {
    console.error('Modèles de données : ' + errors.length + ' erreur(s)');
    errors.forEach((e) => console.error('  - ' + e));
    process.exit(1);
}
console.log('Modèles de données valides');
