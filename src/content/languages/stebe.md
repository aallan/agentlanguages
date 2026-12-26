---
name: Stebe
camp: verification
spans_camps: [syntactic]
one_liner: "Stebe is a UI language for coding agents with compile-time checks on design and behaviour, native SwiftUI output for iOS and a visual storyboard derived from the same source."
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
  - "stebe build for compiled journeys, native storyboards and layout checks"
key_idea: |
  Stebe moves recurring design review decisions into the language. A designer chooses how a screen moves, but a motion declaration has no way to make saving a record depend on an animation finishing. The compiler checks behaviour independently of animation and derives the app, an agent-readable map and a visual storyboard from the same program.
crossrefs:
  - slug: canlang
    name: Canlang
    camp: syntactic
    relation: "Both give an agent fewer descriptions of an application to keep in sync. Canlang derives browser forms and MCP tools from business operations. Stebe derives native views, a navigation map and a storyboard from UI declarations."
  - slug: omega
    name: Omega
    camp: verification
    relation: "Both ask reachability questions over state machines. Omega asks whether a library call can reach the filesystem through its dependencies. Stebe asks whether a sequence of taps and replies can leave a user with no way back."
---

## The thesis.

Stebe aims to make whole classes of UI mistakes impossible for a coding agent to express. For decisions that belong to the designer, it lets the author specify what must hold across changes. The designer chooses the palette, for instance, and the compiler checks declared colour pairs for contrast in both light and dark appearances.

The project calls this [shifting verification left](https://github.com/joshp123/stebe/blob/main/docs/WHY_STEBE.md). At its earliest, verification comes down to a choice of data type. Consider the three sheets, alert and confirmation dialogue in the Reminders example. Five independent Boolean flags would allow 32 combinations. Only six make sense for this flow, counting the case where nothing is presented. Stebe [generates a single optional Swift enum](https://github.com/joshp123/stebe/blob/main/lang/src/swift_machine_emit.blood) with five cases. The other 26 combinations have no representation.

## What it looks like.

Opening Today in Reminders involves two decisions. The [flow](https://github.com/joshp123/stebe/blob/main/lang/examples/apple_reminders/RemindersFlow.stebe) determines where the tap leads. The [design system](https://github.com/joshp123/stebe/blob/main/lang/examples/apple_reminders/DesignSystem.stebe) determines how the transition feels.

<div class="code-sample">
  <div class="code">
<pre><span class="kw">export motion</span> cardSpring spring(response: <span class="num">0.35</span>, damping: <span class="num">0.82</span>) <span class="ct">reduced:</span> fade(<span class="num">0.18</span>);
<span class="kw">action</span> openToday <span class="kw">from</span> overview { <span class="kw">push</span> todayList <span class="kw">with</span> motion.cardSpring; }</pre>
  </div>
  <p class="caption">Two excerpts from separate modules. Removing the Reduce Motion alternative from the first line produces <code>E_MOTION_MISSING_REDUCED</code>. Removing <code>with motion.cardSpring</code> from the second changes the emitted SwiftUI but leaves the generated Swift state machine byte-for-byte identical.</p>
</div>

The compiler lowers each flow to a [typed intermediate representation](https://github.com/joshp123/stebe/blob/main/lang/src/flow_ir.blood). It carries the push to Today and omits the animation. The SwiftUI generator reads the motion separately. If a delay matters to the behaviour, the author can attach an `after` timer to a state. That timer enters the model and the checker explores what happens when it fires.

## Distinctive moves.

**A redesign has a contract.** The [reminder editor](https://github.com/joshp123/stebe/blob/main/lang/examples/apple_reminders/ReminderInspectorSheet.stebe) declares five required slots. Move the Delete section and the contract still holds. Omit it and the compiler reports the missing `deleteAction` slot. The same principle applies to spacing. Substituting a literal seven points for a named spacing token in the task row produces a diagnostic directing the agent back to the design system.

**Dependencies and failures are part of the interface.** Stebe borrows two ideas from Blood, the language its compiler is written in. A [store](https://github.com/joshp123/stebe/blob/main/lang/examples/apple_reminders/SchemaAndWorld.stebe) declares its dependencies with `needs { Clock, Persistence }`. A request declares its possible errors with `fails`, and the flow must handle each one. The agent writes these contracts alongside the UI in `.stebe` modules. Protocol Buffers define the records. The compiler emits a Swift protocol, including typed throws, that the hand-written Swift business logic must implement.

**A well-typed transition can still strand a user.** The [model checker](https://github.com/joshp123/stebe/blob/main/lang/src/flow_verify.blood) explores combinations of screen state, navigation stack, active modal and pending request. It then works backwards from the initial and terminal states to find a way out of each reachable configuration. Exploration has a 4,096-state limit per flow. An unfinished search fails compilation.

For example, send a successful reload back to the loading screen. The reply consumes the pending request, so the spinner now has nothing to wait for. Stebe reports the sequence that led to the deadlock. In separate edits to the generated Swift, both this change and removing the Delete section passed Swift's type checker. The corresponding Stebe edits each failed before the app ran.

## Maturity.

The [preview release](https://github.com/joshp123/stebe/releases/tag/v0.6.0) emits native SwiftUI with no Stebe runtime dependency. On an Apple silicon Mac with Xcode, the Reminders example builds and runs six scripted journeys without opening a viewer. The build also compares the compiled Swift state machine with a reference model over 500 steps.

The [visual storyboard](https://stebe-demo.jjpcodes.com/) is a second use of the compiler's [model of the app](https://github.com/joshp123/stebe/blob/main/lang/src/storyboard_plan.blood). Reminders supplies a fixed clock and in-memory storage for [two previews](https://github.com/joshp123/stebe/blob/main/lang/examples/apple_reminders/RemindersApp.stebe). The Today tile and the list it opens draw on the same records. In the populated preview the tile reads three and the list shows those three reminders. In the empty preview the count falls to zero and the list shows its empty state. The build renders 14 screens in each preview and checks the resulting 28 frames for problems such as clipped text and undersized tap targets.

## Agent tooling.

The [design notes](https://github.com/joshp123/stebe/blob/main/docs/WHY_STEBE.md) credit Armin Ronacher's work on how agents navigate code without a language server. UI modules are capped at 180 lines. `stebe sig` lists signatures and `stebe map` traces controls to actions.

Before changing the shared reminder editor, an agent can ask `stebe impact` about the Reminder record and see seven places that open that editor. After the change, `stebe compare` can flag a rewired button even when both versions compile. The developer can review the affected screens side by side without asking the agent to draw or update a separate diagram.
