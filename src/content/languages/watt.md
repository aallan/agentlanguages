---
name: WATT
camp: verification
spans_camps: [syntactic]
one_liner: "A typed extension of WebAssembly Text for agent-authored code, with independently runnable tests, checked contracts and structured source editing."
url: https://wattlang.site
repo: sendanor/watt
paper: null
author: Jaakko Heusala / Sendanor
implementation_language: Rust and WATT (self-hosted compiler)
compilation_target: WebAssembly
license: "MIT (language and toolchain); FSL-1.1-MIT (WATT Studio)"
maturity: working_compiler
date_appeared: 2026-12
agent_tooling:
  - AGENTS.md
  - Read-only public MCP language guide
  - Private workspace MCP server with separate write and execution grants
  - CLI source queries, structured diagnostics and checked patch previews
  - WATTLE virtual shell and browser-based WATT Studio
  - Optional generate and optimize commands with replayable scripted drafts
key_idea: |
  WATT keeps the WebAssembly instruction set visible and adds information a
  compiler can check: distinct scalar types, function contracts, optional
  effect bounds, and test cases. The tests can become independent WebAssembly
  modules, so an unchanged suite can exercise a replacement with matching
  exports and signatures. The toolchain itself can run as WebAssembly inside an
  agent's workspace.
crossrefs:
  - slug: nanolang
    name: NanoLang
    camp: verification
    relation: "Both put tests beside the implementation. NanoLang requires a shadow-test block for each function and proves properties of its language core; WATT permits separately compiled test modules and its native proof checker covers only a restricted class of Wasm programs."
  - slug: blood
    name: Blood
    camp: verification
    relation: "Both combine a compiled language for agent authors with tests and contracts. Blood uses a higher-level language with service and failure declarations; WATT retains the WebAssembly text instructions and emphasises replay of a separate Wasm test binary against interchangeable targets."
  - slug: edict
    name: Edict
    camp: syntactic
    relation: "Both target WebAssembly and offer machine-readable editing tools. Edict makes JSON ASTs the source language; WATT retains parenthesised text and lets an agent query and patch identified source fields."
history:
  - when: "December 2026"
    what: "The project publishes its compiler bootstrap and cross-generation test experiment on 20 December."
---

## The thesis.

WebAssembly Typed Text (WATT) extends WebAssembly Text, the readable form of WebAssembly instructions, with information about what a program should do. The project [assumes that agents write most or all of the code](https://wattlang.site/docs/language-concept) and that people describe requirements, choose examples, and review the result. Distinct types let the compiler reject a price passed as a product ID even though both are `i32` at runtime. Tests, contracts, and documentation sit beside the instructions.

## What it looks like.

<div class="code-sample">
  <div class="code">
<pre>(<span class="kw">module</span>
  (<span class="kw">func</span> $double (<span class="kw">export</span> <span class="str">"double"</span>) (<span class="kw">param</span> $x <span class="ty">i32</span>) (<span class="kw">result</span> <span class="ty">i32</span>)
    (<span class="ct">test</span> (<span class="kw">args</span> <span class="num">7</span>) (<span class="kw">expect</span> <span class="num">14</span>))
    local.get $x local.get $x i32.add))</pre>
  </div>
  <p class="caption">An inline test of a simple function. The test can become an independent Wasm module that imports the function under test. See the project's <a href="https://github.com/sendanor/watt/blob/develop/examples/square/square.watt">square fixture</a> for a runnable example.</p>
</div>

## Distinctive moves.

- **Tests as separate modules.** WATT can compile a test suite into its own WebAssembly module. A reviewer can save that module and run it unchanged against any implementation with the same exported interface. If an agent rewrites the code and its tests together, the saved suite still checks the original behaviour. In its [December compiler experiment](https://wattlang.site/blog/testing-a-webassembly-compiler) the project ran suites and targets built by successive generations of its own compiler against each other.
- **Contracts on functions.** `requires` checks a function's inputs and `ensures` checks its result. The compiler rejects direct calls whose literal arguments break a precondition. Guards check the remaining calls at run time and trap on failure.
- **Optional effect bounds.** An `(effects)` annotation limits what a function may do, including reading or writing memory, globals, and tables, and calling host imports. The checker follows calls through linked modules. A function without the annotation is unchecked.
- **Certificates for the emitted Wasm.** The native CLI has a [proof checker](https://wattlang.site/docs/verification) for a limited class of stateless integer functions. A verified build requires evidence about the final WebAssembly. When the proof rules cannot establish a claim, the result is unknown.

## Maturity.

WATT has a seed compiler written in Rust and a self-hosted compiler written in WATT, with a browser playground and a virtual shell that can compile and test code. The project describes it as experimental. Contracts and generated tests need the native CLI, and the self-hosted compiler supports a smaller profile. The [architecture guide](https://wattlang.site/docs/architecture) separates the instructions that WATT can compile from those each host will run. Programs are written at the level of WebAssembly instructions, so authors manage memory layout themselves. Loops, memory, imports, and floating point can leave claims unknown in the current proof profile.

## Agent tooling.

WATTLE provides virtual workspaces, and WATT Studio provides a browser editor and terminal. The [authoring guide](https://wattlang.site/docs/agentic-compiler) documents a local CLI and a private MCP server whose owner grants write and execution access separately. Agents can query a source file by field and preview a patch before applying it. The optional `generate` and `optimize` commands ask a model for a draft, and can replay a scripted response in place of a live model.
