// Dumps the shop's built-in catalog (web/assets/js/catalog.js) as JSON for build.py.
global.window = {};
require('../../../web/assets/js/catalog.js');
process.stdout.write(JSON.stringify(window.MG_DEFAULT));
