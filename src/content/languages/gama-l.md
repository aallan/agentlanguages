---
name: GAMA-L
camp: verification
spans_camps: [orchestration]
one_liner: "A small typed language for auditable business actions: SQL in, an approved effect out, and a receipt another process verifies offline."
url: https://gamai.io
repo: gamai-io/gama-l
paper: null
author: Renato Šuster
implementation_language: Python
compilation_target: Python (tree-walking interpreter; opt-in bytecode IR)
license: Apache-2.0
maturity: early_implementation
date_appeared: 2026-11
agent_tooling:
  - deterministic replay (`gama-l replay FILE.gm` compares two runs)
  - offline receipt verifier (`gama-l receipt verify LEDGER`)
  - witness countersignature call (`gama-l receipt countersign LEDGER`)
key_idea: |
  Effects are declared and checked, not remembered: `sql.read`, `sql.write`, `ask`, `mail`,
  `hitl` and `proof.*` are part of the type check, so a function that posts has to say so.
  The unit of output is a receipt: `prove` hashes the value into a `prev`-linked chain, and
  `verify` recomputes it. A second process — an auditor who never ran the code — can check the
  ledger with one command, and a witness can countersign the digest. The language is deliberately
  small and the interpreter is the distribution: the claim being tested is that a business action
  is only as trustworthy as the record of it that someone else can check.
history:
  - when: "August 2026"
    what: "First commit: a dataflow prototype and a kiosk installer."
  - when: "November 2026"
    what: "Rewritten as a typed interpreter with effects, an LSP, a formatter and a receipt ledger."
---

GAMA-L is a small, typed, pipe-oriented language with a Python toolchain. A program is one `.gm`
file; `gama-l run invoice.gm` executes it and writes a receipt for every `prove` statement.

The part aimed at agents is the record, not the syntax:

```gama
let rows = sql("select konto, neto from kupdob")
let neto = rows | filter konto == "211008" | sum neto
let pdv  = round(neto * 0.17, 2)

prove invoice.posted = { konto: "211008", neto: neto, pdv: pdv, total: neto + pdv }
verify invoice.posted
```

Three properties are tested rather than asserted:

- **One posting, once.** Running the same program again returns the existing receipt; changing the
  amount makes the second run fail (`prove: duplicate key`), so the same posting cannot be made
  twice with different numbers.
- **Verified elsewhere.** `gama-l receipt verify ledger.jsonl` recomputes every hash, follows the
  `prev` chain and checks any witness signature (Ed25519, pure-Python RFC 8032), exiting 1 on a
  single changed byte. It runs offline and needs no part of this project installed.
- **Deterministic by construction.** The language has no clock and no randomness builtin;
  `gama-l replay FILE.gm` runs a file twice into fresh ledgers and compares the hash sequences.

What it is not: a compiler (it is an interpreter over CPython), a sandbox (effects are checked,
not enforced at the OS level), and not a proof of correctness. A receipt says a value was recorded
and the chain is intact; it does not say the value is true or that the recorder was honest. The
observer problem is stated as open in the README rather than papered over. The project also ships
`gama-os/`, a 93-line provisioner for an already-installed Linux, which its own README calls an
experiment rather than an operating system.

Two things a reviewer usually asks about:

- **Signatures.** Receipts are a SHA-256 hash chain with an optional HMAC; HMAC proves origin only
  among key holders. A witness countersignature over the digest can be attached and is verified
  offline, optionally with ML-DSA-65 next to Ed25519.
- **Size of the implemented subset.** `CONFORMANCE.md` lists what is missing (an `http` stdlib, a
  full `table` type, the intent/lease registry, the IR as default runtime) instead of claiming
  completeness.

Install and one command: `pip install gama-l` then `gama-l play`, which runs a proof and verifies
it in a second process.
