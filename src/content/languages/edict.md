---
name: Edict
camp: syntactic
spans_camps: [verification, orchestration]
one_liner: "No lexer, no parser, no text form. Programs are JSON ASTs submitted through MCP tool calls; the compiler type-checks, effect-checks and Z3-verifies them, returns structured JSON errors keyed by node ID, and emits sandboxed WebAssembly."
url: https://github.com/Sowiedu/Edict
repo: Sowiedu/Edict
paper: null
author: Patrick Probst (Sowiedu)
implementation_language: TypeScript
compilation_target: WebAssembly (pure-JS encoder; runs under Node.js, in the browser, inside QuickJS, and on Cloudflare Workers via a deploy tool)
license: MIT
maturity: working_compiler
date_appeared: 2026-02
agent_tooling:
  - MCP server (22 tools, 7 resources; stdio and HTTP transports; published as edict-lang on npm and as a Docker image)
  - AGENTS.md
  - SKILL.md files (program writer, compiler dev, testing) under .agent/skills/
  - llms.txt
  - Structured JSON errors keyed by AST node ID, with candidates, expected types and Z3 counterexamples
  - Machine-readable error catalogue (edict_errors)
  - Surgical AST patching by node ID (edict_patch)
  - Compact AST format with abbreviated keys for token-efficient submission
  - Schema auto-migration of older ASTs
key_idea: |
  Edict has no surface syntax at all. The canonical program is a JSON object
  conforming to a published schema, every node carries an agent-generated ID,
  and the MCP server is the intended interface rather than a CLI. A pipeline of
  validator, name resolver, type checker, effect checker and Z3 contract
  verifier answers each submission with typed JSON errors pointing at node IDs,
  so the agent repairs by patching nodes rather than editing text. Verified
  programs compile to WebAssembly with no ambient authority; I/O reaches the
  program only through host adapters.
crossrefs:
  - slug: x07
    name: X07
    camp: syntactic
    relation: "Closest design relative. Both drop text source for a versioned JSON AST and pair it with structured diagnostics and patch-based repair. X07 edits through RFC 6902 JSON Patch and a conventional CLI; Edict patches by agent-assigned node ID and treats MCP as its only front door, with Z3 contracts layered on top."
  - slug: vera
    name: Vera
    camp: verification
    relation: "Same Z3 pre/post machinery and the same WebAssembly target, opposite stance on mandatory proof. Vera requires contracts on every function and falls back to runtime checks where Z3 cannot decide; Edict's spec records contracts as optional, on the grounds that mandatory ones are ceremony, and reports undecidable or timed-out obligations back to the agent as errors."
  - slug: boruna
    name: Boruna
    camp: orchestration
    relation: "Shared orchestration vocabulary, different host. Both ship approval gates, declared capabilities and deterministic replay. Boruna places them in a workflow VM with hash-chained evidence; Edict places them in the function signature, where an approval-gated callee forces every caller to declare an approval gate too."
history:
  - when: "Feb 2026"
    what: "First commit of the compiler on 24 February; the GitHub repository is created the same day."
  - when: "Mar 2026"
    what: "v1.0.0 published to npm as edict-lang (4 March). v1.9.0 (11 March) adds approval gates, capability tokens, first-class tool calls and execution replay; edge deployment and a QuickJS build with a built-in linear-arithmetic solver follow later in the month."
  - when: "Apr 2026"
    what: "v1.23.2 (15 April), the most recent release at the time of writing. Later commits through December 2026 are dependency and security updates."
---

## The thesis.

Edict's README opens with three short sentences: "No parser. No syntax. Agents produce AST directly as JSON." Where most of the syntactic camp tunes a text surface for model tokenisers, Edict removes the surface. An Edict program is a JSON object conforming to a schema the compiler publishes, stored as `.edict.json` and transmitted over Model Context Protocol tool calls. The feature specification lists what the project declines to build: a lexer, a parser, a pretty printer, human-readable errors, and a CLI.

<p class="pullquote">Edict is a programming language designed exclusively for AI agents. No human writes Edict. No human reads Edict source.</p>

The specification frames its design decisions as made by the agent itself, in the first person: the rationale for a JSON AST over a compact syntax reads "I *produce* structured output natively. JSON is my native medium." The same table records that agent-generated node IDs exist so that "I generate the IDs when producing the AST. This gives me stable handles for targeted fixes when errors come back."

## What it looks like.

<div class="code-sample">
  <div class="code">
