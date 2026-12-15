# Figma parity

How the Figma kit stays in step with the code (PRD FR-THEME-9, TDD §6 and §28). The kit itself lives in Figma and is owned by design; this folder holds what the repository provides for it.

## What the repository provides

| What | Where | Kept current by |
| --- | --- | --- |
| Figma variables: Primitives, Semantic, Theme (light, dark, high-contrast modes) and Density (three modes) collections, with aliases, scopes and `codeSyntax` (`var(--ui-…)`) | `@heliumui/tokens/figma-variables.json` (`packages/tokens/dist/`) | `pnpm build` of `@heliumui/tokens`, from the same DTCG sources as the CSS |
| Parity checklist: per element, the variant, boolean and text properties, slots, parts and states the Figma component needs | [parity.md](./parity.md) | `pnpm --filter docs compliance`, from the Custom Elements Manifest; `pnpm lint` fails when it is out of date |
| Token reference | Storybook, Foundations / Tokens | The docs build |

Composite tokens (typography, shadows, easing curves) are Figma **styles**, not variables, so `figma-variables.json` leaves them out; designers create them by hand from the Foundations / Tokens page.

## Syncing variables

1. Build the tokens: `pnpm --filter @heliumui/tokens build`.
2. Import `packages/tokens/dist/figma-variables.json` into the kit's file. Its collections follow the shape of Figma's Variables REST API (`POST /v1/files/:key/variables`), so a small script or a variables-import plugin can apply it. No import script is in the repository yet, because it needs a Figma file key and an access token.
3. Check that the modes are named as in the file (`Light`, `Dark`, `High contrast`; `Compact`, `Comfortable`, `Spacious`) so the components' mode switches keep working.

## Checking a component

When a component changes, its section in [parity.md](./parity.md) changes in the same pull request (the lint check makes sure of that). The pull request's reviewer from design copies the section into the kit's review and ticks it there:

- the Figma component set exists under the tag name,
- its properties match the variant, boolean and text properties listed,
- every value is bound to a heliumui variable or style,
- it is checked in the three themes, the three densities and RTL,
- design signs off (PRD Definition of Done: "Design sign-off (matches Figma)").

## Left for people

- Building and maintaining the Figma kit, and the first variables import into it.
- A variables import script or plugin set-up, once the file key and an access token (stored as a CI secret) exist.
- Linking Figma frames from Storybook stories (the PRD's Designs addon, P1), once the kit has stable frame URLs.
