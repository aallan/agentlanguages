---
name: PlanDL
camp: verification
spans_camps: [syntactic]
one_liner: "Domain-specific language for house floor plans, written as JSON on a rectangular grid. A checker tests the resolved plan as a home (reachable rooms, clear door swings, required fixtures) and reports each fault with the numbers to change."
url: https://plandl.org
repo: plandl/plandl
paper: null
author: Dmitry Degtyarev
implementation_language: TypeScript
compilation_target: Normalised JSON and SVG (PNG through resvg; a 3D model in the web viewer)
license: MIT
maturity: working_compiler
date_appeared: 2026-10
agent_tooling:
  - SKILL.md
  - AGENTS.md
  - Hosted MCP server (check, infer, render, save and load plans)
  - Plugin manifests for Claude Code, Cursor, Codex and Gemini CLI
  - Specification split for context budgets (a core of about 15 KB, then sections by id)
  - Diagnostics with stable codes, line, column and JSON Pointer; JSON output with check --json
  - JSON Schema (plandl schema)
  - llms.txt
key_idea: |
  A model writes no coordinates for walls. Rooms select cells of a grid,
  doors name the two spaces they join, and windows and furniture sit at an
  offset along a room's wall; the compiler derives the geometry. A checker
  then tests relations the author cannot see in the text, such as a room with
  no door or a sofa inside a door's swing, and states what to change, often
  with the JSON to write. The compiler can also write the sizes, areas and
  access it computes into the source, where the next reader finds them.
crossrefs:
  - slug: edict
    name: Edict
    camp: syntactic
    relation: "Both take JSON as the source because models already produce it. Edict's JSON is the AST of an executable program, repaired by node ID through MCP; PlanDL's is a declarative description of a building, keyed by kind and name, with nothing to execute."
  - slug: x07
    name: X07
    camp: syntactic
    relation: "Both edit JSON source with a published patch standard. X07 applies RFC 6902 operations to program trees and ships quickfixes in that form; PlanDL applies JSON Merge Patch, which suits a document whose parts nearly all have keys, and leaves the fix to the agent."
  - slug: reqlan
    name: reqlan
    camp: verification
    relation: "Neither describes a program. reqlan checks that a requirement's edges to code and tests still resolve; PlanDL checks that a plan's rooms, doors and furniture work together in space. Both stop at mechanical checks, without proof."
  - slug: vera
    name: Vera
    camp: verification
    relation: "Same premise, that the author needs checking rather than trusting. In Vera the author writes the contracts and Z3 discharges them; in PlanDL the rules are fixed in the checker, and the most an author can add is an expected value, such as a room's area."
history:
  - when: "October 2026"
    what: "First public commit, with a line-based syntax built from sequential wall references."
  - when: "November 2026"
    what: "Redesigned around a rectangular grid. The project's review of eleven agent-written plans finds that all validate and eight have defects, and relational checks follow."
  - when: "December 2026"
    what: "Published to npm with an agent skill and a hosted MCP server. The line syntax is then replaced by JSON, with JSON Merge Patch for edits."
---

## The thesis.

PlanDL addresses one kind of artefact, the floor plan of a house, and one kind of author. The README calls the language "LLM-first" and describes the loop it is built for: "A language model writes a plan, `plandl check` tells it what is wrong and with which numbers to fix it". People brief the agent, read the drawing and edit the result. A plan is a declarative document rather than a program: it has no variables, loops or functions, and compiling it yields a drawing and a report.

The project splits the problem in two. Geometric mistakes are removed by construction. The author does not write the walls that bound a room: rooms claim cells of a grid, and the compiler derives those walls, their thicknesses, the areas and the access between rooms. Only a partition, a wall that stands inside a room without dividing it, is written directly, and it is placed in the same way as furniture. Relational mistakes are left to a checker, because a plan can be geometrically valid and still have a bedroom nobody can enter.

<p class="pullquote">The interesting part of PlanDL was never its syntax. It was the grid, the rooms between grid lines, and the checks that say what is wrong with a home and what to write instead.</p>

That sentence comes from the post in which the project dropped its own syntax. PlanDL began with one command per line, designed for models to write. The authors report that the syntax worked, then replaced it with JSON on the grounds that models already know the format and that a schema, a patch standard and editors already exist for it. They measured the cost at about 1.18 times the tokens of the old syntax over their example plans.

## What it looks like.

<div class="code-sample">
  <div class="code">
