---
name: Stebe
camp: verification
spans_camps: [syntactic]
one_liner: "Stebe compiles UI flows written by coding agents to native SwiftUI for iOS and checks for trapped screens, sheets with no dismissal path and unhandled request failures."
url: https://stebe-demo.jjpcodes.com
repo: joshp123/stebe
paper: null
author: Josh Palmer
implementation_language: Blood (compiler), Go (CLI)
compilation_target: SwiftUI for iOS
license: MIT
maturity: working_compiler
date_appeared: "2026-12"
agent_tooling:
  - SKILL.md
  - llms.txt
  - "stebe sig, map and impact for source queries"
  - "stebe check with diagnostic codes, traces and suggested fixes"
  - "stebe compare for structural regressions"
key_idea: |
  A loading screen with a request in flight looks identical to one whose request has already finished. Only the first can still receive a reply. Stebe tracks the pending request alongside the screen, navigation stack and active modal, so its compiler can distinguish the two and report the sequence of events that strands a user.
crossrefs:
  - slug: omega
    name: Omega
    camp: verification
    relation: "Both ask reachability questions over state machines. Omega asks whether a library call can reach the filesystem through its dependencies. Stebe asks whether a sequence of taps and replies can leave a user with no way back."
  - slug: canlang
    name: Canlang
    camp: syntactic
    relation: "Canlang derives browser forms and MCP tools from the same business operation. Stebe shares a UI flow between the SwiftUI code generator and the model checker, so both see the same transitions."
---

## The thesis.

An agent adding a retry button to an iOS app has two jobs. It has to wire the button to a request and make sure the user gets out of the loading screen when the reply arrives. The first job can be done correctly while the second goes wrong.

In Stebe, the agent writes a `flow` in a `.stebe` module. It names the screens from which the request can start, the state the app enters while it waits and the destination for each outcome. The compiler uses those declarations to generate SwiftUI and to check which states the user can reach.

## What it looks like.

The [Reminders example](https://github.com/joshp123/stebe/blob/main/lang/examples/apple_reminders/RemindersFlow.stebe) lets the user retry a failed load from the error screen.

<div class="code-sample">
  <div class="code">
<pre><span class="kw">request</span> reloadReminders <span class="kw">from</span> overview, loadError <span class="op">-&gt;</span> loadingReminders <span class="ct">fails</span> { failed } {
    <span class="kw">on</span> .loaded <span class="op">-&gt;</span> <span class="kw">become</span> overview;
    <span class="kw">on fail</span> .failed <span class="op">-&gt;</span> <span class="kw">become</span> loadError;
}</pre>
  </div>
  <p class="caption">Both the initial attempt and a retry enter <code>loadingReminders</code>. Removing the failure arm produces <code>E_UNHANDLED_FAILURE</code> and a suggested replacement.</p>
</div>

Change just the success destination from `overview` to `loadingReminders`. Both outcomes still have handlers. The request succeeds, the spinner stays up and there is no longer a request in flight. Running `stebe check` on that edit reports `E_DEADLOCK_STATE` with the trace `overview -> start reloadReminders -> reply reloadReminders(.loaded)`.

## Distinctive moves.

The [model checker](https://github.com/joshp123/stebe/blob/main/lang/src/flow_verify.blood) explores the flow forwards, then works backwards from the initial state and any declared terminal states to find which configurations can reach them. It checks modal dismissal separately. The check establishes that a way out exists in the model. Whether a service ever replies is outside its scope. The checker has a 4,096-state exploration limit per flow and reports an error if work remains at that limit.

A [journey](https://github.com/joshp123/stebe/blob/main/lang/examples/apple_reminders/RemindersApp.stebe) exercises a particular path. The Reminders recovery journey supplies a failed reply, captures the error screen, taps Load Sample Data and captures the restored overview. It never supplies the successful reply that exposed the stuck spinner.

## Maturity.

The [source tree](https://github.com/joshp123/stebe/tree/main/lang/examples) includes Reminders, Flighty and SyncUps examples. The compiler emits SwiftUI, with Protocol Buffers defining the records and Swift stores implementing the business logic. Building the native apps requires Apple silicon, macOS and Xcode.

## Agent tooling.

The project's [SKILL.md](https://github.com/joshp123/stebe/blob/main/SKILL.md) describes how to inspect a project without a language server. In Reminders, `stebe impact` names the flow that uses the error view. `stebe map` shows where its Try Again button leads.

Swap the callbacks on Try Again and Load Sample Data in the [error view](https://github.com/joshp123/stebe/blob/main/lang/examples/apple_reminders/StatusViews.stebe). Both take the same arguments and both are still wired, so `stebe check` accepts the edit. Comparing the two directories with `stebe compare` flags both changed buttons and exits with status 3.
