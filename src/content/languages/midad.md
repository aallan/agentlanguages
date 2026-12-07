---
name: midad
camp: verification
spans_camps: [syntactic]
one_liner: "A Markdown file that runs: the frontmatter declares the files, hosts and processes the program may touch, and the checker refuses an undeclared one before anything executes."
url: https://midad.dev
repo: midadlang/midad
paper: null
author: Mohamed Elbayoumi
implementation_language: Rust
compilation_target: "Native, through a C backend or a built-in Cranelift backend; a tree-walking interpreter for the same source"
license: MIT
maturity: working_compiler
date_appeared: 2026-12
agent_tooling:
  - "midad check --json: diagnostics as structured JSON with stable codes, source spans and a fix field"
  - "midad spec --json: types, operators, project layout, every builtin with its types, and every diagnostic code, generated from the compiler"
  - "midad explain CODE --json: what a code means and how to fix it"
  - "docs/LLM-BRIEF.md: a single-file language brief written for models"
  - "https://midad.dev/llms.txt and llms-full.txt"
key_idea: |
  midad puts the capability grant inside the program's own file. The
  frontmatter names the paths it may read or write, the hosts it may reach,
  the environment variables it may read, the address it may listen on, and
  whether it may call into a shared library or use a model; the checker reads
  that block before anything runs. A
  program that reaches for something it did not declare is refused with the
  grant and the target named, so the author can repair it, and the runtime
  checks the same grants again at the call site because a path can be built
  from a request. The source is a Markdown document: prose is documentation,
  fenced blocks are the program, and there is no second file to keep in step.
crossrefs:
  - slug: astra
    name: Astra
    camp: verification
    relation: "Same diagnosis about undeclared effects, different scope of the declaration. Astra declares effects per function in an effects(...) clause and rejects undeclared ones; midad declares them once per program in the file's frontmatter, checks them before the program runs, and re-checks them at the call site during execution."
  - slug: mog
    name: Mog
    camp: syntactic
    relation: "Both make authority explicit and both keep the language small enough to read. Mog's capabilities are granted by the host and typed on the host side; midad's are written in the same file as the code, so the grant travels with the program instead of with the environment it lands in."
  - slug: tacit
    name: Tacit
    camp: syntactic
    relation: "Opposite bets on where the truth lives. Tacit makes the AST authoritative and treats surface text as a lossy view; midad keeps the document as the artifact and the prose as part of the program, on the bet that an agent reads and edits text, and that a human reviews it."
  - slug: codong
    name: Codong
    camp: syntactic
    relation: "Both return structured errors a model can act on. Codong removes choice by collapsing the standard library to one canonical form per task; midad keeps a familiar TypeScript-like syntax and spends its constraint budget on what the program is allowed to touch."
history:
  - when: "3 December 2026"
    what: "Repository and first public commit."
  - when: "4 December 2026"
    what: "v0.1.0 tagged and published to crates.io, with a Homebrew tap and prebuilt archives."
  - when: "6 December 2026"
    what: "Documentation site at midad.dev, with a reference generated from `midad spec --json` and every example executed by the build that publishes it."
  - when: "7 December 2026"
    what: "v0.5.1, the seventeenth release in five days; the changelog records each one with what changed and what to do about it."
---

## The thesis.

An agent's loop is generate, check, repair. midad asks which part of that loop most languages leave to discipline: knowing, before execution, what the program is allowed to touch. A container, a sandbox or a command-line flag can answer that from outside, but then the answer lives somewhere other than the code, and the person or model reading the code cannot see it.

midad moves the answer into the file. A program is a Markdown document whose frontmatter declares its module, its imports and its grants:

```yaml
permissions:
  fs_read: ["data.csv"]
  net: ["api.example.com"]
```

`midad check` reads that block first. A program that calls `read_file("x.txt")` without a matching `fs_read` grant is refused before anything runs:

```text
E0300: `read_file` on "x.txt" is not permitted: missing `fs_read` permission
  fix: add `fs_read: ["x.txt"]` under `permissions:` in the frontmatter
```

The refusal names the grant and the target, which is the difference between a wall and a repair. The interpreter enforces the same list again at each call site, because a path assembled from an HTTP request is not visible to the checker. A native build refuses a wildcard grant outright, since a compiled binary has no permission table to consult at runtime.

## One document, three execution paths.

The prose is the documentation and the fenced blocks are the program: `fn` for typed functions, `exec` for the statements that run, `route:GET /path` for HTTP routes, `command:name` for CLI subcommands, `state` for program state that can be persisted. Imported files contribute declarations only; their `permissions:` are ignored, so a library cannot widen what the program that imports it may do.

The same source runs under a tree-walking interpreter and compiles ahead of time through a C backend or a built-in Cranelift backend. A program the compiler cannot handle is refused with the call named rather than silently reinterpreted, and CI holds a parity gate: the programs that build on all three paths must print identical output.

## What it does not have.

It is pre-1.0, at v0.5.1. There is no package manager: libraries are vendored into a project with `midad vendor`, and an app carries its own copy of the framework it uses. The interpreter is one to three orders of magnitude slower than the compiled path, so the two are different products and the published numbers separate them. There is no model provider in the build: an `ai:intent` block must declare a fallback that runs when no provider is present. And the project is new, with no users outside its author yet.

## Where to look.

- Language reference, generated from the compiler: https://midad.dev/docs/reference/
- Limits, stated as limits: https://github.com/midadlang/midad/blob/main/docs/LIMITS.md
- Readiness: https://github.com/midadlang/midad/blob/main/docs/READINESS.md
- Benchmarks, including what they do not prove: https://github.com/midadlang/midad/blob/main/BENCHMARKS.md
- Language brief for models: https://github.com/midadlang/midad/blob/main/docs/LLM-BRIEF.md