<pre>{
  <span class="ct">"version"</span>:<span class="str">"1.0"</span>,
  <span class="ct">"plan:House"</span>:{
    <span class="ct">"grid"</span>:{<span class="ct">"lines_x"</span>:[<span class="num">1600</span>,<span class="num">9000</span>],<span class="ct">"lines_y"</span>:[<span class="num">4000</span>]},
    <span class="ct">"room:Hall"</span>:{<span class="ct">"type"</span>:<span class="str">"circulation"</span>,<span class="ct">"x"</span>:[<span class="num">0</span>,<span class="num">1</span>],<span class="ct">"y"</span>:[<span class="num">0</span>,<span class="num">1</span>]},
    <span class="ct">"room:Bedroom"</span>:{
      <span class="ct">"type"</span>:<span class="str">"bedroom"</span>,
      <span class="ct">"x"</span>:[<span class="num">1</span>,<span class="num">2</span>],
      <span class="ct">"y"</span>:[<span class="num">0</span>,<span class="num">1</span>],
      <span class="ct">"window"</span>:{<span class="ct">"wall"</span>:<span class="str">"right"</span>,<span class="ct">"offset"</span>:<span class="num">1000</span>,<span class="ct">"width"</span>:<span class="num">1800</span>},
      <span class="ct">"bed"</span>:{<span class="ct">"wall"</span>:<span class="str">"top"</span>,<span class="ct">"offset"</span>:<span class="num">3000</span>,<span class="ct">"padding"</span>:<span class="num">50</span>,<span class="ct">"width"</span>:<span class="num">1600</span>}
    },
    <span class="ct">"door:outside-Hall"</span>:{<span class="ct">"between"</span>:[<span class="str">"outside"</span>,<span class="str">"Hall"</span>],<span class="ct">"side"</span>:<span class="str">"bottom"</span>,<span class="ct">"width"</span>:<span class="num">900</span>,<span class="ct">"at"</span>:<span class="str">"center"</span>},
    <span class="ct">"door:Hall-Bedroom"</span>:{<span class="ct">"between"</span>:[<span class="str">"Hall"</span>,<span class="str">"Bedroom"</span>],<span class="ct">"width"</span>:<span class="num">800</span>,<span class="ct">"at"</span>:<span class="str">"end"</span>}
  }
}</pre>
  </div>
  <p class="caption">A hall and a bedroom on a 9 × 4 m grid, with lengths in millimetres. Without the last line the plan still compiles, and <code>check</code> reports <code>UNREACHABLE_ROOM</code> with the door to add: <code>"door:Hall-Bedroom":{"between":["Hall","Bedroom"],"width":800}</code>.</p>
</div>

Every part has a `kind:name` key, so a JSON Merge Patch can reach almost any of them. An agent changes a plan by writing the part that changes, with `null` for what goes, and `plandl apply` lists what the patch added, changed and removed.

## Distinctive moves.

- **Room walls are derived.** Overlapping rooms and openings that miss their wall are compile errors, and there is no syntax for an unclosed room. The price is a restricted geometry: these walls follow grid lines or cut one rectangle along its diagonal.
- **Domain rules in the checker.** Errors reject a plan that cannot be built as written. Warnings mark what an architect would redline: unreachable rooms, furniture in a door's swing or in another item's clearance, a bedroom without a window. `--strict` turns warnings into failures.
- **Diagnostics written as instructions.** Each has a stable code, a line and column and a JSON Pointer, and its text gives distances to change or JSON to add. The reader reports a key written twice, which `JSON.parse` would drop without notice.
- **Inferred facts in the source.** A room's text says which grid cells it takes, so its size, its area and the rooms it opens onto have to be worked out. `plandl infer` writes them into the object they describe, under `"inferred"`: the bedroom above gains `"inner_dimensions":[7300,3900],"area":28.47,"access":["Hall"]`, and its door the wall, hinge and swing the compiler chose. A model reading the plan later need not redo the arithmetic. The values cannot go stale unnoticed, because `check` recomputes them and reports `INFER_MISMATCH`. An author can also write one by hand as an expectation. The cost is a longer file, and the specification tells agents to leave the key out of a new plan.
- **A specification served in parts.** `plandl spec` prints a core of about 15 KB that ends with an index, and `plandl spec <section>` prints the rest by topic, so an agent need not load the whole text.

## Maturity.

The compiler, the command line, the SVG and PNG renderers and a 3D viewer ship as npm packages under MIT. Output is deterministic: the same plan compiles to the same SVG. The language is still settling. It has changed its surface twice in two months, and the compiler no longer reads plans written in the earlier syntax. The README announces version 1.0 for 31 December 2026 and says that a rule may change until then; after it, a plan that works is to keep working in every 1.x version.

The verification here is rule-checking, not proof. The only assertion an author can add is an expected `"inferred"` value, no solver is involved, and a clean check means that the built-in rules found nothing. It does not establish compliance with a building code, and the project says it does not aim to replace BIM. Curved walls and arbitrary angles are out of reach.

The published evidence is the project's own. In a November 2026 review, eleven agent runs were given only the specification and a brief: all eleven plans validated, eight of them on the first check, and eight had at least one defect that the checker of the time could not see. The relational checks came out of that result. The review calls its sample small and asks for the numbers to be read as a pattern rather than a benchmark, and it predates both those checks and the move to JSON.

## Agent tooling.

The repository ships a skill (`npx skills add plandl/plandl`) that gives an agent one loop: read the core, write a plan, check it, render it to PNG, look at the image, and repeat. `plandl png --issues` marks each warning on the drawing with the number it has in the text report, for models that read images. The same repository installs as a plugin for Claude Code and as a Gemini CLI extension, and carries manifests for Cursor and Codex.

A hosted MCP server at `plandl.com/mcp` offers the specification by section and tools to check, infer, orient, render, save and load plans without the command line. `plandl schema` prints a JSON Schema, which an editor can apply before the compiler runs.
