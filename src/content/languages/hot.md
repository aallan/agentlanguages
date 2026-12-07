---
name: Hot
camp: orchestration
spans_camps: []
one_liner: "Expression-oriented workflow language with its own durable runtime. Every platform-invoked function is a persisted, traced, retryable run; triggers, agents, workflows, and MCP tools are declared in metadata."
url: https://hot.dev
repo: hot-dev/hot
paper: null
author: Curtis Summers
implementation_language: Rust
compilation_target: Bytecode (custom VM) with a Cranelift JIT tier
license: Apache-2.0
maturity: production_ready
date_appeared: 2026-04
agent_tooling:
  - "AGENTS.md and offline release-aligned skills (`hot-language`, `hot-ai-agents`) bundled in the CLI (`hot ai add`, `hot ai update`)"
  - "Public Agent Skills repository (`hot-dev/hot-skills`)"
  - "Machine-readable documentation (`hot.dev/llms.txt`, `hot.dev/llms-full.txt`)"
  - "LSP-shaped JSON diagnostics (`hot check --check.format json` / `json-min`, `hot watch`)"
  - "Built-in LSP server (`hot lsp`) and separate VS Code / Open VSX extension (`hot-dev/hot-vsx`)"
  - "Functions exposed as MCP tools with derived JSON Schema via `meta {mcp: ...}`"
key_idea: |
  Hot designs the language and its durable runtime as one system for both
  humans and coding agents authoring AI workflows and backend services. Every
  platform-invoked function is a persisted, traced run chained to others by
  events and retried with its original input; triggers, MCP exposure, and
  typed agent membership live in `meta`, and the workflow graph is derived
  from `send()` calls. Flat namespace/function modules, immutable values,
  explicit flows (`cond`, `match`, `parallel`), exhaustive closed unions, and
  `where` refinement constraints (checked statically on literals and enforced
  at runtime boundaries) keep authored units small and checkable.
crossrefs:
  - slug: boruna
    name: Boruna
    camp: orchestration
    relation: "Same camp, different trust model. Boruna declares and policy-gates every effect and chains evidence for audit; Hot leaves effects undeclared and relies on durable runs, boundary <code>where</code> constraints, and tracing, with approval and idempotency as application patterns."
  - slug: kujo
    name: Kujo
    camp: orchestration
    relation: "Both are general-purpose runtimes that keep provider routing and agent policy in packages and ship Agent Skills and structured JSON diagnostics. Kujo makes AI record/replay a runtime primitive; Hot makes triggers, agents, and MCP tools language-level declarations."
  - slug: lumen
    name: Lumen
    camp: orchestration
    relation: "Both make workflow structure first-class. Lumen puts it in the static type system (algebraic effects, grants, <code>@deterministic</code>); Hot puts triggers and agent membership in <code>meta</code>, checks <code>where</code> constraints on literals and at runtime boundaries, and enforces nothing about determinism."
  - slug: fabro
    name: Fabro
    camp: orchestration
    relation: "Both model a workflow as a graph and load standard <code>SKILL.md</code> bundles at runtime. Fabro's graph is the source, a hand-written Graphviz digraph; Hot's is derived from <code>on-event</code> declarations and <code>send()</code> calls, so it cannot drift from the code."
history:
  - when: "Apr 2026"
    what: "Hot 2.0.0 released as open source under Apache-2.0, split from an earlier closed codebase."
  - when: "Oct 2026"
    what: "Hot 3.0.0 released, adding <code>where</code> refinement constraints, runtime-checked closed literal unions, lexical scoping, checked integer overflow, and non-catchable halts."
---

## The thesis.

Hot treats an AI workflow or agent as a durable backend program, and designs the language and its runtime as one system. Every function the platform invokes, from an event, schedule, webhook, MCP call, or the API, becomes a run persisted with its inputs, outputs, and execution trace. Runs are chained by events, and a failed run is retried with its original input. User code does not opt in; durability follows from how a function is invoked.

<p class="pullquote">Runs are atomic, durable steps. Events are the workflow journal.</p>

The language declares the orchestration model directly. A function's `meta` block names its trigger (`on-event`, `schedule`, `webhook`, `mcp`), required context secrets (`ctx`), and the agent or workflow it belongs to. An agent is a type whose fields hold its configuration, so membership is checked at compile time. Handlers consume events with `on-event` and emit them with `send()`; the compiler collects `send()` targets from function bodies, and the dashboard renders the resulting graph per deployment and per stream at runtime. Long-running work extends the same stream lineage into checkpointed code tasks (`::hot::task`), isolated OCI containers (`::hot::box`), and built-in persistent memory with optional semantic search (`::hot::store`).

