---
name: Una
camp: verification
spans_camps: [orchestration]
one_liner: "Each function's header states its contract, the authority it may use and how sensitive its data is. The compiler proves the body against the header with Z3, rejects undeclared authority and flows to a lower label, and treats a solver unknown as an error."
url: https://una-lang.org
repo: una-lang/una
paper: null
author: The Una project
implementation_language: Rust
compilation_target: Native executables (macOS on Apple silicon); reference interpreter
license: Apache-2.0
maturity: working_compiler
date_appeared: 2026-09
agent_tooling:
  - JSON output on every command but the language server, one document per call with a schema field
  - registered diagnostic codes, with `una explain`
  - ranked repairs, with a mechanical edit where the fix is known
  - llms.txt, per-section llms-*.txt and una-facts.json on una-lang.org
  - a one-page compact language guide for an agent's context
  - CLAUDE.md for agents working in the repository
  - language server (`una lsp`)
key_idea: |
  A function's header is its contract: what it requires, what it ensures,
  which authority it uses (files, the console, the clock, a service) and how
  sensitive its data is. The compiler proves the body against the header with
  Z3 and rejects code whose authority or data flow exceeds it. An obligation
  the solver cannot decide is an error, never a pass and never a runtime
  check. People review the header; the compiler checks the body.
crossrefs:
  - slug: rattle
    name: Rattle
    camp: verification
    relation: "Same thesis, different division of labour. Both hold that a person reviews the contracts and the machine checks the rest. Rattle writes contracts and proofs in AnTT, carries them through a verified backend to the executable, and confines IO per function; in Una the author writes contracts, not proofs, Z3 discharges them automatically, each capability and operation a function may use is named in its header, and the compiler checks information-flow labels, which Rattle's documentation does not describe."
  - slug: vera
    name: Vera
    camp: verification
    relation: "Same diagnosis, different answer to an undecided obligation. Both put requires/ensures contracts on functions and discharge them with Z3. Vera compiles what Z3 cannot decide into a runtime check; Una rejects it. Vera replaces parameter names with typed slot references; Una keeps named parameters."
  - slug: ailang
    name: AILANG
    camp: verification
    relation: "Both gate effects by capability rather than ambient authority. AILANG grants IO, FS, Net, Clock and AI per run at the command line; Una names each capability and the operations it may use in the function's header, checks it at compile time, and forbids storing or returning it."
  - slug: loom
    name: LOOM
    camp: verification
    relation: "Both track where sensitive data may go. LOOM attaches provenance to values and lets a human role declassify; Una attaches confidentiality labels (public, internal, secret) to types, and lowers a label only through a named policy in a trusted module, with its purpose and owner written down."
history:
  - when: "Sep 2026"
    what: "First commit, 29 September: the specification and the accepted design records define the language before the compiler does."
  - when: "Oct 2026"
    what: "v0.1.0 on 1 October, the first release of the Rust reference compiler. Non-canonical source is an error from the start, with the edit that fixes it. v0.3.0 on 7 October opens the beta, with a standard library whose every result carries a label, reviewed by someone other than its author before the tag."
  - when: "Nov 2026"
    what: "v0.4.0 on 17 November adds long-running programs, tasks and HTTP servers; v0.5.0 on 22 November adds collections, numerics, module constants and const/var, as edition 0.5."
  - when: "Dec 2026"
    what: "una-lang.org publishes llms.txt and una-facts.json generated from each release record, so an agent reads the facts of the release it installs."
---

## The thesis.

Una is a general-purpose language for formal verification of AI-generated code, aimed at software where a defect is expensive: services that hold personal data, credentials or money, and other critical systems. Its premise is that when agents write most of the code, the part a person can afford to read is the specification, so the specification has to be short, explicit and enforced. Every function's header carries its contract (`requires`, `ensures`), the authority it uses (`uses @console: Console[print]`), how it can fail (`fails`), and the confidentiality of its data (`secret`, `internal`, `public`). The compiler proves the body against that header with the Z3 SMT solver.

<p class="pullquote">Agents write the implementation. The compiler proves it conforms to the specification. People review the specification.</p>

