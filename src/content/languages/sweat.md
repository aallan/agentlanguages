---
name: Sweat
camp: verification
spans_camps:
  - syntactic
  - orchestration
one_liner: "Self-hosted, zero-libc native systems language with explicit effects, ownership checking, runtime contracts, and @forbid(unsafe) guardrails. Ships structured JSON/SARIF diagnostics, sweat fix, offline agent docs, and two MCP servers."
url: https://sweat.sh
repo: taserob/sweat-lang
paper: null
author: Tase Technologies
implementation_language: Sweat (self-hosted, bootstrapped from a pinned Sweat seed)
compilation_target: Static PIE ELF64 (Linux x86-64 and AArch64), Mach-O ARM64 (macOS and iOS objects), PE32+ (Windows x64 and UEFI), and WebAssembly (Wasm32); direct emitters, no LLVM or libc by default
license: MIT
maturity: working_compiler
date_appeared: 2026-12
agent_tooling:
  - AGENTS.md, offline llms.txt, llms-full.txt, dictionary.json, and authoritative EBNF grammar (docs/grammar.lark) mirrored on sweat.sh
  - Structured JSON and SARIF diagnostics with stable E####/L#### codes, sweat explain, and multi-pass auto-fix (sweat fix)
  - Built-in sweat mcp compiler server and standalone sweat-mcp server (with manifest at /.well-known/mcp.json)
  - Built-in LSP language server, canonical formatter (sweat fmt), semantic inspector (sweat inspect), and AST/call-graph queries (sweat query)
  - Offline agent skills CLI (sweat skills) and starter templates configured with safety lints
key_idea: |
  Sweat pairs a self-hosted native compiler (no LLVM, no libc and no external
  linker by default) with explicit compile-time constraints aimed at both human
  readers and coding agents. Functions declare `io`, `async`, `unsafe`, `fails`,
  and user-defined algebraic effects; ownership, borrow and alias checks run
  without garbage collection; `requires` and `ensures` contracts execute as
  checked preconditions and postconditions; and project-level guardrails such as
  `@forbid(unsafe)` and `@deny(unused_must_use)` reject unsafe boundaries or
  discarded errors before code generation. The compiler emits static PIE
  binaries directly alongside structured JSON/SARIF diagnostics, `sweat fix`,
  and a generated offline reference dictionary for agents.
crossrefs:
  - slug: zero
    name: Zero
    camp: verification
    relation: "Both target agent-authored systems programming with tiny native binaries, direct emitters (no LLVM), structured JSON diagnostics with stable error codes, `explain` and `fix` workflows, and CLI-served agent guidance. Zero uses capability objects on `main` and a C bootstrap compiler; Sweat self-hosts with algebraic effects, borrow checking, runtime contracts, and an embedded standard library."
  - slug: codex
    name: Codex
    camp: verification
    relation: "Both self-host without libc or a garbage collector and treat a byte-identical `stage2 == stage3` self-host fixpoint as a compiler acceptance gate. Codex uses dependent and linear types with proof blocks on bare metal; Sweat uses ownership/borrow checking, runtime-checked contracts, and a conventional brace syntax targeting Linux, macOS, Windows, UEFI, and WebAssembly."
  - slug: pact
    name: Pact
    camp: verification
    relation: "Both surface effects and error channels in function signatures and ship a built-in MCP server and LSP alongside the toolchain. Pact runs on a tree-walking Rust interpreter centred on intent blocks and web routes; Sweat compiles natively to static executables with no runtime interpreter."
  - slug: with
    name: With
    camp: syntactic
    relation: "Both are self-hosted systems languages with ownership-based memory safety and agent guidance shipped with projects. With compiles through LLVM and prioritises C import and migration; Sweat avoids LLVM and libc by default, emitting static PIE, Mach-O, PE32+ and Wasm32 outputs directly while keeping opt-in C FFI and header binding generation."
history:
  - when: "Dec 2026"
    what: "First public preview snapshot published at taserob/sweat-lang under the MIT licence, with self-hosted x86-64/AArch64/Wasm32 backends, desktop support for macOS ARM64 and Windows x64, and machine-readable reference endpoints on sweat.sh."
---

## The thesis.

Sweat starts from the premise that agent-authored systems code still has to be readable, small, and safe to execute without a heavy run-time. Rather than replacing human-readable syntax with an IR or requiring an external SMT solver, the compiler enforces explicit boundaries directly: effect annotations on signatures, ownership and aliasing checks on values, checked arithmetic and bounds traps, runtime-checked contracts, and opt-in project guardrails such as `@forbid(unsafe)`. Around those checks it ships a machine-readable toolchain (`check --json`, `lint`, `fix`, `inspect`, `explain`, `query`, LSP, and two MCP servers) so an agent can diagnose and repair code without scraping prose.

<p class="pullquote">No LLVM, no libc by default, and no external linker by default.</p>

## What it looks like.

<div class="code-sample">
  <div class="code">
