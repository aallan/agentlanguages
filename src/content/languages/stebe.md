---
name: Stebe
camp: verification
spans_camps: [syntactic]
one_liner: "Stebe lets coding agents write iOS interfaces with compiler-checked layout and navigation contracts, generating native SwiftUI and a storyboard from the same source."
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
  - "stebe sig and map for searchable declarations and control bindings"
  - "stebe impact for callers and entry points to shared editors"
  - "stebe check for diagnostics, suggested fixes and counterexample traces"
  - "stebe compare for structural changes between two versions"
  - "stebe build for compiled journeys, native storyboards and layout checks"
key_idea: |
  An agent can rewrite a screen in one edit. Reviewing it can mean tracking down every place that opens it and trying every state in which a control might disappear. Stebe makes component contracts and navigation part of the language, so the compiler can check a change across the app and derive both a map for the agent and a storyboard for the developer.
crossrefs:
  - slug: hale
    name: Hale
    camp: verification
    relation: "Both check paths through an assembled program. Hale can show how a message reaches a forbidden subscriber. Stebe can show the sequence of taps that opens a sheet with no declared way out."
  - slug: sigil
    name: Sigil
    camp: verification
    relation: "Both give the person reviewing an agent’s work a compiler-generated view of it. Sigil renders a module’s contracts as a specification. Stebe renders the native screens with sample data and gives the agent a map of the connections between them."
  - slug: canlang
    name: Canlang
    camp: syntactic
    relation: "Canlang derives a browser form and an MCP tool from one business operation. Stebe lets the author design the form, declare which parts a redesign must retain and bind its controls to operations implemented in Swift."
---

## The thesis.