Hot targets human and agent authors alike, and qualifies for the catalogue through coordination primitives, boundary contracts, and agent tooling shipped with the compiler rather than token-minimised syntax. Modules are flat `::namespace/fn` collections with lexical scoping and no classes or receiver state. Values are immutable, and there are no loops, locks, or `async`/`await`. Control is written as expression flows (`serial`, `cond`, `match`, `parallel`, and collect-all variants) and pipelines (`|>` with `%` placeholders). Typing is gradual: structural records, data-carrying enums, exhaustive closed unions, and pure `where` constraints, evaluated on literals by `hot check` and enforced at runtime boundaries. Errors are `Result` values, including 64-bit `Int` overflow and division by zero (`Dec` is a 256-bit exact decimal), and halts (`fail()`) cannot be caught.

## What it looks like.

<div class="code-sample">
  <div class="code">
<pre><span class="ty">Ticket</span> <span class="kw">type</span> {
    id:          <span class="ty">Int</span>,
    customer-id: <span class="ty">Str</span> <span class="ct">where</span> starts-with(<span class="sl">%</span>, <span class="str">"cus-"</span>),
    text:        <span class="ty">Str</span> <span class="ct">where</span> not(is-empty(<span class="sl">%</span>))
}
<!-- -->
<span class="ty">Verdict</span> <span class="kw">enum</span> {
    Answer(<span class="ty">Str</span>),
    Escalate(<span class="ty">Str</span>)
}
<!-- -->
<span class="ty">Reply</span> <span class="kw">type</span> {
    ticket: <span class="ty">Ticket</span>,
    text:   <span class="ty">Str</span>
}
<!-- -->
<span class="ty">Escalation</span> <span class="kw">type</span> {
    ticket: <span class="ty">Ticket</span>,
    reason: <span class="ty">Str</span>
}
<!-- -->
<span class="cm">// A durable step: retried with the same event on failure.</span>
triage
<span class="kw">meta</span> {
    <span class="ct">on-event</span>: <span class="str">"ticket:created"</span>,
    <span class="ct">retry</span>:    <span class="num">3</span>
}
<span class="kw">fn</span> (event: <span class="ty">Event</span>): <span class="ty">EventInfo</span> {
    ticket <span class="ty">Ticket</span>(event.data)
    <span class="cm">// Independent lookups run in parallel.</span>
    context <span class="kw">parallel</span> {
        customer fetch-customer(ticket.customer-id)
        similar  search-past-tickets(ticket.text)
    }
<!-- -->
    verdict draft-reply(ticket, context)
    <span class="kw">match</span> verdict {
        <span class="ty">Verdict</span>.Answer (text) <span class="op">=&gt;</span> {
            send(<span class="str">"ticket:answer"</span>, <span class="ty">Reply</span>({ticket, text}))
        }
<!-- -->
        <span class="ty">Verdict</span>.Escalate (reason) <span class="op">=&gt;</span> {
            send(<span class="str">"ticket:escalate"</span>, <span class="ty">Escalation</span>({ticket, reason}))
        }
    }
}
<!-- -->
<span class="cm">// The next node in the graph: its own run, its own retry policy.</span>
escalate
<span class="kw">meta</span> {<span class="ct">on-event</span>: <span class="str">"ticket:escalate"</span>}
<span class="kw">fn</span> (event: <span class="ty">Event</span>) {
    escalation <span class="ty">Escalation</span>(event.data)
    notify(<span class="str">"#support"</span>, escalation)
}</pre>
  </div>
  <p class="caption">Written for this entry; the namespace line and helpers (<code>fetch-customer</code>, <code>search-past-tickets</code>, <code>draft-reply</code>, <code>notify</code>) are omitted. <code>Ticket(event.data)</code> and <code>Escalation(event.data)</code> validate field presence, types, and the <code>where</code> predicates at runtime, returning <code>Err(ConstraintError.Violation)</code> (which auto-propagates) on malformed payloads; literal violations such as <code>customer-id: "bad"</code> are caught earlier by <code>hot check</code>. <code>Verdict</code> is a data-carrying enum whose <code>match</code> must cover every variant, so dropping an arm is a <code>non-exhaustive-match</code> compile error. <code>triage</code> and <code>escalate</code> are separate durable runs joined by the <code>ticket:escalate</code> event, an edge the compiler reads from the <code>send()</code> call; the <code>parallel</code> flow runs inside a single run and collects its bindings into one map.</p>
</div>

## Distinctive moves.

