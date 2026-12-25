---
name: Tane
camp: syntactic
spans_camps: [verification]
one_liner: "A statically typed S-expression language whose entire specification fits in a one-page SKILL.md, compiling to WASI Preview 1 WebAssembly with a seeded deterministic simulator and headless framebuffer capture."
url: https://github.com/moli-green/tane
repo: moli-green/tane
paper: null
author: Shinya Koyano (with Google Antigravity)
implementation_language: Rust
compilation_target: WASI Preview 1 WebAssembly (.wasm)
license: MIT
maturity: working_compiler
date_appeared: 2026-12
agent_tooling:
  - SKILL.md (one-page ~80-line language specification)
  - Structured JSON diagnostics (--json on check, build, run, sim, test)
  - Deterministic multi-seed runner (tane sim, tane test --seeds, tane snapshot)
  - Headless framebuffer renderer (tane frame --png --ascii --json)
  - S-expression AST editor (tane-ed)
key_idea: |
  Rather than adding formal contracts and proof assistants so humans can
  audit proofs, Tane keeps the language surface small enough to fit in a
  single-page SKILL.md and shifts confidence to fast, deterministic
  execution. Every compiled WASI Preview 1 module runs unchanged in a
  browser, under real OS entropy, or inside a seeded deterministic host
  that supports multi-seed assertion sweeps, golden snapshots and headless
  PNG/ASCII framebuffer inspection.
crossrefs:
  - slug: truss
    name: Truss
    camp: verification
    relation: "Same premise that agents author the code, opposite bet on where token budget goes. Truss spends authoring tokens on formal contracts and replayable package proofs; Tane omits formal proofs in favour of a one-page S-expression grammar and rapid seeded WASI simulation."
  - slug: rattle
    name: Rattle
    camp: verification
    relation: "Rattle pairs a Rust-like surface with a dependently typed proof assistant (AnTT) so humans review contracts rather than code; Tane assumes formal contracts for stateful, interactive software are themselves difficult to specify and instead equips the agent with deterministic replay and headless visual feedback."
  - slug: nanolang
    name: NanoLang
    camp: verification
    relation: "Both use compact prefix syntax and target WebAssembly. NanoLang enforces mandatory shadow test blocks on every function and proves its core in Coq; Tane relies on exhaustive enum matching, bounds-checked arrays/bytes, runtime assertions and seeded simulation sweeps without a theorem prover."
history:
  - when: "Dec 2026"
    what: "Initial public release with Rust compiler (wasm-encoder), deterministic wasmi runtime, TaneOS (a 320x200 framebuffer mini-OS with six interactive apps), headless PNG/ASCII frame capture, and the tane-ed S-expression editor."
---

## The thesis.

Tane ("seed" in Japanese) starts from a pragmatic counterpoint to proof-heavy agent languages. Rather than assuming the agent must be constrained by formal contracts and proofs — which require humans to specify and audit exact contracts for stateful or interactive behaviour — Tane starts from trusting the agent and giving it a fast, deterministic environment in which it can simulate, test and visually inspect its own output. The entire language is kept small enough to fit in an ~80-line `SKILL.md` so an agent can load the whole specification in a single context read and write syntactically valid code without grammar drift.

<p class="pullquote">The entire language fits in SKILL.md (~80 lines) so AI agents can read and write accurate code on the first try.</p>

Because every Tane program compiles to standard WASI Preview 1 WebAssembly (`wasm-encoder`), the exact same `.wasm` artefact executes under real OS clocks and entropy (`tane run`), inside a browser Canvas (`os/web/index.html`), or inside a seeded deterministic host (`wasmi`) that virtualises `random_get` and `clock_time_get`. The compiler therefore treats deterministic simulation, multi-seed assertion sweeps (`tane test --seeds 1..100`) and headless framebuffer capture (`tane frame`) as first-class verification primitives.

## What it looks like.

<div class="code-sample">
  <div class="code">
<pre><span class="cm">; Algebraic data types with exhaustive match and deterministic WASI PRNG</span>
(<span class="kw">enum</span> <span class="ty">OsTask</span>
  (TaskShell)
  (TaskShooter)
  (TaskRogue)
  (TaskDanmaku))
