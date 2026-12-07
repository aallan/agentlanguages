---
name: Tersalang
camp: verification
spans_camps: [syntactic]
one_liner: "Small, strict, word-based language for models to write and reinforcement-learning harnesses to score. Run-time contracts, inline tests, host-granted effects, stable JSON diagnostics, a GBNF grammar export, and a built-in reward harness."
url: https://github.com/kevindm-design/tersalang
repo: kevindm-design/tersalang
paper: null
author: Kevin Mitchell (kevindm-design)
implementation_language: Python
compilation_target: Tree-walking interpreter (CPython 3.12+); bytecode VM and WebAssembly backends listed as later targets
license: Apache-2.0 (code); CC BY 4.0 (specification and docs)
maturity: early_implementation
date_appeared: 2026-10
agent_tooling:
  - "Structured JSON diagnostics (tersa.diagnostic/0.1) with stable codes and fix hints; --json on check, run, test, and sandbox"
  - "tersa harness: scores an attempt against hidden tests and emits one JSON episode (tersa.result/0.9), with an agent view that withholds hidden-test detail"
  - "tersa grammar --format gbnf: GBNF export with full and decoding profiles, checked against llama.cpp"
  - "tersa fmt: one canonical layout, no configuration"
key_idea: |
  Tersalang is designed around the reinforcement-learning loop rather than
  the chat loop. Contracts (requires, ensures, invariant), inline test
  blocks and declared effects make every program checkable; a deterministic
  interpreter with fuel and memory limits makes the check reproducible; and
  `tersa harness` turns the result into a JSON reward, with a catalogue of
  reward-hacking defences that each carry a test. The design doc states that
  "checked" means checked at run time, not proven.
crossrefs:
  - slug: vera
    name: Vera
    camp: verification
    relation: "Both put requires/ensures on functions and treat effects as declared. Vera discharges contracts statically with Z3 and falls back to run-time checks; Tersalang checks every contract at run time in every mode and defers SMT proof to a later level."
  - slug: lom
    name: Lom
    camp: verification
    relation: "Same bet on stable diagnostic codes with a JSON form, aimed at different loops. Lom builds its tooling around an agent repairing code; Tersalang builds it around a trainer scoring code, with hidden tests, a reward formula and reward-hacking defences."
  - slug: axis
    name: Axis
    camp: syntactic
    relation: "Both ship grammar artefacts for constrained decoding. Axis emits per-state logit masks from an LL(1) grammar for small models; Tersalang exports GBNF for stock llama.cpp, with a decoding profile that fixes the formatter's whitespace."
  - slug: nerd
    name: NERD
    camp: syntactic
    relation: "Both favour English keywords on the theory that tokenisers handle words better than symbol runs. NERD replaces operators wholesale; Tersalang keeps arithmetic and comparison symbols, uses words for blocks, boolean logic and mutation, and labels the tokenisation claim a hypothesis still to be measured."
history:
  - when: "Oct 2026"
    what: "Design doc records work starting on 17 October; the first commit lands on GitHub on 20 October, and the 0.1.0 release follows on GitHub and PyPI on 24 October."
  - when: "Oct 2026"
    what: "Author announces Tersalang 0.1.0 on DEV Community; the README notes the language was first called AIOWL."
---

## The thesis.

Tersalang's design doc names two audiences, in priority order: reinforcement-learning environments first, general LLM code generation second. The argument runs that today's languages give a model ambiguity, several ways to do one thing, and failures that surface only at run time, and that a trainer grading the model's output inherits the same noise. Tersalang's answer is a small, strict language in which every program passes through the same gates — parse, type and effect check, contracts, tests — and every gate reports through a stable code. The harness that turns those gates into a reward ships in the same package as the interpreter.

<p class="pullquote">"Checked" means checked, not proven.</p>

That line from the design doc places the project inside the verification camp but at its run-time end. `requires`, `ensures` and record `invariant` clauses are checked in every execution mode and cannot be switched off; static proof with an SMT solver appears in the plan as a later "L3 Verified" level, deferred until the core checker settles.

## What it looks like.

<div class="code-sample">
  <div class="code">
<pre><span class="kw">module</span> area
<!-- -->
<span class="kw">import</span> std.console <span class="kw">exposing</span> print
<!-- -->
<span class="kw">public record</span> <span class="ty">Rect</span>
  width: <span class="ty">Int</span>
  height: <span class="ty">Int</span>
  <span class="ct">invariant</span> width <span class="op">&gt;=</span> <span class="num">0</span> <span class="kw">and</span> height <span class="op">&gt;=</span> <span class="num">0</span>
