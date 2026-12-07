// End-to-end checks of server.mjs:
// 1. Modern era (2026-07-28): the raw `server/discover` + `skills/list`
//    exchange Claude Code sends. Skills over MCP only works on this era.
// 2. Legacy era (2025-11-25) with the official client SDK: list and get the
//    skill, read and verify both files, call probe_status.
// Logs go to a temp folder so the real probe log stays clean.

import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport, getDefaultEnvironment } from '@modelcontextprotocol/client/stdio';
import { SkillsClient } from '@modelcontextprotocol/client/ext/skills';

const here = dirname(fileURLToPath(import.meta.url));
const logDir = mkdtempSync(join(tmpdir(), 'skill-probe-'));

function check(cond, label) {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${label}`);
  if (!cond) process.exitCode = 1;
}

// --- 1. modern era, raw JSON-RPC over stdio ---------------------------------
console.log('=== modern (2026-07-28), raw stdio ===');
{
  const meta = {
    'io.modelcontextprotocol/protocolVersion': '2026-07-28',
    'io.modelcontextprotocol/clientInfo': { name: 'skill-probe-selftest', version: '0.1.0' },
    'io.modelcontextprotocol/clientCapabilities': {},
  };
  const child = spawn(process.execPath, [join(here, 'server.mjs')], {
    env: { ...process.env, PROBE_LOG_DIR: logDir },
    stdio: ['pipe', 'pipe', 'inherit'],
  });
  const replies = new Map();
  let buf = '';
  child.stdout.on('data', (d) => {
    buf += d;
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const msg = JSON.parse(buf.slice(0, i));
      buf = buf.slice(i + 1);
      replies.get(msg.id)?.(msg);
    }
  });
  const call = (id, method, params = {}) =>
    new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`${method}: no reply`)), 10_000);
      replies.set(id, (msg) => (clearTimeout(timer), resolve(msg)));
      child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params: { _meta: meta, ...params } }) + '\n');
    });

  const discover = await call(1, 'server/discover');
  check(!discover.error, `server/discover answered (${discover.error?.message ?? 'ok'})`);
  check(discover.result?.supportedVersions?.includes('2026-07-28'), 'server/discover offers 2026-07-28');
  check(!!discover.result?.capabilities?.extensions?.['io.modelcontextprotocol/skills'], 'server/discover declares the skills extension');
  check(!!discover.result?.capabilities?.resources, 'server/discover declares resources');

  const list = await call(2, 'skills/list');
  check(list.result?.skills?.[0]?.uri === 'skill://h2h-probe/SKILL.md', 'skills/list on 2026-07-28 returns the skill');
  check(typeof list.result?.ttlMs === 'number' && !!list.result?.cacheScope, 'skills/list carries ttlMs and cacheScope');

  const read = await call(3, 'resources/read', { uri: 'skill://h2h-probe/references/canary.md' });
  check(read.result?.contents?.[0]?.text?.includes('LANTERN-KOI-4096'), 'resources/read on 2026-07-28 returns canary.md');

  child.stdin.end();
  child.kill();
}

// --- 2. legacy era, official client SDK ---------------------------------------
{
  console.log('\n=== legacy (2025-11-25), client SDK ===');
  const client = new Client({ name: 'skill-probe-selftest', version: '0.1.0' });
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [join(here, 'server.mjs')],
    env: { ...getDefaultEnvironment(), PROBE_LOG_DIR: logDir },
    stderr: 'inherit',
  });

  await client.connect(transport);
  const skills = new SkillsClient(client);

  check(skills.supported, 'server declares io.modelcontextprotocol/skills');

  const { skills: entries } = await skills.list();
  check(entries.length === 1, `skills/list returns 1 skill (got ${entries.length})`);
  const entry = entries[0];
  check(entry?.uri === 'skill://h2h-probe/SKILL.md', `skill URI is skill://h2h-probe/SKILL.md (got ${entry?.uri})`);
  check(Array.isArray(entry?.resources) && entry.resources.length === 2, 'manifest lists SKILL.md + canary.md with digests');

  const { skill } = await skills.get(entry.uri);
  check(skill.frontmatter.name === 'h2h-probe', 'skills/get returns the same skill');

  const main = await skills.read(skill);
  check(main.verified !== false && main.text?.includes('PAPER-TORII-7731'), 'SKILL.md reads, verifies, contains phrase 1');

  const canary = await skills.read(skill, 'references/canary.md');
  check(canary.verified !== false && canary.text?.includes('LANTERN-KOI-4096'), 'canary.md reads, verifies, contains phrase 2');

  const status = await client.callTool({ name: 'probe_status', arguments: {} });
  const text = status.content?.[0]?.text ?? '';
  check(/skills\/list called: yes/.test(text), 'probe_status saw skills/list');
  check(text.includes('skill://h2h-probe/references/canary.md'), 'probe_status saw the canary read');

  console.log('\n--- probe_status output ---\n' + text);
  await client.close();
}