<pre>{
  <span class="ct">"kind"</span>: <span class="kw">"fn"</span>,
  <span class="ct">"id"</span>: <span class="str">"fn-transfer"</span>,
  <span class="ct">"name"</span>: <span class="str">"transfer_funds"</span>,
  <span class="ct">"params"</span>: [
    { <span class="ct">"kind"</span>: <span class="kw">"param"</span>, <span class="ct">"id"</span>: <span class="str">"p-amount"</span>, <span class="ct">"name"</span>: <span class="str">"amount"</span>, <span class="ct">"type"</span>: { <span class="ct">"kind"</span>: <span class="kw">"basic"</span>, <span class="ct">"name"</span>: <span class="ty">"Int"</span> } },
    { <span class="ct">"kind"</span>: <span class="kw">"param"</span>, <span class="ct">"id"</span>: <span class="str">"p-dest"</span>, <span class="ct">"name"</span>: <span class="str">"destination"</span>, <span class="ct">"type"</span>: { <span class="ct">"kind"</span>: <span class="kw">"basic"</span>, <span class="ct">"name"</span>: <span class="ty">"String"</span> } }
  ],
  <span class="ct">"effects"</span>: [<span class="kw">"io"</span>],
  <span class="ct">"returnType"</span>: { <span class="ct">"kind"</span>: <span class="kw">"basic"</span>, <span class="ct">"name"</span>: <span class="ty">"Int"</span> },
  <span class="ct">"contracts"</span>: [
    { <span class="ct">"kind"</span>: <span class="kw">"pre"</span>, <span class="ct">"id"</span>: <span class="str">"pre-positive"</span>,
      <span class="ct">"condition"</span>: { <span class="ct">"kind"</span>: <span class="kw">"binop"</span>, <span class="ct">"id"</span>: <span class="str">"cmp-gt0"</span>, <span class="ct">"op"</span>: <span class="op">"&gt;"</span>,
        <span class="ct">"left"</span>:  { <span class="ct">"kind"</span>: <span class="kw">"ident"</span>, <span class="ct">"id"</span>: <span class="str">"id-amount-pre"</span>, <span class="ct">"name"</span>: <span class="str">"amount"</span> },
        <span class="ct">"right"</span>: { <span class="ct">"kind"</span>: <span class="kw">"literal"</span>, <span class="ct">"id"</span>: <span class="str">"lit-0-pre"</span>, <span class="ct">"value"</span>: <span class="num">0</span> } } }
  ],
  <span class="ct">"approval"</span>: { <span class="ct">"required"</span>: <span class="kw">true</span>, <span class="ct">"scope"</span>: <span class="str">"per_call"</span>, <span class="ct">"reason"</span>: <span class="str">"wire_transfer"</span> },
  <span class="ct">"body"</span>: [ { <span class="ct">"kind"</span>: <span class="kw">"ident"</span>, <span class="ct">"id"</span>: <span class="str">"id-amount-ret"</span>, <span class="ct">"name"</span>: <span class="str">"amount"</span> } ]
}</pre>
  </div>
  <p class="caption">One function from the project's <code>approval-gates</code> example, lightly reflowed. Effects, a Z3-checked precondition and an approval gate sit as fields alongside the body, and every node carries an ID the compiler's errors refer back to.</p>
</div>

The token cost shows. A one-line function body spends most of its length on `kind` and `id` fields, and the specification concedes that JSON "is token-inefficient for reading", arguing the cost matters only when code is read back into context. The compiler also accepts a compact form with abbreviated keys (`k` for `kind`, `bin` for `binop`) and expands it before validation, which reads as a partial answer to the same pressure.

## Distinctive moves.

**MCP as the only front door.** The compiler pipeline is exposed as MCP tools: `edict_schema` to learn the format, `edict_check` to run validation, name resolution, type checking, effect checking and contract verification, then `edict_compile` and `edict_run`. Around those sit `edict_patch` (apply targeted edits by node ID and re-check), `edict_errors` (the error catalogue as data), `edict_explain`, `edict_lint`, `edict_replay` and a deploy tool for Cloudflare Workers. X07 is the nearest relative in the catalogue, with a JSON AST, structured diagnostics and patch-based repair, but X07 still ships a conventional command line. Edict's spec removes the CLI entirely.

**Errors as repair instructions.** Each error is a typed JSON object rather than a message: an undefined name returns Levenshtein-ranked candidates, a type mismatch returns the expected type, and a failed contract returns a `contract_failure` record naming the contract's node ID and a concrete Z3 counterexample. A Z3 timeout (five seconds per contract, per the spec) or an undecidable predicate comes back as its own error kind and blocks compilation, and the agent is expected to simplify. Unlike Vera, Edict has no runtime-check fallback for what the solver cannot decide.

**Verification without the mandate.** Pre/postconditions and refinement types (`{ i: Int | i > 0 }`) are discharged by Z3, and semantic unit types (`currency<usd>` against `temp<celsius>`) are erased after checking. The spec makes contracts optional, recording the reason as "making them mandatory on every function creates ceremony that slows me down." That puts Edict on the opposite side of the mandatory-contract question from Vera and Aver.

**Orchestration primitives in the signature.** Approval gates propagate at compile time: calling an approval-gated function from one without a gate is an `approval_propagation_missing` error. Capability tokens, first-class tool definitions with retry and timeout policies, provenance and confidence annotations, and deterministic execution replay all arrived in a single release in March 2026. Compiled WebAssembly has no ambient authority; filesystem, HTTP, crypto and environment access reach a program only through a host-supplied `EdictHostAdapter`, with `RunLimits` capping time and memory.

## Maturity.

A working compiler, published on npm as `edict-lang` and as a Docker image, with 41 example programs and a test suite the README puts at 2,675 tests across 136 files. The repository also ships the Universal Agent Skill Format (UASF), a manifest for packaging verified WebAssembly functions as reusable agent "skills". Development was concentrated: v1.0.0 to v1.23.2 shipped between 4 March and 15 April 2026, and the commits since then are dependency and security maintenance. The project publishes an error-recovery benchmark in `benchmarks/error-recovery/`, but its committed results use a mock deterministic repair strategy rather than a model, so they say more about the error format than about agent behaviour. Every human commit is attributed to a single author.

## Agent tooling.

Agent tooling is the language's interface rather than an accessory to it. An MCP server (22 tools, 7 resources including a minimal schema for token-efficient bootstrap and an agent onboarding guide) runs via `npx edict-lang`, over stdio or HTTP, and the repository ships a `server.json` manifest for the official MCP registry. The repository carries `AGENTS.md`, three `SKILL.md` files (program writer, compiler development, testing) and an `llms.txt` that directs agents to the MCP server rather than to the GitHub files. Older ASTs are migrated to the current schema automatically, so a program written against an earlier schema version keeps compiling.
