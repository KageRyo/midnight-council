# Design

This file describes the look and behaviour of the Midnight Council web client: color, type, spacing, components, motion, and accessibility. Read it before changing anything in `internal/webui/static/`. For how the client works, see [`docs/web-client.md`](docs/web-client.md). For server structure, see [`docs/architecture.md`](docs/architecture.md).

The visual identity is reserved by [`TRADEMARKS.md`](TRADEMARKS.md). The Apache-2.0 license covers the code, not the brand. A fork should choose its own name, logo, and look.

## Principles

1. **One question at a time.** The phase card sits in the middle and tells the player what is happening and what they can do now. Everything else supports it.
2. **Never leak a secret.** Show a role, an investigation result, or a target only when the server has sent it to this player. Do not hint at hidden information through color, order, or a disabled control.
3. **Say it in words.** Color and symbols support a text label. They never replace it.
4. **Quiet night, one light.** The page is dark and calm. Gold marks the main action and the current focus, so use it sparingly.

## Cover and layout

The join screen pairs the illustrated council with a short admission form.
On wide displays the cover occupies 59% of the canvas. Below 761 CSS pixels
the cover sits above the form. An invitation skips the large cover on phones
so a guest can join with a nickname. Keep the help button available on both paths.

The illustration in `internal/webui/static/council.webp` was generated for
Midnight Council with OpenAI image generation and encoded as WebP. The
moon mark, mask, die, and book are inline SVG. There is no external image
request, WebGL context, or animation loop. Keep the illustrated scene
independent of roles, teams, and player count.

The room changes layout with the available width.

| Width | Layout |
| --- | --- |
| Above 920px | Private identity and roster on the left, current action and log in the middle, public chat on the right |
| 761–920px | Roster next to the action, chat below |
| Up to 760px | Current action first, then identity, players, chat and log. Sticky shortcuts keep the phase timer in view |

Use the settings dialog for presets, room administration, and rematches.
Close dialogs when the phase changes so a player can act. Never turn a
read-only spectator into a player through a display setting.

## Palette and type

| Token | Hex | Purpose |
| --- | --- | --- |
| Ink | #0b1b1e | Page |
| Deep ink | #071416 | Fields |
| Paper | #f9ebce | Body and headings |
| Brass | #efbc6c | Actions, focus and phase |
| Muted | #b3c4c1 | Hints, times and status |
| Green | #91d9b6 | Ready and connected |
| Red | #ffa798 | Elimination, errors and destructive actions |

Traditional Chinese titles use Songti TC, Noto Serif CJK TC or PMingLiU.
Controls and body copy prefer PingFang TC, Noto Sans CJK TC or Microsoft
JhengHei. Georgia is used for the English name. Fonts come from the device.
Use tabular numbers for countdowns and room limits.

## Interaction and accessibility

- Write short Traditional Chinese instructions that tell the player what to
  do. Avoid repeating a translated English heading above each section.
- Keep button targets at least 44px tall. Keep text entry at 16px or more.
  Give native controls a visible label, focus outline and keyboard path.
- Mark ornamental symbols as decorative. Always include a text description
  of the current role, life state, readiness and outcome.
- Keep normal text at 4.5:1 contrast or better. Check the longest room ID,
  nicknames and settings at 320px and in landscape.
- Honor reduced motion. Only dialog entry and explicit button feedback use
  transitions. Do not rely on motion to announce a phase change.
- Render player content with text nodes. Use CSS classes under the existing
  same-origin content security policy. Never put seat credentials in an
  invite, a screenshot, or a URL shared with another player.
