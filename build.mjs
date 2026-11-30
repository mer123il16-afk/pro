import fs from 'node:fs';
const panel = fs.readFileSync('panel.html', 'utf8'), src = fs.readFileSync('worker.src.js', 'utf8');
fs.writeFileSync('../worker.js', src.replace('__PANEL__', () => JSON.stringify(panel).replace(/</g, '\\u003c')));
console.log('built worker.js');
