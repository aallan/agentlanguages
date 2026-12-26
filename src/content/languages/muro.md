---
name: Muro
camp: verification
spans_camps: []
one_liner: "Explicit affine dependent type theory in which the agent writes every type, motive and proof. Spec, evidence and run are separated by a checked wall, and only run terms are emitted, to Elixir, C, Rust, Zig, Go, JavaScript and other targets."
url: https://muro-lang.dev
repo: murolang/muro
paper: null
author: Ricardo Corral-Corral
implementation_language: Elixir
compilation_target: "Elixir (BEAM) by default; OTP GenServers; C, Rust, Rattle, Zig, Go, JavaScript, Python, Haskell, V, Bend, Lean 4, Cortex-M0 assembly, WGSL compute kernels, .mbi images; ExUnit, pytest, Rust, C# and F# xUnit test suites; run terms only"
license: MIT
maturity: working_compiler
date_appeared: 2026-09
agent_tooling:
  - AGENTS.md
  - llms.txt
  - "Six bundled agent skills (muro-book, muro-check, muro-emit, muro-gen, muro-synth, muro-contracts), installed by muro skills add"
  - "For agents manual page (operational contract)"
  - "machine-readable manual manifest (manual/manifest.yml)"
  - "Self-contained muro binary (no Elixir or Erlang required)"
  - "muro gen --check (fails when a committed generated file and its book disagree)"
  - "line:col checker errors with expected/context for holes"
  - "muro check --json (one JSON document, schema muro.check/v1)"
  - "muro lsp (stdio Language Server Protocol server)"
  - "muro synth, muro fill and muro mutate"
key_idea: |
  The agent, not the human, carries the cost of formal verification. Every definition is tagged spec, evidence or run, and the checker forbids
  promotion across the boundary: a spec never becomes evidence, evidence never
  becomes a run. Run and evidence terms are affine and structurally recursive;
  there are no implicits, unification, metavariables or tactics, so every type
  and proof step is written out. The same book can also describe protocols
  between processes: sessions, choreographies, keyed families and temporal
  formulas. Only run terms are emitted, to Elixir and a range of other targets.
  The rules are stated in Agda, with --safe proofs of checker soundness on a
  stated fragment, of the wall, and of consistency results for closed normal
  evidence.
crossrefs:
  - slug: vera
    name: Vera
    camp: verification
    relation: "Same diagnosis, different discharge. Vera attaches requires/ensures contracts to every function and sends them to Z3, falling back to runtime checks; Muro has no solver and no runtime fallback. The proof is a hand-written evidence term the checker accepts or rejects, then erases."
  - slug: aver
    name: Aver
    camp: verification
    relation: "Both keep the proof beside the program. Aver exports colocated verify blocks to Lean 4 and Dafny; Muro states the proof in its own dependent type theory, in the same file, and treats Agda as the specification of the language rather than as a target for user programs. Muro's own Lean 4 backend writes each closed evidence equation as a theorem that Lean's kernel rechecks with rfl."
history:
  - when: "Sep 2026"
    what: "First commit (18 September); 0.1.0 published on Hex on 22 September, with Elixir emission and the Agda model."
  - when: "Oct 2026"
    what: "C backend (1 October), then Rust and Cortex-M0 assembly; session types; a self-contained <code>muro</code> binary with <code>muro.toml</code> and <code>muro skills add</code> (0.19.6)."
  - when: "Nov 2026"
    what: "Zig and JavaScript backends; <code>leads_to</code> temporal formulas, choreographies, <code>may fail</code> crash-stop meetings and keyed families; pytest, Rust and C# test backends; Go backend."
  - when: "Dec 2026"
    what: "Lean 4, Haskell and V backends and WGSL compute kernels; Python, Bend and Rattle backends; F# xUnit tests; JSON checker output and a language server."
---

## The thesis.

Muro's author describes it as agent-centric. The agent absorbs the cognitive load of formal verification, and people get verified programs that run on an established runtime. The language is built to make that division of labour checkable. Nothing is inferred: there are no implicits, unification, metavariables or tactics, so every type, motive and proof step an agent produces is on the page. `muro check` (or `mix muro.check`) either accepts the file or names each definition that fails.

