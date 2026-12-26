---
name: Calor
camp: verification
spans_camps: []
one_liner: "Coding Agent Language for Optimized Reasoning. Parameter refinements, postconditions and effect rows sit in every signature, Z3 checks the contracts, and the compiler emits C# for .NET. Ships an MCP server and per-agent setup for Claude Code, Codex, Gemini CLI and Copilot."
url: https://calor.dev
repo: juanmicrosoft/calor
paper: null
author: Juan C Rivera
implementation_language: C#
compilation_target: C# source (then .NET via the standard C# compiler)
license: Apache-2.0
maturity: working_compiler
date_appeared: 2026-01
agent_tooling:
  - MCP server (calor mcp; 19 tools for compile, verify, navigation, migration, lint and syntax help)
  - "calor init --ai claude|codex|gemini|github: writes CLAUDE.md / AGENTS.md / GEMINI.md / copilot-instructions.md, SKILL.md files and MCP config"
  - PreToolUse hooks (Claude Code, Gemini CLI) that block writing .cs files in favour of .calr
  - JSON and SARIF diagnostic output
  - language server (calor lsp)
  - tooling-owned symbol IDs (.calor/ids.json)
key_idea: |
  Make the facts an agent would otherwise have to infer explicit in the
  signature: a precondition is a refinement on the parameter it constrains
  (`int:b | (# != 0)`), postconditions are `=>` lines, and an effect row
  (`! cw, fs:r`, or a bare `!` for pure) is required at public boundaries.
  Contracts go to Z3 where they fall inside a documented modelled subset and
  stay as runtime guards where they do not. Everything else is ordinary C#
  expression syntax, and the output is C# that joins an existing .NET project.
crossrefs:
  - slug: vera
    name: Vera
    camp: verification
    relation: "Same diagnosis, different host. Both put contracts and an effect row on functions and send obligations to Z3 with a runtime-check fallback. Vera drops parameter names and targets WebAssembly from a new language; Calor keeps names, borrows C#'s expression syntax wholesale and emits C# meant to sit beside existing code, with C#-to-Calor conversion as a first-class command."
  - slug: cohesive
    name: Cohesive
    camp: verification
    relation: "Both live in the .NET ecosystem and run in opposite directions. Cohesive keeps the author in C# and lowers typed C# declarations into a semantic IR; Calor gives the agent a separate surface language and lowers it back into C#."
  - slug: nerd
    name: NERD
    camp: syntactic
    relation: "Cross-camp foil on token cost. NERD spends its design on fewer tokens per program; Calor's README states that it deliberately trades token efficiency for semantic explicitness, spending extra tokens on effect rows and contracts. Calor started out nearer NERD's position: its January 2026 OPAL syntax was a token-optimised notation built on section markers."
history:
  - when: "Jan 2026"
    what: "First commit (28 Jan) as OPAL, \"Optimized Programming for Agent Language\". Phased compiler work, contracts, effects and a token-optimised syntax land the same day; tag 0.1.0 follows on 29 Jan."
  - when: "Feb 2026"
    what: "Renamed from OPAL to Calor (3 Feb, PR #57), with the website moving to calor.dev. Z3 static contract verification lands on 8 Feb (PR #108), and MCP configuration for Claude Code follows on 12 Feb."
  - when: "Jul 2026"
    what: "The project reports an agent experiment on its pre-0.30 syntax: 9 of 9 seeded defects fixed in Calor fixtures against 4 of 9 in C# fixtures without executable specifications, and more iterations needed to write new Calor than C#."
  - when: "Nov 2026"
    what: "v0.30.0 (21 Nov), a breaking release with no automatic rewriter: the § section markers, closer tags, typed-literal prefixes and the requires clause go, replaced by lowercase keywords, indentation, C# expressions and parameter refinements."
---

## The thesis.

Calor starts from the questions an agent asks when it reads a function: what it does, what side effects it has, which constraints must hold, where its scope ends, and how to refer to it precisely across edits. The README's argument holds that C# makes an agent infer those answers from exception patterns and the absence of I/O calls, and Calor's answer puts them in the signature instead. The name expands to "Coding Agent Language for Optimized Reasoning"; the project began in January 2026 as OPAL ("Optimized Programming for Agent Language") and was renamed on 3 February 2026. The GitHub repository moved with it, so `juanmicrosoft/opal` now redirects to `juanmicrosoft/calor`.

<p class="pullquote">Calor deliberately trades token efficiency for semantic explicitness.</p>

