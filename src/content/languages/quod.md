---
name: Quodlang
camp: verification
spans_camps: []
one_liner: "A language for agents to write in which Z3 proves every contract, and a contract that admits two different results for the same input does not compile."
url: https://quod-lang.github.io/quodlang/
repo: quod-lang/quodlang
paper: null
author: Malek Aït Ouaret
implementation_language: Quod (self-hosted); the first compiler is in F#
compilation_target: Python, C#, Rust
license: Apache-2.0
maturity: working_compiler
date_appeared: 2026-10
agent_tooling:
  - MCP server (quod mcp)
  - llms.txt
  - Claude Code plugin
  - AGENTS.md section to copy
  - JSON diagnostics with counterexamples
key_idea: |
  A proof is only as good as its contract, and an agent that writes both can satisfy a weak one.
  Quod checks that each contract determines its function's result. If two different results satisfy
  it for the same input, the compiler rejects it and shows both, unless the freedom is declared
  with `loose`. Every contract is proved by Z3, and a failed proof comes with a counterexample.
benchmark:
  label: "VerifBench (the project's own: agents writing Python, Dafny and Quod)"
  url: https://github.com/quod-lang/quodlang/tree/main/bench
crossrefs:
  - slug: vera
    name: Vera
    camp: verification
    relation: "Both require contracts and discharge them with Z3. Vera turns an obligation Z3 cannot decide into a runtime check; Quod rejects the program until the proof goes through, and also rejects a contract that leaves the result open."
  - slug: aver
    name: Aver
    camp: verification
    relation: "Both keep the proof beside the code an agent writes. Aver exports its verify blocks to Lean 4 and Dafny; Quod proves contracts inside its own compiler with Z3 and checks that each one determines its result."
  - slug: muro
    name: Muro
    camp: verification
    relation: "Opposite ends of the same camp. Muro has no solver, and the agent writes every proof term by hand. Quod leaves the proof to Z3 and asks the agent for contracts complete enough to pin down the result."
history:
  - when: "Nov 2026"
    what: "Quod 0.1 (3 November) with Z3-proved contracts, the completeness check and a Python backend, and an MCP server from 0.1.1. A C# backend followed in 0.2, and capabilities from 0.6."
  - when: "Dec 2026"
    what: "Network capability (0.10), sealed contracts (0.12) and contract proposals (0.13). Quod 1.0 (6 December) has a compiler written in Quod and verified. 1.1 added a Rust backend, and 1.2 ships the self-hosted compiler as a native binary and runs it in a browser playground. Since 1.3 the whole command-line tool is written in Quod and builds itself. 1.4 (17 December) adds interfaces that carry contracts, and 1.5 (18 December) adds laws that link several calls. 1.7 seals the answers that a person expects together with the contracts, and 1.11 (27 December) adds `quod diff`, which says what a change to a contract does to the results."
---

## The thesis.

Quodlang, Quod for short, starts from what an agent finds cheap. Exhaustive contracts, loop invariants and declared effects cost a person time and cost an agent very little, so Quod requires them. Z3 proves every `requires` and `ensures` clause, loop invariant and termination measure at compile time. The compiler never calls a model.

The completeness check comes from the project's own benchmark. Asked to write verified Dafny, a smaller model wrote contracts that verified but said little. The README reports that five of eight constrained only a length, a format or a shape. One of those methods was wrong without the proof noticing. Quod refuses a contract that admits two different results for the same input.

<p class="pullquote">A contract that says too little does not compile.</p>

## What it looks like.

<div class="code-sample">
  <div class="code">
<pre><span class="kw">fn</span> clamp(x: <span class="ty">int</span>, lo: <span class="ty">int</span>, hi: <span class="ty">int</span>) <span class="op">-&gt;</span> <span class="ty">int</span>
  <span class="ct">requires</span> lo <span class="op">&lt;=</span> hi
  <span class="ct">ensures</span> lo <span class="op">&lt;=</span> result <span class="op">&lt;=</span> hi
{
  <span class="kw">if</span> x <span class="op">&lt;</span> lo { lo } <span class="kw">else if</span> x <span class="op">&gt;</span> hi { hi } <span class="kw">else</span> { x }
}
<!-- -->
<span class="cm">$ quod check clamp_weak.quod</span>
<span class="cm">clamp_weak.quod(4,1): error: in clamp: the contract accepts two different results for the same input</span>
<span class="cm">    witness: x = 0, lo = -1, hi = 0, result_a = 0, result_b = -1</span></pre>
  </div>
  <p class="caption">From the README. The body keeps its contract, but the contract allows two answers when <code>x</code> is already in range. The compiler rejects it and shows both. Adding <code>result == x</code> for that case fixes it.</p>