<p class="pullquote">A spec never becomes evidence. Evidence never becomes a run.</p>

Muro (Spanish for *wall*) is an explicit affine dependent type theory implemented in Elixir, with the rules of the calculus written in Agda under `agda/Muro/`. Every definition is tagged `spec`, `evidence` or `run`. `spec` definitions describe data and signatures and are never compiled. `evidence` definitions are theorems written as ordinary terms (`match`, `rewrite`, `refl`), checked to the same standard as programs and then erased. `run` definitions are programs: affine in their variables unless plain data is marked reusable, and structurally recursive on one argument. A `.muro` book can also declare protocols: a `session` is the message order two processes follow, a `choreography` is one global type for several roles, projected to the binary session of each pair, a keyed `family` runs a meeting once per key, and a `temporal` declaration states `always`, `eventually` or `leads_to` of a buffered meeting. From one source, run terms emit as Elixir `def`/`defp` for the BEAM by default, or with `--backend` as C, Rust, Rattle, Zig, Go, JavaScript, Python, Haskell, V, Bend, Lean 4, Cortex-M0 assembly or WGSL, among other outputs.

## What it looks like.

<div class="code-sample">
  <div class="code">
<pre><span class="kw">def</span> IsEven : <span class="ct">spec</span> Π (n : <span class="ty">Nat</span>) → <span class="ty">Type</span> := …
<span class="kw">def</span> half : <span class="ct">run</span> Π (n : <span class="ty">Nat</span>) → <span class="ty">Nat</span> := …
<span class="kw">def</span> half_ok : <span class="ct">evidence</span> Π (n : <span class="ty">Nat</span>) → Π (e : IsEven n) →
    {plus (half n) (half n) ≡ n : <span class="ty">Nat</span>} := …</pre>
  </div>
  <p class="caption">From <code>examples/half_ok.muro</code>, as shown on muro-lang.dev. Evenness is a type, <code>half</code> is a program, and the theorem about it is a third definition that is checked but not emitted.</p>
</div>

<div class="code-sample">
  <div class="code">
<pre><span class="kw">session</span> task-work := send <span class="ty">Report</span> end
<span class="kw">session</span> server-wait := recv <span class="ty">Report</span> end
<!-- -->
<span class="kw">conform</span> task : task-work := put ok done
<!-- -->
<span class="kw">conform</span> server : server-wait :=
  get (r : <span class="ty">Report</span>) done
  fail
    done
<!-- -->
<span class="kw">meet</span> free : server with task may fail buffer 1
<!-- -->
<span class="kw">temporal</span> freed : free := (server at first get) leads_to (server done)</pre>
  </div>
  <p class="caption">From <code>examples/may-fail-free.muro</code>, with its data declaration omitted. The task may stop before <code>end</code>; the server's <code>fail</code> arm and the <code>leads_to</code> formula state that the server still reaches <code>done</code>.</p>
</div>

## Distinctive moves.

- **The wall.** The manual's mode table: a `run` term may appear in run, evidence and spec; an `evidence` term in evidence and spec but never in run; a `spec` term only in spec. A proof may talk about a program; a program may not depend on a proof. Passing a value to a theorem does not spend it. `Muro.Wall` proves the separation in the judgment under `--safe --without-K`. Omitting spec and evidence from emitted output is by construction and emit tests, and the project lists it as trusted.
- **Nothing inferred.** No implicits, unification, metavariables or tactics. A `?` hole always fails and reports the expected type and context.
- **Protocols as declarations.** A meeting may name a buffer bound, so asynchronous interleavings are checked, or stay synchronous without one. A party marked `may fail` may stop before `end`, and every receive from it needs a failure arm. The checker decides temporal formulas on the reachable configurations of the meeting and reports how many states and transitions it explored.
- **Proofs in Agda, scoped by the project.** `manual/proofs.md` states what is proved and for which fragment. `Muro.Soundness.check-sound` says that when Agda Check accepts a fragment term over a `GoodSig`, the judgment derives it, in one direction only; the Elixir checker that users run is described as an unproved mirror of that procedure. `Muro.Consistency` proves that no closed normal evidence term has type `Empty`, and that closed evidence makes progress, for every signature. The full statement `Empty-evid` is not proved. Session derivatives, choreography projection and deadlock freedom of finite choreographies with no crashes also have Agda theorems on stated fragments. Structural descent is checked, not proved terminating, and no emit backend is proved correct.
- **Fuel is not a verdict.** Reduction is bounded by fuel; running out is reported as `out of fuel`, not as acceptance.

