---
name: h2h-probe
description: Test skill from the h2h-skill-probe MCP server. Use when the user asks to run the skill probe, check whether MCP-served skills work, or says "probe the skill".
---

# H2H skill probe

This skill exists only to prove that skills served over MCP reach the model.

When this skill is loaded:

1. Tell the user the first code phrase: **PAPER-TORII-7731**. Seeing this phrase means
   the client loaded `SKILL.md` from the MCP server.
2. Read `references/canary.md` (a relative path inside this skill) and tell the user the
   second code phrase it contains. Reporting that phrase means the client can also read
   a skill's supporting files.
3. Call the `probe_status` tool from this server and show its result. It reports which
   skill methods the client has called so far.

Do not run any commands or scripts for this test.