Two choices follow from that premise. First, there is no middle ground between proved and rejected: a refuted obligation is an error with a counterexample, and an obligation the solver returns `unknown` on is an error too, never a warning and never a deferred runtime check. Second, there is one way to write each thing. The syntax is indentation-based with a single canonical form, and the compiler rejects alternative spellings and foreign syntax, with the edit that fixes them, so an agent's output converges instead of drifting.

## What it looks like.

<div class="code-sample">
  <div class="code">
<pre><span class="cm">--- The first letter of a word.</span>
<span class="kw">pub</span> initial(word: <span class="ty">Text</span>) -&gt; <span class="ty">Text</span>
  <span class="ct">requires</span> word.len &gt;= <span class="num">1</span>
  <span class="ct">ensures</span> result.len == <span class="num">1</span>
=
  word.slice(start: <span class="num">0</span>, end: <span class="num">1</span>)</pre>
  </div>
  <p class="caption">From the wordfreq example. <code>una check</code> proves the <code>ensures</code> for every word that meets the <code>requires</code>, and proves at every call site that the caller passes a nonempty word. Without the <code>requires</code>, the check fails with the empty word as the counterexample.</p>
</div>

Labels and authority are part of the same header. In the events example, an attendee's phone number is `secret[PII]`. It can leave the function only as a keyed hash, through a policy that names its purpose and its owner:

<div class="code-sample">
  <div class="code">
<pre><span class="kw">trusted module</span> events.keys
<!-- -->
<span class="kw">pub policy</span> attendee_key
  <span class="kw">from</span> <span class="ct">secret[PII]</span> <span class="ty">Phone</span>
  <span class="kw">to</span> <span class="ct">internal</span> <span class="ty">Hashed</span>
  <span class="kw">via</span> hmac_phone
  <span class="kw">purpose</span> <span class="str">"attendee lookup and audit correlation"</span>
  <span class="kw">owner</span> privacy</pre>
  </div>
  <p class="caption">Declassification is a named, reviewable artefact, and it lives in a module marked <code>trusted</code>, so a reviewer finds every place where a label goes down.</p>
</div>

<div class="code-sample">
  <div class="code">
<pre><span class="cm">--- The phone never leaves this function: only its keyed hash does.</span>
<span class="kw">pub</span> check_in(phone: <span class="ct">secret[PII]</span> <span class="ty">Phone</span>) -&gt; <span class="ty">Availability</span>
  <span class="ct">uses</span> <span class="sl">@registrations</span>: <span class="ty">Registrations</span>[find]
  <span class="ct">uses</span> <span class="sl">@audit</span>: <span class="ty">Audit</span>[record]
  <span class="ct">uses</span> <span class="sl">@keys</span>: <span class="ty">Keys</span>[hmac]
  <span class="ct">fails</span> <span class="ty">CheckInError</span>
=
  <span class="kw">const</span> key = attendee_key(phone)
    <span class="kw">if error fail</span> Unavailable(reason: <span class="str">"keys"</span>)
  <span class="kw">const</span> registration = <span class="sl">@registrations</span>.find(key)
    <span class="kw">if error fail</span> Unavailable(reason: <span class="str">"registrations"</span>)
    <span class="kw">if none fail</span> NotRegistered
  <span class="kw">const</span> status = availability(registration.event)
  <span class="sl">@audit</span>.record(key, status)
    <span class="kw">if error fail</span> Unavailable(reason: <span class="str">"audit"</span>)
  status</pre>
  </div>
  <p class="caption">A reviewer learns from the header which services the function may call and with which operations, how it fails, and that the phone is secret. Every failure is handled where it happens, with <code>if error</code> and <code>if none</code>.</p>
</div>

Capabilities are swapped for handlers in tests, so a test can state what the function did and did not do:

<div class="code-sample">
  <div class="code">
<pre><span class="kw">test</span> <span class="str">"an unknown attendee fails and is not audited"</span>
  <span class="kw">given</span> <span class="sl">@registrations</span> = no_registrations()
  <span class="kw">given</span> <span class="sl">@audit</span> = audit_log()
  <span class="kw">given</span> <span class="sl">@keys</span> = fake_keys()
  <span class="kw">do</span> check_in(parse_phone(<span class="str">"12345678901"</span>))
  <span class="kw">expect fails</span> NotRegistered
  <span class="kw">expect not performed</span> <span class="sl">@audit</span>.record</pre>
  </div>
