# Specs — Format and conventions

Every non-trivial feature gets a `.md` file in this folder **before** being implemented.

## Spec structure

```
# Spec — <feature name>

## Context
What it is, why we're doing it, what problem it solves.

## Research / Approaches       ← optional, only when there are real trade-offs
Comparison of options with pros, cons, and final recommendation.

## <Free technical sections>
File architecture, types, queries, API contracts, diagrams —
whatever is needed so the implementer doesn't have to guess anything.

## Decisions made
Table with non-obvious decisions: | Question | Decision | Rationale |

## Implementation to-dos
Granular, actionable checklist. Each item = one concrete thing to do.
```

## Rules

- **Write before implementing.** The spec is the contract; the code is the consequence.
- **Technical sections are free-form** — add what's useful (schema, props, queries, ASCII diagrams). Remove what isn't.
- **Research is optional** — include it only when the approach choice is not obvious.
- **To-dos must be granular** — each item must be executable without opening the spec.
- **Decisions made record the why**, not the what — the what is already in the code.
- Specs are not final docs; they can and should be updated as implementation reveals new trade-offs.
