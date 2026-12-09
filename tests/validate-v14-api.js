/**
 * Contrôle statique des API supprimées ou dépréciées dans Foundry v14.
 *
 * node tests/validate-v14-api.js            échoue (code 1) si un usage subsiste
 * node tests/validate-v14-api.js --report   liste les usages sans échouer
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const moduleDir = path.resolve(__dirname, '..', 'module');
const reportOnly = process.argv.includes('--report');

// Répertoires exclus : bibliothèques tierces embarquées
const EXCLUDED = [path.join(moduleDir, 'lib') + path.sep];

const RULES = [
  { id: 'mergeObject', re: /(?<![.\w])mergeObject\(/ },
  { id: 'objectsEqual', re: /\bobjectsEqual\(/ },
  { id: 'duplicate', re: /(?<![.\w])duplicate\(/ },
  { id: 'CHAT_MESSAGE_TYPES', re: /CHAT_MESSAGE_TYPES/ },
  { id: 'renderTemplate', re: /(?<!handlebars\.)(?<![\w])renderTemplate\(/ },
  { id: 'loadTemplates', re: /(?<!handlebars\.)(?<![\w])loadTemplates\(/ },
  { id: 'Actors/Items globaux', re: /(?<![.\w])(Actors|Items)\.(registerSheet|unregisterSheet)/ },
  { id: 'héritage AppV1', re: /extends\s+(ActorSheet|ItemSheet|FormApplication|Application|DocumentSheet)\b/ },
  { id: 'new Dialog', re: /new\s+Dialog\(/ },
  { id: 'Dialog.confirm', re: /(?<![\w.])Dialog\.(confirm|prompt)/ },
  { id: 'renderChatMessage', re: /["']renderChatMessage["']/ },
  { id: 'renderDialog', re: /["']renderDialog["']/ },
  { id: 'getCombatTrackerEntryContext', re: /getCombatTrackerEntryContext/ },
  { id: 'evaluate async', re: /evaluate\(\s*\{\s*async/ },
  { id: 'syntaxe -=', re: /\.-=|["'`]-=/ },
  { id: 'systemDataModels', re: /systemDataModels/ },
  { id: 'html.find', re: /\bhtml\.find\(/ }
];

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return EXCLUDED.some(e => (full + path.sep).startsWith(e)) ? [] : walk(full);
    return /\.(js|mjs)$/.test(entry.name) ? [full] : [];
  });
}

const counts = Object.fromEntries(RULES.map(r => [r.id, 0]));
const findings = [];
for (const file of walk(moduleDir)) {
  const rel = path.relative(path.resolve(__dirname, '..'), file).split(path.sep).join('/');
  fs.readFileSync(file, 'utf8').split(/\r?\n/).forEach((line, i) => {
    for (const rule of RULES) {
      if (rule.re.test(line)) {
        counts[rule.id]++;
        findings.push(`${rel}:${i + 1} [${rule.id}] ${line.trim().slice(0, 100)}`);
      }
    }
  });
}

console.log('=== Contrôle des API Foundry v14 ===');
findings.forEach(f => console.log(f));
console.log('\nRésumé par règle :');
for (const [id, n] of Object.entries(counts)) console.log(`  ${id}: ${n}`);
const total = findings.length;
console.log(`\nTotal : ${total} usage(s)`);

if (total > 0 && !reportOnly) process.exit(1);