<!-- -->
(<span class="kw">fn</span> current-task () <span class="ty">OsTask</span>
  (<span class="kw">cond</span>
    ((<span class="op">=</span> os-task-id <span class="num">1</span>) (TaskShooter))
    ((<span class="op">=</span> os-task-id <span class="num">3</span>) (TaskRogue))
    ((<span class="op">=</span> os-task-id <span class="num">6</span>) (TaskDanmaku))
    (<span class="kw">else</span> (TaskShell))))
<!-- -->
(<span class="kw">export-fn</span> os-step ((keys <span class="ty">i64</span>)) <span class="ty">i64</span>
  (<span class="kw">set!</span> os-frame (<span class="op">+</span> os-frame <span class="num">1</span>))
  (<span class="kw">match</span> (current-task)
    ((TaskShell) <span class="num">0</span>)
    ((TaskShooter) (shooter-step keys) <span class="num">0</span>)
    ((TaskRogue) (rogue-step keys) <span class="num">0</span>)
    ((TaskDanmaku) (danmaku-step keys) <span class="num">0</span>)))</pre>
  </div>
  <p class="caption">Excerpt from TaneOS (<code>os/kernel.tane</code> and <code>os/main.tane</code>). Types are explicit on parameters and return values, <code>match</code> enforces exhaustiveness over <code>enum</code> variants, and <code>export-fn</code> exposes WebAssembly entry points for both browser hosts and headless CLI capture.</p>
</div>

## Distinctive moves.

- **One-page S-expression grammar.** Pure prefix syntax eliminates operator-precedence ambiguity and keeps AST boundaries identical to parenthesis boundaries. Types are limited to `i64`, `bool`, `str`, `unit`, bounds-checked `array` and `bytes`, `record` product types, and `enum` sum types with exhaustive `match`.
- **Single binary across real, browser and seeded WASI hosts.** `tane sim --seed N` and `tane test --seeds 1..100` run the compiled `.wasm` through a deterministic `wasmi` host where `random_get` uses a seeded SplitMix64 stream and `clock_time_get` advances a virtual clock, hashing stdout for golden snapshot checks (`tane snapshot`).
- **Headless visual verification (`tane frame`).** For graphical or interactive Wasm programs exporting framebuffer hooks (`os-fb-ptr`, `os-step`, `os-render`), `tane frame` drives scripted text and key inputs deterministically, hashes the 320×200 RGBA framebuffer, and writes scaled PNGs or 80×25 ASCII dumps with zero browser or HTTP server overhead.
- **Honest scope and current strains.** Linear memory uses a bump allocator with no garbage collector, so long-running programs must pre-allocate buffers into globals to avoid OOM traps. There is no floating-point primitive (`i64` fixed-point is used for physics and trigonometry), the standard library is minimal (`std/str.tane`), and deeply nested S-expression control flow can still trigger parenthesis-balancing errors when edited as plain text without an S-expression-aware editor.

## Maturity.

The repository ships a working Rust compiler (`src/sexpr.rs`, `src/ast.rs`, `src/typecheck.rs`, `src/codegen.rs`) emitting WASI Preview 1 `.wasm` directly via `wasm-encoder`, plus a deterministic `wasmi` runtime (`src/runtime.rs`, `src/frame.rs`). The codebase exercises the compiler with **TaneOS**, a 320×200 RGBA framebuffer mini-OS containing an interactive shell, bitmap font renderer, retro synth SFX queue and six playable applications (space shooter, LoRa mesh flooding simulator, seeded roguelike with raycast FOV, reaction-diffusion ecosystem, scrolling platformer and horizontal bullet-hell shooter), alongside headless playtester bots (`os/tests/`) and an active-learning black-box deduction game (`games/blackbox.tane`). GitHub Actions CI runs `tane test`, `tane sim` and `tane frame` on every push.

## Agent tooling.

`SKILL.md` documents the full language in ~80 lines. Every compiler subcommand (`check`, `build`, `run`, `sim`, `test`, `frame`) supports `--json` for machine-readable diagnostics and simulation reports. The repository also includes `tane-ed` (`src/bin/tane-ed.rs`), an S-expression AST editor with top-level outlines, content-hash anchors and parenthesis validation, designed so agents can patch individual definitions without breaking balanced forms.
