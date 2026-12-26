---
name: Stebe
camp: verification
spans_camps: [syntactic]
one_liner: "Stebe is a SwiftUI-like language for coding agents that turns navigation dead ends, unhandled failures and design rule violations into compile errors."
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
  - "stebe fmt for canonical formatting"
  - "stebe sig, map and impact for signatures, transitions and callers"
  - "stebe check for static checks, counterexample traces and repair hints"
  - "stebe compare for structural regressions between versions"
  - "stebe build and serve for native storyboards and layout inspection"
key_idea: |
  Agents can write UI slop. But Stebe won’t compile it until they fix it. Stebe shifts verification left by making navigation, effects and design rules explicit in the language. A sheet the user can’t dismiss, a request that can start again while it’s still pending and a declared colour pair with insufficient contrast in Dark Mode are all compile errors.
---

## The thesis.

Stebe compiles to native SwiftUI. Its [design principle](https://github.com/joshp123/stebe/blob/main/AGENTS.md) is to shift verification left. When agents repeatedly make the same mistake, Stebe aims to make that entire class of errors impossible to express or impossible to compile. That saves developers from having to find and explain the same bug in every app.

A navigation flow, for instance, represents the active sheet, alert or dialogue as a single optional enum. Two sheets can’t be active at once in that flow. The compiler explores the transitions between screens to prove that every reachable sheet has a dismissal path. Checks that depend on Apple’s layout engine, such as whether a label fits inside a button, run on the native views during the build.

## What it looks like.

Stebe uses SwiftUI’s stacks, labelled arguments, trailing closures and modifier chains so agents can reuse the syntax they already know. Component parameters distinguish values the view can read, bindings it can edit and effects it can ask its caller to perform.

<div class="code-sample">
  <div class="code">
<pre><span class="kw">export component</span> <span class="ty">QuickLookupScreen</span>(
    query: <span class="ct">binding</span>(<span class="ty">String</span>),
    onLookup: <span class="ct">effect</span>(<span class="ty">String</span>),
    onCancel: <span class="ct">effect</span>(),
) <span class="kw">requires</span> {
    <span class="kw">slot</span> searchForm;
} {
    <span class="ty">VStack</span>(alignment: .leading, spacing: space.gutter) {
        <span class="kw">slot</span> searchForm {
            <span class="ty">TextField</span>(FlightsCopy.quickLookupPlaceholder, text: <span class="sl">$query</span>)
                .padding(space.gutter);
            <span class="ty">Button</span>(FlightsCopy.lookupButton, action: onLookup(query))
                .role(primaryActionButton);
        }
    }
    .toolbar {
        <span class="ty">ToolbarItem</span>(placement: .cancellationAction) {
            <span class="ty">Button</span>(FlightsCopy.cancelLabel, action: onCancel);
        }
    }
}</pre>
  </div>
  <p class="caption">A shortened <a href="https://github.com/joshp123/stebe/blob/main/lang/examples/flighty/FlightLookupViews.stebe">flight lookup view</a>. The <code>requires</code> clause makes the search form mandatory. A redesign that omits its slot or places it inside a conditional won’t compile.</p>
</div>

The enclosing flow owns the query as `local` state. The `binding(String)` lets the text field edit that value. The `effect(String)` lets the button pass the query back to the caller without giving the view access to the flight service. In [generated SwiftUI](https://github.com/joshp123/stebe/blob/main/lang/src/swift_emit.blood) these become an `@Binding` and a `(String) -> Void` closure.

The flow binds `onLookup` to an asynchronous `request`. Its declaration specifies which states can start the request, which state the UI enters while it waits and where each response takes the user.

<div class="code-sample">
  <div class="code">
<pre><span class="kw">request</span> lookupFlight(query: <span class="ty">String</span>) <span class="kw">from</span> quickLookup -&gt; lookingUp <span class="ct">fails</span> { notFound } {
    <span class="kw">on</span> .found(flight: <span class="ty">FlightRecord</span>) -&gt; <span class="kw">become</span> lookupFound(flight);
    <span class="kw">on fail</span> .notFound -&gt; <span class="kw">become</span> lookupError;
}
<span class="kw">action</span> cancelLookup <span class="kw">from</span> lookingUp { <span class="kw">become</span> quickLookup; }</pre>
  </div>
  <p class="caption">The <a href="https://github.com/joshp123/stebe/blob/main/lang/examples/flighty/FlightsFlow.stebe">lookup request</a> starts in <code>quickLookup</code> and waits in <code>lookingUp</code>. Stebe rejects a request that lists its own pending state in <code>from</code>, preventing a second submission while the first is in flight.</p>
</div>

The generated Swift assigns each request a ticket and invalidates it on cancellation. If the user cancels a search and retries, the UI ignores late replies from the first search, even when the queries are identical.

## Distinctive moves.

**Typed failures.** A [store](https://github.com/joshp123/stebe/blob/main/lang/examples/flighty/SchemaAndWorld.stebe) exposes Swift business logic to the UI through queries, commands and asynchronous requests. Protocol Buffers define the records they exchange. Stebe turns each request’s `fails` clause into a Swift error enum and uses it as the thrown type in the store’s `@MainActor` protocol.

Swift rejects an implementation that throws an undeclared error. Stebe rejects any flow that omits a declared failure. Adding `offline` to the store’s lookup request breaks compilation at the flow above, where the diagnostic names the missing case and suggests `on fail .offline`.

**Explicit dependencies.** Stebe’s `needs` and `provide` clauses implement dependency injection. A store lists its dependencies in `needs`, and each `service` compiles to a Swift protocol. The app’s `provide` blocks specify which implementations to pass to the store’s initialiser. Stebe refuses to compile the app if a required service is missing from the live configuration or any preview.

Live services access the operating system through adapters. The [build rejects](https://github.com/joshp123/stebe/blob/main/internal/stebelang/swiftui_guard.go) direct use of `Date.now`, `FileManager.default` and `URLSession.shared` in Swift stores. This prevents an agent from bypassing the clock, storage or network service supplied by a test or preview.

<div class="code-sample">
  <div class="code">
<pre><span class="kw">provide live</span> {
    <span class="ct">seed:</span> defaultFlights;
    Clock.Live;
    Persistence.File;
    FlightFeed.Live;
}
<span class="kw">provide preview</span> {
    <span class="ct">seed:</span> defaultFlights;
    Clock.Fixed(<span class="str">"2026-12-25T11:30:00Z"</span>);
    Persistence.InMemory;
    FlightFeed.Preview;
}</pre>
  </div>
  <p class="caption">The <a href="https://github.com/joshp123/stebe/blob/main/lang/examples/flighty/FlightyApp.stebe">flight app</a> declares <code>needs { Clock, Persistence, FlightFeed }</code>. The same store runs with a fixed clock, in-memory storage and a sample feed in previews.</p>
</div>

Every app must declare at least one preview. The compiler [rejects duplicate IDs and dangling references](https://github.com/joshp123/stebe/blob/main/lang/src/proto_integrity.blood) in the `.textproto` files that supply its sample data.

**Navigation.** A `flow` declares states, typed routes on a native `NavigationStack` and transitions between them. An `event` originates outside the UI. An `action` requires a control in each state where it’s available, so disconnecting the last control for an action breaks compilation.

Stebe compiles each flow into a [typed state machine](https://github.com/joshp123/stebe/blob/main/lang/src/flow_ir.blood) shared by the model checker, Swift generator and storyboard planner. The [model checker](https://github.com/joshp123/stebe/blob/main/lang/src/flow_verify.blood) explores reachable combinations of state, navigation stack, modal and pending request. It rejects dead ends and events that could present a second modal over the first. A route can only recur on the navigation stack if the agent marks it `recursive`.

The checker verifies dismissal by working backwards from every state with no modal. If a reachable sheet has no path to one of those states, compilation fails with the sequence of actions that opened it.

**Time and motion.** Stores own application data, flows control state transitions and SwiftUI animates the result. A `motion` token specifies an animation curve and a mandatory Reduce Motion alternative. It has no completion callback, so an agent can’t make a state change depend on an animation finishing.

An `after` timer belongs to a state and cancels on exit, so it can’t fire after the user leaves the screen. Stebe [rejects](https://github.com/joshp123/stebe/blob/main/lang/src/view_design_check.blood) `.onAppear`, `.onChange` and `.task` in authored views to keep these transitions in the flow.

**Design system.** A `role` combines typography, colour and spacing tokens into a reusable SwiftUI modifier. The [compiler](https://github.com/joshp123/stebe/blob/main/lang/src/design_check.blood) rejects a type scale that makes higher-ranked text smaller, touch target tokens below 44 points and declared colour pairs that fail contrast in light or dark mode.

A `palette` assigns colours and labels to the cases of a Protobuf enum. Stebe requires exhaustive coverage, so adding a flight status without updating the palette fails compilation even if that status never appears in the sample data.

Layout variants must preserve the component’s required slots. Moving a slot into a menu requires an explicit `demote` declaration. This prevents an agent from silently making a primary action harder to reach during a redesign.

## Maturity.

The [prerelease compiler](https://github.com/joshp123/stebe/releases/tag/v0.6.0) targets iOS and requires an Apple silicon Mac with Xcode. Stebe supports a subset of SwiftUI and rejects hand-written SwiftUI and UIKit imports, so adding a native interaction may require a compiler change. Compilation fails if the model checker can’t finish exploring a flow within 4,096 states.

The [build driver](https://github.com/joshp123/stebe/blob/main/internal/stebelang/application.go) caches Swift type checks and compiled bundles. Finer-grained incremental compilation is [planned](https://github.com/joshp123/stebe/blob/main/docs/BACKLOG.md#4-incremental-content-addressed-builds).

The [Reminders, SyncUps and Flighty examples](https://github.com/joshp123/stebe/tree/main/lang/examples) passed their store tests and 20 scripted journeys between them. All five generated Swift state machines agreed with a reference model over 500 steps each.

The flight app’s 20 Swift files compiled independently for the iOS Simulator without a Stebe runtime.

## Agent tooling.

Stebe requires explicit types for parameters, local variables and route payloads. An agent reading a snippet can see those types without a language server.

Braces and semicolons make scope independent of indentation, and trailing commas let an agent add an argument without editing the previous line. Declarations default to private, imports are direct and acyclic, and there are no aliases, re-exports or user macros to complicate text search. The [compiler](https://github.com/joshp123/stebe/blob/main/lang/src/module_check.blood) limits UI modules to 180 lines and rejects trivial forwarding components that spread one change across several files.

`stebe sig` prints qualified signatures, `stebe map` traces controls to actions and `stebe impact` lists callers. The formatter repairs missing semicolons and Swift diagnostics point back to the original Stebe source. `stebe compare` fails if a refactor removes or rewires a control, even when both versions compile.

The default build [renders the generated views](https://github.com/joshp123/stebe/blob/main/lang/src/storyboard_plan.blood) in each preview environment and [fails on truncated labels, overlapping text and undersized controls](https://github.com/joshp123/stebe/blob/main/lang/optical_redline.swift). The compiler derives the list of screens from the flow, so an agent doesn’t have to write a separate preview for each state. The same renders form a [spatial storyboard](https://stebe-demo.jjpcodes.com/) where a developer can compare the loading, success and failure states side by side.

## Design DNA.

**[Protocol Buffers](https://protobuf.dev/overview/).** Stebe [generates Swift structs and enums](https://github.com/joshp123/stebe/blob/main/internal/stebelang/contracts.go) from the same `.proto` schemas it uses to validate `.textproto` sample data. If an agent renames a field and leaves the old name in a preview fixture, the build fails.

**[Blood](https://github.com/anomalyco/blood).** Stebe borrows the syntax for effects and failures from Blood, the language used to write [Stebe’s compiler](https://github.com/joshp123/stebe/blob/main/lang/src/main.blood). A store declares its dependencies with `needs`, the app supplies them with `provide` and each request lists its possible errors in `fails`.

**Armin Ronacher’s essays.** Stebe follows [A Language For Agents](https://lucumr.pocoo.org/2026/2/9/a-language-for-agents/) in favouring familiar syntax, explicit types and direct imports so agents can reason about a change from a few files. [A Language For Nobody](https://lucumr.pocoo.org/2026/12/13/a-language-for-nobody/) asks what happens if the maintainers stop supporting a language. Stebe emits plain SwiftUI, so a team can stop using Stebe and maintain the generated code in Xcode.