<span class="kw">end</span>
<!-- -->
<span class="kw">public function</span> area(r: <span class="ty">Rect</span>) <span class="kw">returns</span> <span class="ty">Int</span>
  <span class="ct">ensures</span> result <span class="op">&gt;=</span> <span class="num">0</span>
<span class="kw">do</span>
  <span class="kw">return</span> r.width <span class="op">*</span> r.height
<span class="kw">end</span>
<!-- -->
<span class="kw">test</span> <span class="str">"a 3 by 4 rectangle has area 12"</span>
<span class="kw">do</span>
  <span class="kw">expect</span> area(<span class="ty">Rect</span>(width = <span class="num">3</span>, height = <span class="num">4</span>)) <span class="op">==</span> <span class="num">12</span>
<span class="kw">end</span>
<!-- -->
<span class="kw">public function</span> main() <span class="kw">returns</span> <span class="ty">Unit</span>
  <span class="ct">uses</span> <span class="ty">Console</span>
<span class="kw">do</span>
  print(show(area(<span class="ty">Rect</span>(width = <span class="num">3</span>, height = <span class="num">4</span>))))
<span class="kw">end</span></pre>
  </div>
  <p class="caption">The README's quickstart, <code>examples/area.tersa</code>. A record invariant, a postcondition, an inline test, and a <code>main</code> that declares the <code>Console</code> effect. Running it without <code>--allow Console</code> stops before <code>main</code> with <code>E4010</code> and a fix hint.</p>
</div>

## Distinctive moves.

- **The reward harness ships with the language.** `tersa harness run TASK --attempt FILE` checks that the attempt matches the task's `interface.tersa`, merges it with hidden tests in a private namespace, runs each test in a fresh interpreter under fuel and memory limits, and prints one JSON episode. The README gives the reward as `(1 - w) * C + w * C * E`, where `C` is the fraction of hidden tests passed and `E` compares fuel use with the reference solution.
- **Reward hacking treated as a specification concern.** The design doc catalogues 21 numbered defences (RH-01 to RH-21) and the changelog reports that all 21 have tests. Examples: a crashing child process scores zero rather than being discarded, so an agent cannot farm nulls; the agent's view rounds fuel and memory counts down to a power of two so that resource use cannot leak a hidden input; the task's interface contracts replace the attempt's own, so a candidate cannot weaken them.
- **Words for structure, symbols where they are universal.** Blocks open with `do` and close with `end`; boolean logic is `and`/`or`/`not`; mutation is `var` and `set`; propagation is `try`. Arithmetic and comparison keep their usual symbols. The design doc describes the tokenisation benefit as a hypothesis, with a study planned and a rule that keyword changes need to show an accuracy or token-cost win.
- **Determinism as a contract.** Randomness, time and I/O are declared effects granted by the host; there are no exceptions; integers are exact with a size cap. The stated aim is zero reward variance across reruns of the same attempt.
- **Grammar first.** The grammar ships as EBNF, Lark and GBNF, and the design doc states it is context-free and not sensitive to indentation, so a constrained decoder can restrict a model to programs that parse.

## Maturity.

The project describes itself as an early draft. The language version is 0.1-draft and the tool version 0.1.0, and the README warns that both can still change incompatibly. The interpreter lexes, parses, type-checks and evaluates a single file plus a built-in standard library (collections, text, bytes, JSON, files, clock, random); CI runs on Linux, macOS and Windows. Multi-file packages, a language server, networking and container isolation beyond bubblewrap are listed as not yet done. The benchmark suite and tokeniser study the design doc describes have not yet published results. Public history begins in late October 2026, with a single author.

## Agent tooling.

The agent-facing surface consists of the toolchain's machine outputs rather than instruction files: there is no AGENTS.md, CLAUDE.md, skill file or MCP server in the repository. Every diagnostic carries a stable code and a `tersa.diagnostic/0.1` JSON form with span, blame and an optional fix, and `docs/diagnostics.md` covers the 128 codes the changelog lists, with a wrong example for 106 of them and a fixed example for 94. `tersa harness` emits `tersa.result/0.9` episodes and an `--agent-view` copy that hides hidden-test detail. `tersa grammar --format gbnf --profile decoding` emits a grammar matched to the formatter's whitespace for generation, and `tersa fmt` enforces a single layout with no configuration. The design doc plans a compact LLM-facing reference and an `llms.txt`; neither appears in the repository yet.