<pre><span class="kw">use</span> std.pqc (sha512)
<!-- -->
<span class="kw">error</span> <span class="ty">EmptyInput</span>
<!-- -->
<span class="ct">@derive</span>(<span class="ty">Eq</span>, <span class="ty">Hash</span>, <span class="ty">Json</span>, <span class="ty">Debug</span>)
<span class="kw">struct</span> <span class="ty">Job</span> {
  name: <span class="ty">String</span> <span class="op">=</span> <span class="str">"default"</span>
  payload: <span class="ty">String</span> <span class="op">=</span> <span class="str">""</span>
<!-- -->
  <span class="kw">fn</span> label <span class="op">-&gt;</span> <span class="ty">String</span> { self.name }
<!-- -->
  <span class="kw">fn</span> digest <span class="ct">fails</span> <span class="ty">EmptyInput</span> <span class="op">-&gt;</span> <span class="ty">String</span> {
    <span class="ct">requires</span> <span class="op">!</span>self.name.is_empty
    <span class="kw">if</span> self.payload.is_empty { <span class="kw">fail</span> <span class="ty">EmptyInput</span> }
    <span class="kw">let</span> tag <span class="op">=</span> self.name[..<span class="num">4</span>]
    <span class="str">"<span class="sl">{tag}</span>:<span class="sl">{sha512(self.payload)}</span>"</span>
  }
}
<!-- -->
<span class="kw">fn</span> worker(ch: <span class="ty">Channel</span>[<span class="ty">String</span>], job: <span class="ty">Job</span>) <span class="ct">async</span> {
  <span class="kw">let</span> line <span class="op">=</span> job.digest() <span class="kw">else</span> <span class="str">"<span class="sl">{job.name}</span>:empty"</span>
  ch.send(line)
}
<!-- -->
<span class="kw">fn</span> main() <span class="ct">async</span> <span class="ct">io</span> {
  <span class="kw">let</span> job <span class="op">=</span> <span class="ty">Job</span>(name: <span class="str">"config"</span>, payload: <span class="str">r"sweat\raw"</span>)
  print(<span class="str">"job=<span class="sl">{job.label()}</span> json=<span class="sl">{job.to_json()}</span>"</span>)
<!-- -->
  <span class="kw">let</span> ch <span class="op">=</span> <span class="ty">Channel</span>[<span class="ty">String</span>](<span class="num">4</span>)
  <span class="kw">scope</span> {
    <span class="kw">spawn</span> worker(ch, job)
    <span class="kw">if let</span> result <span class="op">=</span> ch.recv() {
      print(result)
    }
  }
}</pre>
  </div>
  <p class="caption">From the Sweat README: typed <code>fails</code> error channels, a <code>requires</code> contract inside the function body, explicit <code>async</code> and <code>io</code> effects, structured concurrency with <code>scope</code> and <code>spawn</code>, and derived serialisation.</p>
</div>

## Distinctive moves.

- **Self-hosted native backends with a fixpoint gate.** The compiler is written in Sweat, bootstraps from a pinned Sweat seed (`stage1` → `stage2` → `stage3`), and checks `stage2 == stage3` by SHA-256. Its emitters produce static PIE ELF64, Mach-O ARM64, PE32+ Windows/UEFI, and Wasm32 outputs directly with linear-scan register allocation, SROA, LICM, escape promotion, and SIMD code generation. The project reports that a stripped `hello` example is 840 bytes on x86-64 and 792 bytes on AArch64 with no `PT_INTERP` and no RWX segments.
- **Explicit effects, contracts, and guardrails.** Functions declare `io`, `async`, `unsafe`, `fails`, and user-defined algebraic effects, while `requires` and `ensures` clauses are checked at run time. Workspaces and modules can set `@forbid(unsafe)` and `@deny(unused_must_use)` so agents cannot silently introduce unsafe blocks or drop `Result` and `Option` values.
- **Embedded zero-libc standard library.** Standard library modules are embedded in the compiler and dead-code-eliminated per program; the README states they are zero-libc except for `std.vulkan` and `std.ffi`'s `DynLib` via `--link-c`. Packages support SHA-512 lockfiles and ML-DSA-87 signed local or HTTPS distribution.
- **Compiler-generated reference surface.** Every build target stays paired with `docs/agent/llms.txt`, `llms-full.txt`, `dictionary.json`, an authoritative EBNF grammar mirrored from `SPEC.md`, and `/.well-known/mcp.json` on `sweat.sh`, generated from the compiler itself so agent docs track the standard library and diagnostic registry.

## Maturity.

Sweat is published as an alpha developer preview at `taserob/sweat-lang` (snapshot-per-release repository; ongoing development takes place separately) with prebuilt SDK archives for Linux, macOS on Apple silicon, and Windows x64. Its readiness notes describe concurrency, installation, and local security checks as exercised on Linux x86-64, while noting clear boundaries: independent memory-safety and external security reviews are still pending, Linux ARM64 is tested primarily under QEMU rather than production hardware, desktop runtime support has target-specific limits documented in `docs/DESKTOP.md`, and the package ecosystem is early. Because it avoids LLVM, language features and optimisations are implemented directly across each backend and can vary by target.

## Agent tooling.

The repository ships `AGENTS.md`, `SPEC.md`, `docs/grammar.lark`, offline agent skills managed via `sweat skills`, and generated reference bundles (`llms.txt`, `llms-full.txt`, `dictionary.json`) mirrored at `sweat.sh`. The CLI exposes `check --json`/`--sarif`, `lint`, `fix` (multi-pass auto-fix for missing effects, `let`→`var`, `inout`, `let _ =`, and close typos), `inspect`, `explain`, `expand`, `asm`, `bloat`, `query` (AST, impact, symbol lookup, references, rename previews), `generate` (typed HTML and parameterised SQL readers), `fmt`, `doc`, and a built-in LSP server. Two MCP servers are provided: the built-in `sweat mcp` compiler server and a standalone `sweat-mcp` server covering builds, diagnostics, formatting, and multi-target `sweat_verify`.
