---
name: PRPL
camp: verification
spans_camps: [syntactic]
one_liner: "A typed, colourless-async systems language co-designed for humans and AI coding agents, with refinement schemas, vendored Z3 prove blocks, bounded memory, and a canonical GBNF grammar."
url: https://prpl.sndv.xyz/
repo: thecharge/prpl-lang
paper: null
author: Radoslav Sandov
implementation_language: Rust
compilation_target: "Native executables via C11 and LLVM (Linux, macOS, Windows, FreeBSD, OpenBSD), WebAssembly (WASI and browser), GPU kernels (NVIDIA CUDA PTX, AMD ROCm HIP, SPIR-V, WGSL), bare-metal MCUs, OCI containers, and a reference VM"
license: MIT
maturity: working_compiler
date_appeared: "2026-12"
agent_tooling:
  - llms.txt (repository and prpl.sndv.xyz)
  - SKILL.md (prpl-agent-authoring and prpl-programming) and AGENTS.md
  - Canonical GBNF grammar (prpl.gbnf) and constrained-decoding benchmark harness
  - Compact <2,000-token API and memory signature export (prpl sig)
  - JSON diagnostics and diagnostic catalogue lookup (prpl check --json, prpl test --json, prpl diag --json)
  - Automated diagnostic fix patches (prpl fix) and canonical formatter (prpl fmt)
  - Language server (prpl lsp) and debug adapter (prpl dap)
key_idea: |
  Combine human-reviewed verification boundaries, colourless M:N async and
  distributed execution, runtime resource bounds, and a small canonical grammar
  in one compiler. External inputs arrive as opaque Data that must be validated
  against range- and predicate-refined schemas with `as` and handled explicitly
  with `or`; `prove` blocks discharge invariants through a vendored Z3 solver,
  while `pkg.toml` enforces capability, complexity, and memory limits. A
  27-keyword syntax with unified backtick strings and a canonical GBNF grammar
  targets constrained and unconstrained agent generation.
benchmark:
  label: lang-bench-360
  url: https://github.com/thecharge/prpl-lang/tree/main/lang-bench-360
crossrefs:
  - slug: vera
    name: Vera
    camp: verification
    relation: "Both embed Z3 SMT verification and ship machine-readable diagnostics alongside <code>llms.txt</code> and <code>SKILL.md</code>. Vera mandates contracts and effect rows on every function and removes parameter names via De Bruijn slots; PRPL keeps named parameters, makes <code>prove</code> blocks opt-in, and pairs them with refinement schemas, <code>mem.limit</code> budgets, and native/GPU/MCU targets."
  - slug: qq
    name: qq
    camp: syntactic
    relation: "Both target native systems executables from a compact syntax and ship compiler-driven repair (<code>qq c --fix</code> against <code>prpl fix</code>) plus token-budgeted context (<code>qq x -b</code> against <code>prpl sig</code>). qq centres on borrow checking and self-hosting; PRPL centres on bounded memory scopes, validated <code>Data</code> schemas, and a statically linked Z3 prover."
  - slug: rattle
    name: Rattle
    camp: verification
    relation: "Both target systems code with formal verification. Rattle proves properties in its AnTT proof assistant down to x86-64 machine bytes; PRPL checks opt-in <code>prove</code> blocks with Z3 at source level, adds inline fuzzing, and compiles through C11, LLVM, and WebAssembly."
  - slug: ailang
    name: AILANG
    camp: verification
    relation: "Both restrict side effects through compiler-checked capabilities. AILANG removes loops and tracks row-polymorphic effects in Hindley-Milner signatures; PRPL retains imperative <code>for</code> loops with bounded concurrency (<code>cap</code>), enforces package-level capabilities and complexity limits via <code>pkg.toml</code>, and lowers to native OS kernel sandboxes."
history:
  - when: "Dec 2026"
    what: "First public alpha series (<code>v1.0.0-alpha.1</code> through <code>v1.0.0-alpha.8.8</code>) ships the Rust compiler, reference VM, C11/LLVM/WASM/GPU/MCU backends, vendored Z3 <code>prove</code> checker, human–agent co-design specification (<code>docs/DESIGN.md</code>), agent authoring skill, constrained-decoding harness, browser IDE at <code>prpl.sndv.xyz</code>, and the <code>lang-bench-360</code> suite."
---

## The thesis.

