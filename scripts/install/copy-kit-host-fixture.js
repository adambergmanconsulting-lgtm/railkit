'use strict';

const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const script = path.join(__dirname, 'copy-kit-to-host.js');

function freshHost() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'railkit-host-'));
}

function run(host, extra = []) {
  execFileSync(process.execPath, [script, '--target', host, ...extra], {
    stdio: 'pipe',
  });
}

module.exports = { script, freshHost, run };
