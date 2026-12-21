---
name: Kerno
camp: verification
spans_camps:
  - syntactic
one_liner: "RFC v0.1 proposal for an AI-native full-stack web language; no compiler, runtime or CLI exists yet. Proposes explicit effect signatures, a compiler-derived client/server split, first-class relational schemas and structured JSON diagnostics for coding agents."
url: https://github.com/ricalamino/kerno
repo: ricalamino/kerno
paper: null
author: Ricardo Alamino
implementation_language: None (specification only)
compilation_target: "None yet — proposed target is TypeScript + React + PostgreSQL (planned Phase 2 transpiler)"
license: MIT
maturity: thought_experiment
date_appeared: 2026-12
agent_tooling:
  - "AGENTS.md with contribution rules for agents and a proposed compact JSON diagnostic contract for kerno check --json (not implemented)"
key_idea: |
  Kerno proposes a single, strictly typed full-stack language in which the compiler owns the client/server boundary, the relational database schema, side-effect tracking and error diagnostics, so that a coding agent can read one or two files, make a local edit and get deterministic feedback. Functions declare their side effects in the signature (! [db, net]), the compiler is meant to split server queries, RPC endpoints and client bundles without "use client" / "use server" directives, and diagnostics are specified for machine consumption as compact JSON with location, expected versus received contract, root cause and a minimal patch suggestion. All of this is specification: the repository states plainly that the language does not exist yet.
crossrefs:
  - slug: ailang
    name: AILANG
    camp: verification
    relation: "Same lever, different scope. AILANG ships capability-based effect types (IO, FS, Net, Clock, AI) granted per run; Kerno proposes lighter effect tags (! [db, net, fs, clock]) inside a full-stack web language. AILANG has a working compiler; Kerno is an RFC with no implementation."
  - slug: vera
    name: Vera
    camp: verification
    relation: "Both shape compiler diagnostics as corrective feedback for the model. Vera ships diagnostics that state what broke, why and a concrete fix; Kerno specifies compact JSON diagnostics with expected versus received contract, root cause and a minimal patch suggestion, but has not built them."
  - slug: axis
    name: Axis
    camp: syntactic
    relation: "Both target agent-authored backend and database code. Axis is a working backend API language that emits SQL DDL, server and client artefacts from twelve constructs; Kerno proposes relational schemas, typed queries and UI in one indentation-based language, and exists only as a specification."
  - slug: spec
    name: Spec
    camp: unclassified
    relation: "Fellow design proposal. Spec is a v0.2 draft for a multi-agent IR with a browser POC; Kerno is an RFC v0.1 for a full-stack web language with no prototype. Both are catalogued as design positions rather than working compilers."
history:
  - when: "Dec 2026"
    what: "Repository created on 18 December with the README and RFC-0001 (Draft v0.1); AGENTS.md added the same day."
  - when: "Dec 2026"
    what: "RFC revised on 20 December to incorporate feedback tracked in issues #1–#4 (effect granularity, split manifest, migration risk classes, benchmarks)."
  - when: "Dec 2026"
    what: "MIT LICENSE and CONTRIBUTING.md added on 21 December."
---

## What it is.

[Kerno](https://github.com/ricalamino/kerno) is an open specification, not a working language. The README opens with "This language does not exist yet": there is no compiler, no runtime and no CLI to install, and the repository holds the RFC (`RFC-0001.md`, "Draft (v0.1) — Proposal only"), a project README, `AGENTS.md`, `CONTRIBUTING.md` and an MIT licence. The RFC was created in December 2026 and invites critique from human engineers and AI coding agents.

The proposal targets full-stack web applications, which it describes as stacks agents assemble from TypeScript, React, Next.js, Node, Prisma, Tailwind and configuration files. Its stated thesis is that a language for coding agents should read like an executable specification: short enough to fit whole features in context, strict enough for the compiler to catch mistakes immediately, and explicit enough that the agent never has to guess what happens in another file.

## What it looks like.

<div class="code-sample">
  <div class="code">
<pre><span class="kw">fn</span> pay_order(order_id: <span class="ty">OrderId</span>) -&gt; <span class="ty">Result</span>&lt;<span class="ty">Receipt</span>, <span class="ty">PaymentError</span>&gt; <span class="op">!</span> [<span class="ct">db</span>, <span class="ct">net</span>]</pre>
  </div>
  <p class="caption">The only Kerno syntax shown in RFC-0001: a function signature with an explicit return type, a <code>Result</code> error type and a declared effect list. Pure functions would carry no <code>! [...]</code> clause.</p>
</div>

## Distinctive moves.

- **Explicit effect signatures.** Side effects are part of the function contract, with lightweight effect tags (`! [db, net, fs, clock]`) rather than full algebraic effect handlers. Whether `db` should split into `db.read` and `db.write` is an open question.
- **Compiler-derived client/server split.** No `"use client"` / `"use server"` directives; the compiler would inspect the dependency graph and split server queries, RPC calls and client bundles. A deterministic split manifest and diagnostics for ambiguous placement are proposed, not decided.
- **Relational database as a language construct.** Table schemas and SQL-like queries would be native syntax checked at compile time, PostgreSQL-first, with no separate ORM or code-generation step.
- **Locality and boundary typing.** Python-style indentation, inferred local types, mandatory explicit types at schemas, signatures and API boundaries, and a target edit radius of one or two files.
- **Machine-first diagnostics.** Compact JSON diagnostics with file, line and column, expected versus received contract, root cause and a minimal patch suggestion. For effect errors, the RFC prefers tracing the call chain to the offending write over suggesting that the caller be granted more permissions.
- **Immutability by default and errors as values** (`Result<T, E>`) instead of silent exception handling.

The RFC compares itself with MoonBit, Vera and AILANG, and argues that none of them applies these design choices directly to full-stack web applications with a relational database and UI.

## Maturity.

Specification only. The roadmap lists four unstarted phases: Phase 0 side-by-side examples and token benchmarks against Next.js + Prisma, a Phase 1 toy parser and effect checker emitting JSON diagnostics (`kerno check --json`), a Phase 2 transpiler to TypeScript + React + PostgreSQL, and a Phase 3 agent-loop benchmark. The RFC states that no examples or benchmarks exist yet and none have been run. The v0.1 non-goals rule out custom LLVM, native or WebAssembly backends, macros and decorators. Open design questions include indentation versus braces, the styling model, boundary-split edge cases, effect granularity, cold-start accuracy, migration risk classification and type inference across async boundaries.

## Agent tooling.

`AGENTS.md` is written for agents contributing to the Kerno repository. It tells them never to claim something runs unless they executed it, and it defines a proposed JSON diagnostic contract for the planned `kerno check --json` command, including fields such as `code`, `expected`, `received`, `cause`, `target`, `call_chain` and `fix`. No checker, language server or MCP server is implemented; the RFC lists a small self-contained spec file and an optional MCP server as a planned mitigation for the lack of training data.