PRPL's design specification (`docs/DESIGN.md`) frames human–agent co-design around an explicit division of labour: humans own data schemas, capability declarations, memory budgets, structural complexity caps, and formal `prove` invariants, while AI coding agents author implementations, refactors, and tests inside those boundaries. Rather than requiring a proof on every function or stripping out imperative control flow, PRPL has four verification mechanisms in one toolchain: inline `test` blocks, parameterised property tests, type-driven fuzzing (`--fuzz`), and `prove` blocks discharged by a statically linked vendored Z3 solver. They sit over a colourless M:N async runtime with bounded concurrency and distributed `@stage` pipelines.

<p class="pullquote">External data arrives opaque and unusable until validated against a typed schema; invariants are proved with Z3 or bounded at compile time.</p>

On the syntactic side, PRPL keeps a 27-keyword grammar, one loop keyword (`for`), newline-terminated statements, and unified backtick strings (so quote-escaping mistakes become an immediate `E001` diagnostic). Features are gated across three progressive levels set in `pkg.toml`: Level 1 for scripts and services, Level 2 for bounded concurrency (`cap`), `mem.limit` budgets, physical units, and `prove` blocks, and Level 3 for distributed `@stage` workers and checkpoints, `@gpu` kernels, and embedded microcontrollers.

## What it looks like.

<div class="code-sample">
  <div class="code">
<pre><span class="kw">type</span> <span class="ty">Person</span> = {
    name: <span class="ty">text</span>(<span class="num">1</span>, <span class="num">50</span>)
    age: <span class="ty">int</span>(<span class="num">0</span>, <span class="num">150</span>)
    city: <span class="ty">text</span> = <span class="str">`unknown`</span>
}
<!-- -->
<span class="kw">fn</span> clamp_unit(x: <span class="ty">int</span>): <span class="ty">int</span> {
    <span class="kw">if</span> x &lt; <span class="num">0</span> { <span class="kw">return</span> <span class="num">0</span> }
    <span class="kw">if</span> x &gt; <span class="num">100</span> { <span class="kw">return</span> <span class="num">100</span> }
    <span class="kw">return</span> x
}
<!-- -->
<span class="ct">prove</span> <span class="str">`clamp_unit stays within [0, 100]`</span> {
    <span class="kw">let</span> x: <span class="ty">int</span> = any()
    <span class="kw">let</span> y = clamp_unit(x)
    assert(y &gt;= <span class="num">0</span> &amp;&amp; y &lt;= <span class="num">100</span>, <span class="str">`clamped result in bounds`</span>)
}
<!-- -->
<span class="ct">@integration</span>
<span class="kw">test</span> <span class="str">`validate csv rows`</span> {
    <span class="kw">let</span> people = read(<span class="str">`data/people.csv`</span>) <span class="kw">as</span> <span class="ty">Person</span>[] <span class="kw">or</span> <span class="kw">exit</span> <span class="str">`bad csv`</span>
    assert(len(people) &gt; <span class="num">0</span>)
}</pre>
  </div>
  <p class="caption">A schema declares length bounds, integer ranges, and defaults in one <code>type</code> block. <code>read()</code> returns opaque <code>Data</code> that cannot be accessed until validated with <code>as</code> and handled with <code>or</code>; <code>prove</code> sends the universal <code>any()</code> obligation to vendored Z3.</p>
</div>

## Distinctive moves.