That trade marks Calor's place in the verification camp. The original OPAL notation leaned towards token density, with `§` section markers and closer tags; v0.30.0 removed all of that in a deliberate no-compatibility break, leaving lowercase keywords, Python-style indentation and ordinary C# expressions. The extra tokens now go to declarations C# leaves implicit.

## What it looks like.

<div class="code-sample">
  <div class="code">
<pre><span class="kw">module</span> Contracts Contracts
  <span class="kw">func</span> Square <span class="kw">public</span> (<span class="ty">int</span>:x | (<span class="ct">#</span> &gt;= <span class="num">0</span>)) <span class="op">→</span> <span class="ty">int</span>
    <span class="ct">!</span>
    <span class="ct">=&gt;</span> result &gt;= <span class="num">0</span>
    <span class="kw">return</span> x * x
<!-- -->
  <span class="kw">func</span> Divide <span class="kw">public</span> (<span class="ty">int</span>:a, <span class="ty">int</span>:b | (<span class="ct">#</span> != <span class="num">0</span>)) <span class="op">→</span> <span class="ty">int</span>
    <span class="ct">!</span>
    <span class="kw">return</span> a / b</pre>
  </div>
  <p class="caption">Adapted from the project's <code>samples/Contracts</code>. <code>| (# &gt;= 0)</code> is a refinement acting as a precondition, with <code>#</code> standing for the parameter's value; <code>=&gt;</code> is a postcondition; the bare <code>!</code> is an empty effect row, meaning pure. A violated refinement throws <code>ArgumentOutOfRangeException</code> naming the parameter in the emitted C#.</p>
</div>

## Distinctive moves.

- **Preconditions as parameter refinements.** Since v0.30 there is no `requires` clause. A condition attaches to the parameter it constrains, and a condition over several parameters goes on the last one it mentions (`int:lo, int:hi | (# > lo)`).
- **Effect rows at public boundaries.** Codes such as `cw` (console write), `fs:r` and `net:rw` follow a `!`; non-public effects are inferred. The compiler checks the declared row against what the body calls.
- **Z3 over a documented subset.** Contracts are translated to Z3 using fixed-width bit-vectors rather than unbounded integers, so fixed-width overflow behaviour is part of the model. A normative "modelled forms" document enumerates which types and expressions the prover handles; anything outside it is reported as unsupported and keeps its runtime check. Floating-point types, delegates and `object` sit outside the subset.
- **Identity owned by tooling, not source.** Declaration IDs that earlier versions wrote inline now live in `.calor/ids.json`, maintained by `calor ids` and the refactoring tools, so an agent can reference a symbol stably without carrying IDs in the text it edits.
- **Migration as a first-class path.** `calor convert` and `calor migrate` turn existing C# into Calor, and `calor assess` scores C# code for migration. The changelog notes that conversion cannot recover contracts that exist only as `throw` guards.

## Maturity.

A working compiler distributed as a .NET global tool (`dotnet tool install -g calor`) and an MSBuild SDK, with releases on NuGet from early 2026 through v0.30.0 on 21 November 2026. The compiler, runtime, language server and SDK are written in C#. The v0.30.0 release notes open with a "release health" section, and the benchmarking pages are explicit about their limits: the README states that the static benchmark runs no agent and establishes no productivity, correctness or safety advantage, that the July 2026 seeded-defect result (9 of 9 against 4 of 9) compared Calor against C# fixtures without executable specifications, and that writing new Calor took more agent iterations than C# when last measured. On 7 December 2026 the project published its first agent evaluation of the 0.30 syntax. All 200 runs passed their hidden tests, and the project reads 14 of 42 before-and-after comparisons with v0.29 as regressions. The 0.30 break means 0.29 source does not compile and must be rewritten by hand or regenerated from C#. A VS Code extension was withdrawn after v0.13.1; the language server remains supported.

## Agent tooling.

`calor init --ai <agent>` is the centre of the agent story, with variants for Claude Code, OpenAI Codex CLI, Gemini CLI and GitHub Copilot. Each writes the agent's own instruction file (`CLAUDE.md`, `AGENTS.md`, `GEMINI.md` or `copilot-instructions.md`), SKILL.md files for writing, converting, analysing and reasoning about Calor, and MCP server configuration. For Claude Code and Gemini CLI it also installs pre-tool-use hooks that block the agent from creating `.cs` files, so the agent is steered to Calor rather than merely advised; Codex gets validation and lint hooks, and Copilot gets guidance plus MCP tools. The MCP server (`calor mcp`) exposes 19 tools covering compilation and Z3 verification, LSP-style navigation, C# analysis and conversion, linting and formatting, and syntax lookup. The compiler and `calor lint` emit JSON or SARIF diagnostics, and `calor lsp` serves any LSP-capable editor.
