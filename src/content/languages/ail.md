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
  (the project measures 34 proxy tokens for a seeded type error), and ten
  classes of mistake auto-fix idempotently without model tokens. Effects
  (@fs, @net, @proc, @env, @unsafe) are declared on signatures and checked
  transitively, so what a function may touch is visible without reading
  its body.
crossrefs:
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
the repairs it has to make. Most agent-facing languages compress the source
code. AIL compresses the loop around the source code. The specification an
agent needs is a single markdown file of under 650 tokens, injected once per
session instead of retrieved piecemeal. Diagnostics are compact JSON with
stable codes, measured by the project at 34 proxy tokens for a seeded type
error. Ten classes of common mistake are repaired by an idempotent
auto-fixer that spends no model tokens at all. The claim is that for an
author who pays per token, the error message is a cost centre, and the
compiler should be designed accordingly.

## What it looks like.

<p class="pullquote">When your developer pays per token, error messages are a cost centre.</p>

<div class="code-sample">
  <div class="code">
<pre><span class="kw">use</span> std::io;
<!-- -->
<span class="kw">fn</span> main() -&gt; <span class="ty">i64</span> {
    println(<span class="str">"Hello, AIL!"</span>);
    <span class="kw">return</span> <span class="num">0</span>;
}</pre>
  </div>
  <p class="caption">The surface syntax is deliberately conventional and Rust-like; the agent-specific design sits in the spec budget, diagnostics and tooling rather than in novel notation.</p>
</div>

## Distinctive moves.

Ownership is RAII with non-lexical borrow checking, and concurrency checks
cover Send/Sync boundaries; `spawn` runs on real threads. Effects are
capability annotations on function signatures — `@fs`, `@net`, `@proc`,
`@env`, `@unsafe` — checked transitively, with `main` as the grant point, so
a reviewer or an agent can see what a function may touch from its signature
alone. The compiler is one zero-dependency Rust binary built with plain
`rustc` (no crates, no cargo) that emits strict ISO C11, and it carries its
own MCP server and LSP 3.17 server, so agents and editors talk to
the compiler directly instead of scraping terminal output. A `GAPS.md` ledger
in the repository lists what is unverified or retired, including backends
that were removed rather than faked.

## Maturity.

A working compiler, newly shipped: v2.0.0 is verified by CI execution on
Linux, Windows and macOS, and the project's own 20-task benchmark reports
identical correct output in AIL, Rust, Python and C11, with Python still more
concise for scripts and bare C producing smaller binaries. The package
ecosystem is nearly empty — git and static-registry dependencies with
SHA-256-pinned locks work, but there is no central registry — and
`async`/`await` currently run synchronously with a loud warning. Self-hosting
the compiler in AIL is the stated next phase and has not started.

## Agent tooling.

The sub-650-token specification (`AIL_SPEC_MINI.md`) is the primary agent
interface, backed by an `AIL.agent.md`, compact JSON diagnostics with stable
error codes, an idempotent auto-fixer, a built-in stdio MCP server, and an
LSP 3.17 server for editors. Checks are reported by the project at
sub-millisecond latency, which makes verify-after-every-edit practical inside
an agent loop.