</div>

## Distinctive moves.

- **A contract must determine its result.** If two different results satisfy a contract for the same input, the compiler rejects it and prints the witness. Real freedom, such as which index of a duplicate a search returns, is declared with `loose` and reported. `quod check` also reports the style of each contract and warns when one only restates the body.
- **A person seals the contracts.** `quod seal` writes `contracts.lock` beside the program. From then on `check`, `build`, `run` and the MCP server refuse a program that breaks a seal. An agent can rewrite function bodies freely. A changed contract is a proposal that `quod check` proves refines the sealed one. A person accepts it with `quod seal --accept`.
- **A change to a rule is compared by its results.** `quod diff` takes two versions of a program, or the program and its sealed contracts, or what a Git branch changed. For each function it says whether the result changes, for which inputs, and shows some with both results. When Z3 proves that nothing changes, or that the result changes only under a condition, it says "proved"; when it cannot, the answer gives examples and says so. `quod seal` shows the same answer before it replaces a sealed rule.
- **Interfaces carry contracts.** Each implementation is proved to keep what the interface promises. A caller is proved once for every implementation, including ones written later. An interface function's contract must determine its result too, unless the function is declared `open`. Since 1.5 an interface can also state laws, promises that link several calls, such as a discount that keeps the order of prices. Interfaces compile to C# interfaces, Python classes and Rust enums with methods.
- **Effects are capabilities.** A function is pure unless it receives one: the console, files, the clock, random numbers, the network or other programs. Whoever runs the program chooses which hosts it may contact and which programs it may run.
- **The compiler is written in Quod.** The README puts it at about 45,000 lines in 46 modules, from the command line to the verifier and the three code generators. In 1.11 all 4,414 of its functions are proved free of out-of-bounds indices, division by zero and broken preconditions, and proved to terminate. About 290 of them, most in the lexer and the parser, also state a proved fact about their result (99 an `ensures`, 188 a `property`). The `quod` in each release is that compiler, built to native code through its own Rust generator. The project checks by tests, not proof, that compilation preserves a program's meaning.

## Maturity.

Releases since 3 November 2026 for Windows x64, Linux x64 and macOS on Apple silicon, with Z3 bundled. The same proved functions compile to Python, C# (with an MSBuild package for .NET projects) and Rust. The [playground](https://quod-lang.github.io/quodlang/playground/) runs the compiler and Z3 in a browser as WebAssembly.

The project's VerifBench runs are its own. In 72 held-out runs every prompt, in Quod and in Dafny, asked for contracts that fully capture the result. The README reports that no accepted contract was unsound in either language, and that the two differed in what could be checked. All 33 accepted Quod contracts could be tested against wrong results, against 25 of 36 in Dafny. Quod itself established that 26 of its 33 contracts determine their result or declare their freedom. A port of Quod's completeness check to Dafny established the same for 12 of 36.

Where it strains: Z3 can refuse a correct program that uses nonlinear arithmetic or deep quantifiers. The agent then has to restate the property or add an intermediate assertion. Checking takes from seconds to a minute on a few hundred lines. Quod has no class inheritance. Programs are built from functions, structs, enums, generics and interfaces.

## Agent tooling.

`quod mcp` serves the compiler to agents through six tools: `quod_check`, `quod_examples`, `quod_diff`, `quod_build`, `quod_run` and `quod_reference`. Each returns text for the agent and the same facts as JSON. The MCP documentation includes a section to copy into `AGENTS.md` or `CLAUDE.md`. A plugin for Claude Code connects the MCP server and adds a `/quod:prove` command. The site publishes an `llms.txt`. Diagnostics carry the counterexample, or the two results a weak contract allows. The README reports that agents that had never seen Quod wrote verified programs of up to 300 lines from the language reference alone.
