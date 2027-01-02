import { readFileSync } from 'node:fs';

const file = new URL('../PROJECT_PERFECTION_STATUS.md', import.meta.url);
const text = readFileSync(file, 'utf8');
const allowed = ['Not started', 'In progress', 'Implemented', 'Tested', 'Deployed', 'Blocked'];
const titles = [
  'Repository and file integration',
  'Complete football universe',
  'Complete game mode expansion',
  'Historical football database',
  'Player database and face system',
  'Complete Historic Moments overhaul',
  'Commentary engine',
  'Television broadcast experience',
  'Gameplay engine overhaul',
  'Joystick and mobile control system',
  'Advanced pixel football playbook',
  'Football intelligence and CPU coaching',
  'Penalty and officiating system',
  'Practice Mode',
  'Dynasty and franchise intelligence',
  'Recruiting revolution',
  'Live NFL Draft',
  'Career Mode',
  'Interactive World View',
  'College GameDay and sports media',
  'Historical and custom league rules',
  'Stadiums, facilities and finances',
  'Crowd, weather and atmosphere',
  'True Coach Mode and simulation',
  'Statistics Central and record book',
  'Trophy Room, Hall of Fame and Instant Classics',
  'Customization and creation center',
  'Additional features',
  'User interface redesign',
  'Fix every known bug',
  'Performance and technical quality',
  'Connect everything',
  'Development execution protocol',
  'Comprehensive quality assurance',
  'Release and deployment',
];
const rows = new Map();
const duplicates = [];

for (const line of text.split('\n')) {
  const match = line.match(/^\|\s*(\d{1,2})\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|$/);
  if (!match) continue;
  const phase = Number(match[1]);
  const [, , scope, status, evidence] = match;
  if (phase < 1 || phase > 35 || !evidence.trim()) {
    throw new Error(`Invalid checklist row for phase ${phase}`);
  }
  if (scope !== titles[phase - 1]) {
    throw new Error(`Phase ${phase} title mismatch: expected "${titles[phase - 1]}", got "${scope}"`);
  }
  if (!allowed.includes(status)) {
    throw new Error(`Phase ${phase} has unsupported status: ${status}`);
  }
  if (rows.has(phase)) duplicates.push(phase);
  rows.set(phase, { scope, status });
}

if (duplicates.length) throw new Error(`Duplicate phase rows: ${duplicates.join(', ')}`);
const missing = [];
for (let phase = 1; phase <= 35; phase++) if (!rows.has(phase)) missing.push(phase);
if (missing.length) throw new Error(`Missing checklist phases: ${missing.join(', ')}`);

const counts = Object.fromEntries(allowed.map((status) => [status, 0]));
for (const { status } of rows.values()) counts[status]++;
for (const status of allowed) {
  const declared = text.match(new RegExp(`^- ${status}: (\\d+)$`, 'm'));
  if (!declared) throw new Error(`Missing status summary line for ${status}`);
  if (Number(declared[1]) !== counts[status]) {
    throw new Error(`Summary mismatch for ${status}: declared ${declared[1]}, actual ${counts[status]}`);
  }
}

for (const required of ['c8f72da80594a8466ea5582d6b55951020146e89', '0.19.0', '56049185254405e04ce4fd2690de9fb2dc9d68a677491ed32229a405b5b0a521']) {
  if (!text.includes(required)) throw new Error(`Missing baseline or upload fact: ${required}`);
}

const summary = allowed.filter((status) => counts[status]).map((status) => `${counts[status]} ${status}`).join(', ');
console.log(`Project Perfection checklist: 35 phases checked (${summary}).`);
