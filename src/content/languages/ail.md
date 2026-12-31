---
name: AIL
camp: verification
spans_camps: [syntactic]
one_liner: "Compiled systems language that treats the coding agent's token budget as a design constraint: a sub-650-token spec, compact JSON diagnostics and checked effect annotations."
url: https://github.com/ParsaESC/ail-lang
repo: ParsaESC/ail-lang
paper: null
author: ParsaESC
implementation_language: Rust
compilation_target: ISO C11 (native binaries via a C compiler)
license: MIT OR Apache-2.0
maturity: working_compiler
date_appeared: 2026-12
agent_tooling: [AIL.agent.md, MCP server, LSP 3.17, structured JSON diagnostics, token-budgeted spec]
key_idea: |
  AIL prices the agent's feedback loop in tokens. The full language
  specification is a markdown file of under 650 tokens meant to be injected
  into an agent's context once per session, diagnostics are compact JSON
  (the project measures a median of 25 proxy tokens for a seeded type error),
  and ten classes of mistake auto-fix idempotently without model tokens.
  Effects (@fs, @net, @proc, @env, @unsafe) are declared on signatures and
  checked transitively through direct calls. Pre- and postconditions
  (@pre, @post) are checked at run time in debug and test builds.
crossrefs:
  - slug: ailang
    name: AILANG
    camp: verification
    relation: "Separate projects with similar names. Both check effects at compile time. AILANG is purely functional and grants capabilities at the command line for each run; AIL is a systems language with borrow checking, and an effect annotation on <code>main</code> is the grant."
  - slug: codong
    name: Codong
    camp: syntactic
    relation: "Same diagnosis, different lever. Codong canonicalises syntax so there is one way to write each operation; AIL keeps a conventional Rust-like surface and instead compresses the spec, the diagnostics and the repair loop around it."
  - slug: ilo
    name: ilo
    camp: syntactic
    relation: "Both argue design changes against measured token cost. ilo minimises the tokens in the source itself; AIL accepts longer source than Python in its own benchmark and minimises the tokens around the source — specification, errors and fixes."
history:
  - when: "December 2026"
    what: "v1.0.0 shipped with bilingual English/Persian documentation."
  - when: "December 2026"
    what: "v2.0.0 deleted the Python compiler; the toolchain became a single zero-dependency Rust binary emitting ISO C11, verified by CI on Linux, Windows and macOS."
benchmark:
  label: "20-task agent benchmark v2 (AIL, Rust, Python, C11)"
  url: https://github.com/ParsaESC/ail-lang/tree/main/benchmarks/agent_v2
---

## The thesis.

AIL starts from the observation that an agent author pays for everything it
reads: the specification it is given, the error messages it receives, and
the repairs it has to make. The project therefore sets token budgets for the
material around the source code. The specification an agent needs is a single
markdown file of under 650 tokens, injected once per session. Diagnostics are
compact JSON with stable codes. The project measures a median of 25 proxy
tokens for a seeded type error, counting four characters as one token. An
idempotent auto-fixer repairs ten classes of common mistake without spending
model tokens.

The other half of the design is checking. The compiler checks ownership,
borrowing, and declared effects. A function can state its contract with `@pre`
and `@post`. A failed contract is reported as structured JSON. The test runner
treats `@prop` functions as property tests and can replay a failure from its
seed.

## What it looks like.

<p class="pullquote">The specification an agent needs is one file of under 650 tokens.</p>

<div class="code-sample">
  <div class="code">
<pre><span class="kw">use</span> std::io;
<!-- -->
<span class="kw">fn</span> main() -&gt; <span class="ty">i64</span> {
    println(<span class="str">"Hello, AIL!"</span>);
    <span class="kw">return</span> <span class="num">0</span>;
}</pre>
  </div>
  <p class="caption">The surface syntax is deliberately conventional and Rust-like; the agent-specific design sits in the spec budget, the diagnostics, and the tooling.</p>
</div>

## Distinctive moves.

- **Effects on signatures.** `@fs`, `@net`, `@proc`, `@env`, and `@unsafe`
  annotations declare what a function may touch. A function with no annotation
  is pure. The compiler checks that each caller declares at least the effects
  of the functions it calls. `main` is the grant point. The project's `GAPS.md`
  says that function values have no effect information yet. A pure function can
  therefore call an effectful one through a handle without an error.
- **Contracts and property tests.** `@pre` and `@post` conditions are checked in
  debug and test builds and removed under `--release`. `@prop` runs a function
  against generated inputs.
- **Ownership without a garbage collector.** Memory is managed by RAII with
  non-lexical borrow checking. `spawn` runs on real threads. The compiler
  applies Send and Sync checks to what a thread captures.
- **One compiler binary.** The compiler is written in Rust with no external
  crates and is built with plain `rustc`. It emits strict ISO C11. Agents
  and editors can query it directly through its MCP and LSP 3.17 servers.
- **A ledger of gaps.** `GAPS.md` lists what is unverified or unimplemented. The
  changelog lists the LLVM, CUDA, ROCm, and WebAssembly backends as retired in
  v2.0.0.

## Maturity.

AIL has a working compiler. v2.0.0 was released on 30 December 2026, two days
after v1.0.0, with prebuilt archives for Linux, Windows, and macOS. The
project's CI runs on all three.

The project's 20-task benchmark reports identical correct output in AIL, Rust,
Python, and C11. AIL's source comes to 1,258 proxy tokens against 834 for
Python, 1,330 for Rust, and 1,769 for C11. The median check takes 5 ms against
40 ms for `rustc`. AIL's binaries are smaller than Rust's and larger than C's.

The package ecosystem is nearly empty. Git and static-registry dependencies
work with SHA-256-pinned locks, but there is no central registry.
`async`/`await` run synchronously and the compiler warns when they are used.
Self-hosting the compiler in AIL is the stated next phase and has not started.

## Agent tooling.

The sub-650-token specification (`AIL_SPEC_MINI.md`) is the primary agent
interface, backed by an `AIL.agent.md`, compact JSON diagnostics with stable
error codes, an idempotent auto-fixer, a built-in stdio MCP server, and an
LSP 3.17 server for editors. The MCP server can also run over HTTP on the local
machine, without authentication.
