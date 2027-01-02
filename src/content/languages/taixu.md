---
name: Taixu (太虚)
camp: verification
spans_camps: []
one_liner: "A statically typed, self-hosted native language with a shared compiler diagnostic interface for command-line tools, editors and coding agents."
url: https://taixu.dev
repo: yockii/taixu-lang
paper: null
author: Yockii Hsu
implementation_language: Taixu (self-hosted)
compilation_target: Native PE, ELF and Mach-O executables
license: Apache-2.0 OR MIT
maturity: working_compiler
date_appeared: "2026-10"
agent_tooling:
  - Agent Skill distributed with compiler releases
  - Structured diagnostics (diag/1 JSON schema)
  - "`taixu explain` for diagnostic explanations and repair guidance"
  - "`taixu capabilities` and `taixu changes` for toolchain discovery and compatibility changes"
  - "`taixu doc` for API reference in Markdown or JSON"
  - MCP server, language server and debug adapter
  - "`taixu test` with machine-readable results and reference-count leak checks"
key_idea: |
  Taixu treats compiler feedback as a shared interface for people and agents
  authoring code. An agent can inspect the installed toolchain, identify an
  error by its diagnostic code, retrieve local repair guidance and rerun tests
  after an edit. The compiler, editor integration and MCP service use the same
  diagnostic source rather than separate implementations of the language.
crossrefs:
  - slug: blood
    name: Blood
    camp: verification
    relation: "Both help an agent check successive edits. Blood concentrates on service and failure signatures, incremental checking and affected tests; Taixu concentrates on consistent, explainable compiler feedback across shell, editor and MCP, coupled with executable tests."
  - slug: rattle
    name: Rattle
    camp: verification
    relation: "Both treat machine-checkable feedback as essential for agent-authored code. Rattle generates formal proof obligations and uses a verified backend; Taixu uses static diagnostics and runnable acceptance tests, without claiming equivalent proof guarantees."
history:
  - when: "Oct 2026"
    what: "The first public beta release of the self-hosted toolchain appears."
  - when: "Dec 2026"
    what: "The fourth public beta improves generated-code performance and fixes two documented silent miscompilations."
---

## The thesis.

Taixu is a general-purpose, statically typed language whose design includes both people and agents as code authors. Its central bet is that an agent does not have to get the first draft right if it can establish what the installed compiler accepts, interpret a failure and check its next edit against the same toolchain.

The compiler, reference-counted runtime, assembler, linker and supporting tools are written in Taixu. The toolchain emits native executables without depending on an external C compiler, assembler or linker. See the [public compiler README](https://github.com/yockii/taixu-lang/blob/v0.3.0-beta.4/README.md).

## What it looks like.

The language uses familiar brace-delimited functions and explicit static types in `.tx` files. Optional values (`T?`) and fallible results (`T | Error`) have distinct propagation channels. A mismatched propagation channel produces a diagnostic the author can look up locally; the [AI workflow guide](https://github.com/yockii/taixu-lang/blob/v0.3.0-beta.4/docs/tutorial/11-ai-workflow.md) demonstrates this with diagnostic 3006.

## Distinctive moves.

**A shared diagnostic interface.** The command line, language server and MCP service use the compiler's diagnostic source. Structured output supplies error codes and source locations. `taixu explain` retrieves guidance keyed by a code, rather than leaving an agent to infer the language rules from a generic failure. API documentation and a compatibility-change catalogue are likewise available from the installed tooling.

**An executable feedback loop.** Test blocks run independently and can return structured results; a leak-check option reports objects still alive at exit, including reference-count cycles. Compared with Blood's emphasis on incremental checks and service substitution, Taixu foregrounds a consistent interface for finding and repairing errors. Like Rattle it gives machine feedback a central role, but passing Taixu's tests is not a formal proof.

## Maturity.

There are public compiler packages for Windows, Linux and macOS, a standard library, an optional GUI library and examples. The [December 2026 release notes](https://github.com/yockii/taixu-lang/releases/tag/v0.3.0-beta.4) report a nine-workload, single-machine Windows x86-64 timing comparison: the project's aggregate ratios are 1.48 times C, 0.95 times Go and 1.24 times Rust. These are project measurements on that workload set, not general speed guarantees.

A [published five-minute challenge](https://github.com/yockii/taixu-showcase/blob/main/01-jwhere/episodes/03/README.md) records an agent repairing two argument-prefix checks in a large-file JSON tool, after being given four remaining failure symptoms. Independent acceptance checks passed 1,332 out of 1,332; the public record includes source and test evidence. It was a continuation task, not a cold-start comparison with another language. The same release notes describe two previous silent miscompilations and an experimental package manager. Compiler upgrades therefore warrant rebuilding and rerunning acceptance checks.

## Agent tooling.

The release includes an offline Skill, language guidance and reference material; agents can discover capabilities, obtain API information, request diagnostic explanations and invoke compilation and tests locally. MCP exposes compilation and disassembly by default. Execution, testing and debugging require an explicit workspace trust decision; that setting is not a sandbox for untrusted code. The shared interface is available without tying the language to a particular model or agent application.
