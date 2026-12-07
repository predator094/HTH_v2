#!/usr/bin/env node
// Test MCP server: serves the skills in ./skills over the Skills extension
// (io.modelcontextprotocol/skills, SEP-2640) and records which methods each
// client calls, so we can see which platforms actually load MCP-served skills.
//
// stdio only. stdout carries the protocol, so everything else goes to stderr
// or to logs/probe.jsonl.

import { appendFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { McpServer } from '@modelcontextprotocol/server';
import { StdioServerTransport, serveStdio } from '@modelcontextprotocol/server/stdio';
import { loadSkills } from '@modelcontextprotocol/server/ext/skills/node';

const here = dirname(fileURLToPath(import.meta.url));
const logDir = process.env.PROBE_LOG_DIR ?? join(here, 'logs');
const logFile = join(logDir, 'probe.jsonl');
mkdirSync(logDir, { recursive: true });

const session = {
  startedAt: new Date().toISOString(),
  pid: process.pid,
  client: null, // { name, version } once seen
  protocolVersion: null,
  calls: {}, // method -> count
  skillFilesRead: [], // skill:// URIs read through resources/read
};

const SKILL_METHODS = ['skills/list', 'skills/get', 'resources/directory/read'];

function log(event) {
  const line = JSON.stringify({ t: new Date().toISOString(), pid: process.pid, client: session.client?.name ?? null, ...event });
  try {
    appendFileSync(logFile, line + '\n');
  } catch (err) {
    console.error('[skill-probe] could not write log:', err.message);
  }
}

// Picks up client identity from either era of the protocol: the 2025 `initialize`
// handshake, or the 2026-07-28 per-request `_meta` envelope.
function noteClient(msg) {
  const p = msg.params ?? {};
  const info = p.clientInfo ?? p._meta?.['io.modelcontextprotocol/clientInfo'];
  const version = p.protocolVersion ?? p._meta?.['io.modelcontextprotocol/protocolVersion'];
  if (info && !session.client) {
    session.client = { name: info.name, version: info.version };
    log({ event: 'client', clientInfo: info, protocolVersion: version ?? null });
  }
  if (version) session.protocolVersion = version;
}

function observe(msg) {
  if (!msg || typeof msg !== 'object' || !('method' in msg)) return; // responses, not requests
  noteClient(msg);
  const method = msg.method;
  session.calls[method] = (session.calls[method] ?? 0) + 1;
  const uri = msg.params?.uri;
  if (method === 'resources/read' && typeof uri === 'string' && uri.startsWith('skill://')) {
    session.skillFilesRead.push(uri);
  }
  log({ event: 'request', method, ...(uri ? { uri } : {}) });
}

function statusReport() {
  const called = (m) => (session.calls[m] ? `yes (${session.calls[m]}x)` : 'no');
  return [
    `client: ${session.client ? `${session.client.name} ${session.client.version}` : 'unknown'}`,
    `protocol version: ${session.protocolVersion ?? 'unknown'}`,
    `server process started: ${session.startedAt} (pid ${session.pid})`,
    '',
    `skills/list called: ${called('skills/list')}`,
    `skills/get called: ${called('skills/get')}`,
    `resources/directory/read called: ${called('resources/directory/read')}`,
    `skill files read: ${session.skillFilesRead.length ? session.skillFilesRead.join(', ') : 'none'}`,
    '',
    `all methods seen: ${Object.entries(session.calls).map(([m, n]) => `${m}=${n}`).join(', ') || 'none'}`,
    `full log: ${logFile}`,
  ].join('\n');
}

const skills = await loadSkills(join(here, 'skills'), {
  strict: true,
  cacheHint: { ttlMs: 60_000, cacheScope: 'public' },
});

// One McpServer per connection. serveStdio calls this once it knows which
// protocol era the client opened with; the same catalog attaches to each.
function buildServer() {
  const mcp = new McpServer(
    { name: 'h2h-skill-probe', version: '0.1.0' },
    {
      // Deliberately says nothing about the skill: we want to see whether the
      // client discovers it on its own through skills/list.
      instructions:
        'Test server for checking whether MCP-served skills reach the model. Call probe_status to see what this client has requested.',
    },
  );
  mcp.registerTool(
    'probe_status',
    {
      description:
        'Reports which MCP skill methods (skills/list, skills/get, resources/directory/read) this client has called on the server, and which skill files it has read.',
    },
    async () => ({ content: [{ type: 'text', text: statusReport() }] }),
  );
  skills.attach(mcp);
  return mcp;
}

// Passes everything through to the real stdio transport, observing each
// inbound message on the way in.
class ObservingTransport {
  constructor(inner) {
    this.inner = inner;
    inner.onmessage = (msg, extra) => {
      try {
        observe(msg);
      } catch (err) {
        console.error('[skill-probe] observe failed:', err);
      }
      this.onmessage?.(msg, extra);
    };
    inner.onclose = () => this.onclose?.();
    inner.onerror = (err) => this.onerror?.(err);
  }
  start() {
    return this.inner.start();
  }
  send(message, options) {
    return this.inner.send(message, options);
  }
  close() {
    return this.inner.close();
  }
}

// serveStdio, not McpServer.connect(StdioServerTransport): only serveStdio
// answers `server/discover` and serves protocol 2026-07-28, which Skills over
// MCP needs. A plain connect() serves the 2025 revisions only, so clients fall
// back to `initialize` and Claude Code never asks for skills.
serveStdio(buildServer, {
  transport: new ObservingTransport(new StdioServerTransport()),
  onerror: (err) => console.error('[skill-probe]', err.message),
});

log({ event: 'start', skills: skills.entries.map((s) => s.uri) });
console.error(`[skill-probe] serving ${skills.entries.length} skill(s); logging to ${logFile}`);

process.on('exit', () => {
  const usedSkills = SKILL_METHODS.some((m) => session.calls[m]);
  log({ event: 'exit', calls: session.calls, skillFilesRead: session.skillFilesRead, usedSkills });
});
