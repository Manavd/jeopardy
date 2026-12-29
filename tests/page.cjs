// Reads a page with its own script files put back in place, so tests see all of its code at once.
const fs = require('node:fs');
module.exports = file => fs.readFileSync(file, 'utf8').replace(/(<script[^>]*?) src="\.\/([\w-]+\.js)"([^>]*>)/g, (_, a, src, b) => a + b + '\n' + fs.readFileSync(src, 'utf8'));
