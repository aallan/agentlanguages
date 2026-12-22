---
name: Almide
camp: verification
spans_camps: [syntactic]
one_liner: "Statically typed general-purpose language used for a container engine and a cross-platform GUI. Diagnostics carry replacement code; WebAssembly is emitted directly with a certificate checked by a separate program."
url: https://almide.github.io
repo: almide/almide
paper: null
author: O6lvl4
implementation_language: Rust
compilation_target: WebAssembly (direct emit, WASI), native binaries (via Rust)
license: MIT OR Apache-2.0
maturity: working_compiler
date_appeared: 2026-03
agent_tooling:
  - llms.txt
  - MCP server
  - Claude Code plugin
  - JSON diagnostics with structured repairs
  - stable error codes
  - almide fix
  - almide apply --dry-run
key_idea: |
  Almide assumes the model will be wrong and puts its effort into the next
  turn. A diagnostic names the mistake and, where a repair is known, prints
  code that can be copied. The compiler also records what it did with
  ownership, bounds, names and capabilities while emitting WebAssembly, and a
  separate program checks that record against the finished file. Neither step
  claims that the program computes what its author meant.
benchmark:
  label: almide-dojo
  url: https://github.com/almide/almide-dojo
crossrefs:
  - slug: zero
    name: Zero
    camp: verification
    relation: "Closest on the repair loop: both give diagnostics stable codes and structured repairs. Zero makes capabilities objects passed to main; Almide marks effects on the function and limits them in the project manifest."
  - slug: vera
    name: Vera
    camp: verification
    relation: "Same premise, different object under check. Vera requires contracts and proves properties of the source with Z3. Almide's certificates describe the emitted WebAssembly file, so a wrong algorithm can still be certified."
  - slug: moonbit
    name: MoonBit
    camp: verification
    relation: "Both are general-purpose languages with native and WebAssembly output. MoonBit constrains the model while it samples tokens; Almide lets the model write and answers with a repair."
---

## The thesis.

Almide starts from the turn after the mistake. A model has seen almost none of a new language, so it borrows names and habits from the ones it knows. The compiler recognises many of these and answers with the local spelling.

<p class="pullquote">When the model is wrong, the compiler names the fix.</p>

Agents also write most of the compiler, so the project does not ask for it to be trusted. It records evidence while emitting WebAssembly, and a separate program judges that evidence.

## What it looks like.

In one almide-dojo run, Llama 3.3 70B called `int.sqrt`, which does not exist. The compiler answered `Did you mean math.sqrt(float.from(n))?` and printed an expression to use. The model's next answer copied it and passed the tests.

## Distinctive moves.

- **Diagnostics carry code.** Where a repair is known, the JSON form gives its position and says whether it is safe to apply mechanically.
- **Edits are judged before they are written.** `almide apply --dry-run` runs checks and tests on both versions. Removing a test counts against the edit.
- **Effects in the signature.** Only an `effect fn` may touch files or the network. A `[permissions]` table limits what the program can reach, and a violation is a compile error that prints the call path.
- **Certificates about the file.** `almide verify` checks witnesses bound to the WebAssembly file by SHA-256.
- **No collector and no annotations.** The compiler places the memory releases. The source has no lifetimes and no `free`.

## What is written in it.

The largest programs are practical ones. [Nautra](https://github.com/nautrahq/nautra) (pre-release) is a container engine for WebAssembly, written in Almide on top of wasmtime: it builds images, exchanges them with OCI registries and runs them with only the grants it is given. [Almide UI](https://github.com/almide/almide-ui) runs one program on the web and five operating systems; layout, text and drawing are Almide, and the layer that meets each OS and GPU is Rust, JavaScript, Swift or Java. [bonsai-almide](https://github.com/almide/bonsai-almide) runs a 1-bit LLM in the browser.

## Maturity.

A working compiler with two targets, a standard library, a formatter, a test runner and a browser playground. It is pre-1.0, has known bugs and few third-party packages.

The project measures itself with almide-dojo. For 21 December 2026 it reports Llama 3.3 70B solving 16 of 38 small tasks on the first attempt and 32 within three retries, with a cheatsheet of about 12 KB in the prompt.

Repairs work when the fix is a substitution, and much less well when an expression has to be rebuilt. Over 20 daily runs in November, a rewrite passed after 87 of 103 calls to a missing function, but after none of 87 uses of `let … in`. The certificates cover the properties their witnesses model, not the program's logic; the project keeps a [map of what is proven and what is trusted](https://github.com/almide/almide/blob/develop/docs/contracts/proven-vs-trusted.md).

## Agent tooling.

`llms.txt` is the reference a model loads first. `almide mcp` exposes checking, tests, API lookup, error explanations and edit judgement as tools with JSON results. A Claude Code plugin bundles it with the language server.