</div>

When a function uses authority its header does not declare, the diagnostic an agent receives carries the repair as an edit it can apply without interpretation:

<div class="code-sample">
  <div class="code">
<pre>{
  <span class="str">"schema"</span>: <span class="str">"una.diagnostic/1"</span>,
  <span class="str">"code"</span>: <span class="str">"U3003"</span>,
  <span class="str">"severity"</span>: <span class="str">"error"</span>,
  <span class="str">"domain"</span>: <span class="str">"authority"</span>,
  <span class="str">"message"</span>: <span class="str">"`stamp` uses `@clock: Clock[now]`, but this code declares no `uses`, so its effects would exceed its header"</span>,
  <span class="str">"repairs"</span>: [
    {
      <span class="str">"rank"</span>: <span class="num">1</span>,
      <span class="str">"escape_cost"</span>: <span class="num">0</span>,
      <span class="str">"description"</span>: <span class="str">"declare `uses @clock: Clock[now]` in the header"</span>,
      <span class="str">"edit"</span>: { <span class="str">"file"</span>: <span class="str">"stamp.una"</span>, <span class="str">"replacement"</span>: <span class="str">"\n  uses @clock: Clock[now]"</span> }
    }
  ],
  <span class="str">"explain"</span>: <span class="str">"una explain U3003"</span>
}</pre>
  </div>
  <p class="caption">Abridged from the README (the spans are omitted). Repairs are sorted by <code>escape_cost</code>: a repair that keeps the property static, such as a stronger type, a <code>requires</code> or a guard, costs 0, and one that falls back to a <code>checked</code> test at run time costs 1.</p>
</div>

## Distinctive moves.

- **Unknown is an error.** Z3 decides each obligation. A refutation comes back with a counterexample; `unknown` and a timeout are rejections. Nothing is deferred to a runtime check unless the source says so with `checked`, which stays visible.
- **No ambient authority.** A function can use only the capabilities its header names, each narrowed to the operations it needs (`Files[read]`, not `Files`). Capabilities are second-class: they cannot be stored in a value or returned, so authority cannot leak out of the call that was granted it. A program's grants are declared once in its package manifest.
- **Information-flow labels in the types.** `public`, `internal` and `secret`, with categories such as `secret[PII]`. The checker rejects a flow to a lower label (`U4001`), including one through a branch, a failure or the timing of `within` and `first of`. The project lists timing and resource side channels as outside its model. The only way down is a named policy in a `trusted` module.
- **Explicit failure and ownership.** A function lists how it fails, every call handles failure where it happens, and ownership transfer is explicit in the source.
- **Nothing foreign.** No foreign-function interface and no embedded C: programs and the toolchain contain no foreign code, and `trusted` marks every place the checker takes something on faith.
- **One canonical form.** Non-canonical source is an error with the formatter's edit, and the compiler refuses alternative spellings instead of accepting them.

## Maturity.

Una is in beta, on the way to 1.0. The Rust reference compiler has the verifier, an interpreter and a native backend (`una build`), and each release ships with a validation record of the gates it passed. Releases currently ship for macOS on Apple silicon. New code is written in edition 0.5, a preview edition.

Proof support grows release by release: invariants, bounded quantifiers and ghost lemmas are planned before 1.0. The documentation states separately what is proven, tested, trusted and assumed, and `una report` lists the same for each build.

## Agent tooling.

Every command except the language server takes `--json` and prints exactly one JSON document with a `schema` field, the same from run to run. Each diagnostic has a registered code, precise spans and, where the compiler has them, ranked repairs; `una explain <code>` documents each code. una-lang.org publishes `llms.txt`, per-section files (language, standard library, diagnostics, agent guides, specification), a one-page compact language guide, and `una-facts.json`, generated from the release record: the release, its editions and their status, the install commands, and what Una proves and what it does not.