- **Opaque external `Data` and refinement schemas.** File, HTTP, and external inputs enter as opaque `Data` values. Code cannot index or inspect them until validated with `as` against a schema carrying range bounds (`int(0, 150)`), text lengths (`text(1, 50)`), or custom `check(...)` predicates, with failure handled explicitly through `or`.
- **Four-layer built-in verification.** `prpl test` runs `@unit`, `@integration`, and `@e2e` suites across both tree and slab memory engines and fails on any divergence between them. `test ... for` runs table and property checks, `--fuzz` performs type-driven boundary fuzzing, `prpl mutate` runs mutation testing, and `prpl prove` discharges `prove` blocks via vendored Z3. Loops that can exceed the checked bound report `BOUNDED` and fail unless explicitly accepted with `--accept-bounded`.
- **Compile-time compliance and capability gates.** `pkg.toml` configures `[compliance]` limits (`max_file_lines`, `max_fn_lines`, `max_params`, `max_nesting`, `max_complexity`, `min_coverage`) enforced as `E017` errors in `prpl check`, `prpl build`, and the LSP. Custom `@decorator` transforms run inside a capability-free sandbox (`E015`, `E018`, `E019`), and `prpl sec` audits taint, secrets, and licences.
- **Colourless M:N async, bounded memory, and concurrency.** PRPL avoids `async`/`await` function colouring: per-core `epoll_wait` reactors run fibres for `MayWait` handlers and native stacks for `Sync` handlers, suspending fibres on slow HTTP headers, `sleep`, and outbound `http.get` without blocking worker threads. `for id in ids cap 4` bounds concurrent workers in loop syntax while preserving input order, `mem.limit(bytes) { ... } or fallback` caps managed allocations for a scope, and native builds wire into OS kernel sandboxes (Landlock and seccomp-bpf on Linux, Seatbelt on macOS, Job Objects on Windows, Capsicum on FreeBSD, `pledge`/`unveil` on OpenBSD).
- **Distributed `@stage` execution and authenticated checkpoints.** Functions annotated with `@stage` form remote RPC boundaries served over TCP (`--serve-stage`) with peer topology in `cluster.toml`, distributed OpenTelemetry span propagation, and epoch guards for crash recovery. `@checkpoint` persists atomic SHA-256-verified state that `prpl resume` replays, and `@retry(N)` fails at compile time (`E021`) unless paired with `@idempotent`.
- **Canonical GBNF grammar for constrained decoding.** `tests/grammar/prpl.gbnf` (published at `prpl.sndv.xyz/prpl.gbnf`) specifies the exact output of `prpl fmt` as a GBNF grammar tested with `llama.cpp` and `llguidance`, paired with a constrained-decoding evaluation harness (`benchmarks/constrained_decoding/run_benchmark.py`).
- **Single-source multi-target compilation.** One codebase runs on the reference VM (including a browser WASM IDE at `prpl.sndv.xyz`) or compiles via C11 and LLVM to cross-OS native executables, standalone `wasm32-wasip1` modules, rootless OCI bundles, `@gpu` compute kernels (NVIDIA CUDA PTX, AMD ROCm HIP, SPIR-V, and WebGPU WGSL), and freestanding MCU objects (`rp2040`, `stm32f4`, `stm32h7`, `esp32c3`, `esp32c6`, `esp32c61`, `ch32v003`, `ch32v307`).

## Maturity.

At `1.0.0-alpha.8.8` (December 2026), MIT-licensed, implemented as a Rust workspace with `#![forbid(unsafe_code)]` at the workspace lint level. Prebuilt binaries for Linux, macOS, and Windows and an interactive Rust-WASM browser IDE ship alongside the source repository; native compilation relies on Zig (`zig cc`) or a host C11/LLVM toolchain on `PATH`.

The project publishes `lang-bench-360`, a comparison of six workloads in C, Rust, Zig, C3, Odin, Blood, and PRPL, run in Docker on one machine. In the results of 30 December 2026 the project reports that PRPL's optimised build is the fastest of the seven on four workloads. NDJSON ingestion takes 28.7 ms against 37.0 ms for C. A radix sort of one million pixels takes 6.4 ms against 8.7 ms for C3. Rust is ahead on the ledger workload at 8.0 ms against 8.3 ms. The project gives no ranking for the concurrent key-value workload because PRPL's workers update private keys while the other implementations share tables. The `prove` step in the suite covers two transfer helpers in the ledger and leaves out its transaction loop.

The same results show PRPL's costs. Its first builds take 0.6 to 10.9 seconds against 0.3 seconds or less for C. Repeating a build without editing the source takes 7 to 17 ms. The radix sort uses about 15 MiB of memory against about 9 MiB for C. The project's assessment says that some functions need to be smaller to compile. Its release notes say that the alpha is for experimentation with trusted programs. Its guides for the RP2040 and ESP32-C6 boards say that results from physical boards are unavailable. The constrained-decoding harness has been run on its 50 reference solutions. The project has yet to publish a score from a model.

## Agent tooling.

PRPL ships `docs/DESIGN.md` detailing the human–agent division of responsibility, `llms.txt` in the repository and at `prpl.sndv.xyz/llms.txt`, dedicated `prpl-agent-authoring` and `prpl-programming` `SKILL.md` files, `AGENTS.md`, and the canonical `prpl.gbnf` grammar. `prpl sig` emits a compact sub-2,000-token API and memory signature of a package for prompt context. `prpl check --json`, `prpl test --json`, `prpl ast --json`, `prpl config --json`, `prpl diag --json`, and `prpl sec --json` expose structured diagnostics and compiler registries, while `prpl fix` applies automated diagnostic patches and `prpl fmt` enforces canonical formatting. `prpl doc --check` verifies that documentation snippets match executed test outputs, and `prpl lsp` and `prpl dap` provide editor and debugger integration.