- **One mechanism for every trigger.** Webhooks, events, schedules, MCP tools, context requirements (`ctx`), agents, and workflows all attach through `meta`. Moving a function from a webhook to an event handler is a metadata edit.
- **A workflow graph derived from code.** Edges come from `on-event` and statically detected `send()` calls (including same-namespace string constants), merged with optional `sends` declarations for dynamic event names or edge descriptions. There is no DAG file to keep in sync.
- **Event boundaries as the unit of durability, backed by tasks, containers, and memory.** A stage that must be retryable, pausable, or wait for human approval becomes its own handler. Work that outlives a run uses checkpointed code tasks (`::hot::task` with `send`/`receive` messaging), isolated OCI containers (`::hot::box`, Docker locally or Kata Containers in production), and persistent `::hot::store` maps with optional `pgvector` semantic search and atomic compare-and-swap writes.
- **Flows, separate from events.** `parallel`, `cond`, `match`, and their collect-all variants structure computation inside a single run, with no queue, loops, or `async`/`await` colouring. Bodies are serial by default; only `parallel` schedules bindings by data dependency.
- **Boundary contracts and derived tool schemas.** Pure [`where` predicates](https://hot.dev/docs/language/constraints) refine types, record invariants, parameters, preconditions, and returns. `hot check` evaluates them on literals, and the runtime enforces them at boundaries (`Err(ConstraintError.Violation)`). Closed literal unions enforce membership, while `open` unions accommodate external APIs. Typed signatures and common constraint shapes (`between`, `length`, regex `is-match`, `in`, literal unions) export directly to JSON Schema (`minimum`/`maximum`, `minLength`, `pattern`, `enum`) for both `meta {mcp: ...}` and `::ai::tool/from-fn`.

## Maturity.

The project reports that Hot is in production, with a hosted service (Hot Dev Cloud) and self-hostable services (`hot api`, `app`, `worker`, `task-worker`, `scheduler` on PostgreSQL and Redis/Valkey). The full platform also runs locally under `hot dev` on embedded SQLite. The open-source line began at 2.0.0 in April 2026, split from an earlier closed codebase; 3.0.0 followed in October. The repository holds the compiler, VM and Cranelift JIT tier, CLI, API, dashboard, scheduler, workers, built-in LSP server, and over a hundred provider and tool packages (including `hot-ai` and `hot-ai-agent`). [Client SDKs](https://hot.dev/docs/api/sdks) ship for JavaScript/TypeScript, Python, Go, Rust, and Java.

Where it strains: Hot's syntax (`add(a, b)` instead of `a + b`, no `=`, a space before `(` binding rather than calling) lies outside models' pretraining distribution, so zero-shot generation without `AGENTS.md` or the bundled skills hits predictable syntax mistakes. Effects are untracked, model calls are not a typed effect, `where` constraints are evaluated on literals and enforced at runtime rather than discharged symbolically by a solver, and determinism is not enforced, so guarantees that Boruna (VM-gated effects), Lumen (static effects and determinism), and Vera (SMT-verified contracts) enforce remain runtime checks or conventions in Hot.

## Agent tooling.

`hot ai add` installs `AGENTS.md` and two skills bundled in the CLI binary into `.agents/skills/` and `.claude/skills/`: `hot-language` (syntax, flows, types, constraints, errors, standard library) and `hot-ai-agents` (tool loops, streaming, memory, durable multi-handler workflows). The snapshots match the installed release and work offline; `hot ai update` refreshes them, and `hot dev` warns when they lag the compiler ([AI coding guide](https://hot.dev/docs/ai-coding)). The same skills also publish in [hot-dev/hot-skills](https://github.com/hot-dev/hot-skills), and the documentation ships as [llms.txt](https://hot.dev/llms.txt) and [llms-full.txt](https://hot.dev/llms-full.txt). `hot check --check.format json` (and `json-min`) emits LSP-shaped diagnostics with documented exit codes and lints aimed at conventional-syntax mistakes (`binding-shadows-function`, `nested-placeholder`, `annotation-mismatch`), and `hot watch` re-emits them on change. The LSP server is built into the CLI (`hot lsp`), while the VS Code and Open VSX extension ([hot-dev/hot-vsx](https://github.com/hot-dev/hot-vsx)) ships separately. On the runtime side, `meta {mcp: ...}` exposes any typed Hot function as an MCP tool with auto-generated schemas and MCP annotations, and `hot.dev/hot-ai` loads standard [Agent Skills](https://agentskills.io/) `SKILL.md` directories for running agents via `::ai::skill`.