## Maturity.

First commit 18 September 2026; published on Hex by the murolang organisation, with a per-release changelog. Besides the Hex package and Mix archive, releases ship a self-contained `muro` binary for macOS and Linux (x86_64 and aarch64) that carries its own Erlang runtime. Backends include Elixir, an OTP GenServer per session, Elixir state machines, C, Rust, Rattle, Zig, Go, JavaScript (with TypeScript declarations), Python (with a `.pyi` stub), Haskell, V, Bend, Lean 4, Cortex-M0 assembly, WGSL compute kernels and `.mbi` images for the muro-beam virtual machine. Closed equations of a book become ExUnit, pytest, Rust, C# or F# xUnit tests, and pytest also emits order tests for sessions, choreographies and keyed families. The Lean 4 output writes each closed evidence equation as a theorem that Lean's kernel rechecks with `rfl`, which the manual distinguishes from a proof that emission is correct. The language has fixed-width `U8`, `U32`, `U64` and `I64` residues, `Bytes` and `Slice`, uninterpreted `F32` scalars and Nx-backed tensors, and a standard library of eleven `.muro` books imported as `std:`. Projects built with Muro include [muro-http](https://github.com/murolang/muro-http), an HTTP/1.1 and HTTP/2 core written in Muro and served from C, and [muro_plug](https://github.com/murolang/muro_plug), a Plug and Phoenix adapter whose checked step book decides HTTP/1.1 protocol facts. `muro_visor` is a read-only explorer for a checked book. The manual's Limits page lists what the checker refuses.

## Agent tooling.

The README states that Muro is designed for AI agents to write and for people to review. A root `AGENTS.md` condenses the manual's *For agents* page. It separates two jobs (writing a `.muro` program versus changing the kernel), lists allowed and forbidden edits and the exact commands (including `--fuel` and the emit backends), and instructs agents to "copy syntax from `examples/`, not from memory". It also records practical pitfalls: parenthesising a multi-line `match` used as an argument, an affine reuse being reported as non-descending recursion, branch order following constructor order, erased guards not ruling out `run` branches, and slow long chains of `suc`. The repository ships an `llms.txt` index of the manual, which muro-lang.dev also serves, and `manual/manifest.yml` is a machine-readable index of the same pages.

`muro skills add` writes an agent index into `AGENTS.md` (and into `CLAUDE.md` when that file exists) and installs six skills under `.agents/skills/`: `muro-book`, `muro-check`, `muro-emit`, `muro-gen`, `muro-synth` and `muro-contracts`. A manifest (`muro.exs`, a `:muro` key in `mix.exs`, `muro.toml`, or `[package.metadata.muro]` in `Cargo.toml`) names each book and its generated targets; `muro gen` writes them and `muro gen --check` fails when a committed file no longer matches its book, which `muro init --ci github` can wire into a workflow. `muro synth` searches a version space of predicate programs against a checked environment, `muro fill` writes a body for one `?` by search, with the checker deciding, and `muro mutate` reports which evidence fails when a `run` definition changes. Diagnostics are plain text with `line:col` positions, and holes print the expected type and context. `muro check --json` writes the same result as one JSON document (schema `muro.check/v1`), with a status and source range for each declaration, and `muro lsp` starts a Language Server Protocol server over stdio that publishes the checker's diagnostics and answers hover, document symbols and go to definition. There is no MCP server.
