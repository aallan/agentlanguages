---
name: WATT
camp: verification
spans_camps: [syntactic, orchestration]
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
  WATT keeps the WebAssembly instruction set visible and adds information a compiler can check: domains for scalar types, function contracts and test cases. The tests can become independent WebAssembly modules, so an unchanged suite can exercise a replacement with matching exports and signatures. The toolchain itself can run as WebAssembly inside an agent's workspace.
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

WebAssembly Typed Text (WATT) starts from WebAssembly Text rather than a new high-level expression language. It is intended for projects where coding agents write much of the implementation while people set requirements and review results. Distinct types, documentation, tests and contracts let an author give the compiler more information without changing the underlying scalar representation at runtime. See the [language introduction](https://wattlang.site/docs/language-concept).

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

Rather than requiring every implementation to own its tests, WATT separates the runnable suite from the target binary. A reviewer can save a suite and run it unchanged against another implementation with the same exported interface. The [December compiler experiment](https://wattlang.site/blog/testing-a-webassembly-compiler) goes further, crossing suites and targets compiled by successive compiler generations. This is useful against a rewrite that changes its own tests as well as its behaviour, although the suite must be retained separately and its inputs still need to distinguish correct from incorrect implementations.

The native CLI also has a [certificate-based verifier](https://wattlang.site/docs/verification) for a limited class of stateless integer functions; verified builds require evidence for the final emitted Wasm. That is a narrower guarantee than proving a compiler correct. Where the supported proof rules cannot establish a claim, the result can be unknown. Normal tests cover their inputs, not every possible behaviour.

## Maturity.

A Rust seed compiler and self-hosted compiler are documented, with a browser playground and a virtual shell that can compile and test code. This is a working experimental implementation, not a production-ready language. Its low-level source leaves memory layouts and much of the implementation explicit. The [architecture guide](https://wattlang.site/docs/architecture) distinguishes instructions that can be compiled from those permitted by each execution host. Loops, memory, imports and floating point can leave claims unknown in the current formal proof profile.

## Agent tooling.

WATTLE provides virtual workspaces; WATT Studio provides a browser editor and terminal. The [authoring guide](https://wattlang.site/docs/agentic-compiler) documents a local CLI, private workspace MCP access with separate capabilities, and an optional draft adapter. Structured queries and reviewed patches allow an agent to inspect or edit particular source fields. Drafts can be tested locally using a scripted response instead of a live model. The project still relies on reviewers to choose useful tests and preserve their independently authored expectations.
