// The addon (native/*.mm). The self-test runs on its own build of it (HAUS_NATIVE).
const path = require('node:path');

module.exports = require(process.env.HAUS_NATIVE || path.join(__dirname, '..', 'build', 'haus.node'));
