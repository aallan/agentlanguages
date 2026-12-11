---
name: Quod
camp: verification
spans_camps: []
one_liner: "A language for agents to write in which Z3 proves every contract, and a contract that admits two different results for the same input does not compile."
url: https://quod-lang.github.io/quodlang/
repo: quod-lang/quodlang
paper: null
author: Malek Aït Ouaret
implementation_language: F# (and Quod, for its self-hosted compiler)
compilation_target: Python, C#, Rust
license: Apache-2.0
maturity: working_compiler
date_appeared: 2026-10
agent_tooling: [MCP server, llms.txt, an AGENTS.md section to copy, counterexamples as diagnostics]
key_idea: |
  A proof is only as good as its contract, and an agent that writes both can satisfy a weak one.
  Quod checks that each contract determines its function's result: if two different results satisfy
  it for the same input, the compiler rejects it and shows both, unless the freedom is declared
  with `loose`. Every contract is proved by Z3; a failed proof comes with a counterexample, found
  by the solver or by running the function on small inputs.
benchmark:
  label: "VerifBench (Quod against Dafny, agent-written tasks)"
  url: https://github.com/quod-lang/quodlang/tree/main/bench
history:
  - when: "October 2026"
    what: "First release: contracts proved by Z3, and the check that a contract determines its result."
  - when: "December 2026"
    what: "The compiler, rewritten in Quod, builds to Rust and runs in a browser playground with z3.wasm."
---

Quod is a small imperative language with `requires` / `ensures` contracts, loop invariants and
termination measures, all proved by Z3 at compile time. Its distinctive check is completeness: a
contract must pin down the result. `ensures lo <= result <= hi` on a clamp is refused, with a
witness (`x = 0, lo = 0, hi = 1, result_a = 1, result_b = 0`), until the contract says which result
is meant.

What the compiler gives an agent:

- an MCP server (`quod mcp`): check, build, run, and the language reference;
- diagnostics that carry a concrete counterexample, or the two results a weak contract allows;
- output to Python, C# and Rust; effects (console, files, network, clock, randomness) are
  capabilities passed as values.

The compiler is also written in Quod: its 16 modules are proved and built to Python and Rust, and
the Rust build runs in a browser together with z3.wasm, in the
[playground](https://quod-lang.github.io/quodlang/playground/).

Where it strains: the solver can refuse a correct program (nonlinear arithmetic, deep
quantifiers), and then the agent has to restate the property or add an intermediate assertion;
checking takes from seconds to a minute on a few hundred lines; the completeness check asks for
contracts that say exactly what is computed, which is more work for functions whose freedom is
real (they declare it with `loose`). The network capability is HTTP and text only.