In Stebe’s [Reminders example](https://github.com/joshp123/stebe/tree/main/lang/examples/apple_reminders), seven places open the same editor. Suppose a coding agent tidies up the form and moves Delete Reminder inside the block that shows the date picker. Open a reminder with a due date and the button is there. Switch off Date and it disappears.

Swift’s type checker accepted that edit in the generated SwiftUI. Both layouts are valid views. The missing information is a design decision. The date picker may come and go, while the editor must always make room for Delete.

Stebe treats that gap as a [language design problem](https://github.com/joshp123/stebe/blob/main/AGENTS.md). Before writing a UI test for an undated reminder, ask what would let the compiler catch the whole class of mistakes. Here the answer is a required slot. Declare it once and the compiler checks its placement every time an agent rewrites the form.

## What it looks like.

In a `.stebe` module, the [sheet declaration](https://github.com/joshp123/stebe/blob/main/lang/examples/apple_reminders/ReminderInspectorSheet.stebe) says what the caller must supply and what the layout must contain.

<div class="code-sample">
  <div class="code">
<pre><span class="kw">export sheet</span> <span class="ty">ReminderInspectorSheet</span>(
    draft: <span class="ty">Reminder</span>,
    lists: [<span class="ty">ReminderList</span>],
    onSave: <span class="kw">effect</span>(<span class="ty">Reminder</span>),
    onDelete: <span class="kw">effect</span>(<span class="ty">String</span>),
) <span class="ct">requires</span> {
    <span class="kw">slot</span> titleFields;
    <span class="kw">slot</span> scheduleFields;
    <span class="kw">slot</span> detailFields;
    <span class="kw">slot</span> <span class="sl">deleteAction</span>;
    <span class="kw">slot</span> toolbarActions;
}</pre>
  </div>
  <p class="caption">The sheet’s signature, with the body omitted. Saving takes the edited record. Deleting takes its identifier. The contract leaves the order of the five slots to the author.</p>
</div>

Move the Delete section above the detail fields and the program still checks. Move it inside `when(edited.hasDueDate)` and the [checker](https://github.com/joshp123/stebe/blob/main/lang/src/design_check.blood) points back to the declaration.

<div class="code-sample">
  <div class="code">
<pre>ReminderInspectorSheet.stebe:15:10: <span class="ct">error[E_MISSING_SLOT]</span>:
component 'ReminderInspectorSheet' declares required slot
'deleteAction' but does not place it unconditionally</pre>
  </div>
  <p class="caption">Diagnostic with line breaks added. The checker walks the view tree and skips conditional branches when collecting unconditional placements. It needs no test fixture for an undated reminder.</p>
</div>

## Distinctive moves.

The slot check is local to one view. To check whether users can get back out of the editor, Stebe also models how they got in.

The [flow](https://github.com/joshp123/stebe/blob/main/lang/examples/apple_reminders/RemindersFlow.stebe) brings all seven entry points together in one declaration.

<div class="code-sample">
  <div class="code">
<pre><span class="kw">action</span> openInspector(reminder: <span class="ty">Reminder</span>)
    <span class="kw">from</span> overview, todayList, scheduledList, allList,
         flaggedList, completedList, customList
    <span class="kw">sample:</span> store.sampleReminder {
    <span class="kw">present</span> <span class="ty">ReminderInspectorSheet</span>(
        draft: store.prepareEditDraft(reminder),
        lists: store.lists,
        onSave: store.updateReminder,
        onDelete: store.deleteReminder,
    );
}</pre>
  </div>
  <p class="caption">Reflowed from the example. At run time the caller supplies the reminder the user selected. At build time <code>sample:</code> gives the compiler a record with which to open the very same editor.</p>
</div>

The sheet knows how to collect edits. The [store contract](https://github.com/joshp123/stebe/blob/main/lang/examples/apple_reminders/SchemaAndWorld.stebe) says which operations it can request. Taking a cue from Blood, the language Stebe’s compiler is written in, the store declares its dependencies with `needs { Clock, Persistence }`. The [Swift implementation](https://github.com/joshp123/stebe/blob/main/lang/examples/apple_reminders/RemindersStore.swift) removes the record and handles persistence.

The compiler lowers the flow to a [typed state machine](https://github.com/joshp123/stebe/blob/main/lang/src/flow_ir.blood). In the generated Swift, three sheets, an alert and a confirmation dialogue are cases of one enum. A single optional value holds the active case. Two sheets cannot be active at once in this model.

A Swift programmer could write the same enum. The extra information in a Stebe flow is the set of permitted transitions between states. The [model checker](https://github.com/joshp123/stebe/blob/main/lang/src/flow_verify.blood) first explores reachable combinations of phase, navigation stack, active presentation and pending request. Starting from every state with no modal, it then follows the edges in reverse. Any open sheet it cannot reach has no dismissal path in the model.

Removing the editor’s last declared dismissal produced `E_MODAL_TRAP` and a trace the agent could follow from the start of the app, `overview -> tap openInspector`.

## Maturity.

The [preview compiler](https://github.com/joshp123/stebe/releases/tag/v0.6.0) emits native SwiftUI with no Stebe runtime dependency. An Apple silicon Mac with Xcode can build the app and run its scripted journeys without the viewer.

One more edit shows the limit of a slot contract. Keep the Delete button and its label, but change its action from `onDelete(edited.id), dismiss` to `dismiss`. Tapping the button now closes the editor and leaves the reminder in the list.

That change passed `stebe check` and all six [Reminders journeys](https://github.com/joshp123/stebe/blob/main/lang/examples/apple_reminders/RemindersApp.stebe). The journey that opens the editor dismisses it without tapping Delete. Comparing the two versions with [stebe compare](https://github.com/joshp123/stebe/blob/main/lang/src/graph_diff.blood) caught the missing call. The slot contract requires a place in the layout. Comparing the bindings tells the agent which operation the button used to invoke.

## Agent tooling.

Before editing, an agent can ask `stebe impact` about the Reminder record. It lists the editor’s seven entry points, from search results through to a custom list, with the callbacks each supplies. An agent working on one file can find the other screens affected by its edit without tracing the callbacks by hand.

The developer gets a [storyboard](https://stebe-demo.jjpcodes.com/) from the same source. The build [derives the screens](https://github.com/joshp123/stebe/blob/main/lang/src/storyboard_plan.blood) from the flow and renders the generated views with a fixed clock and in-memory storage. Reminders declares a populated preview and an empty one, with 14 screens apiece. In the first, `store.sampleReminder` supplies an existing reminder with a due date. In the second it supplies a blank draft. The designer can see the editor with Date on and off, side by side, and judge how close Delete sits to the controls people use every day.
