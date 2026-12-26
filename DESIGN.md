# Design

This file describes the look and behaviour of the Midnight Council web client: color, type, spacing, components, motion, and accessibility. Read it before changing anything in `internal/webui/static/`. For how the client works, see [`docs/web-client.md`](docs/web-client.md). For server structure, see [`docs/architecture.md`](docs/architecture.md).

Each section says what the code does **today** and gives the **rule** for new work. Where the two differ, the difference is listed under [Known gaps](#known-gaps). The rules do not ask you to restyle existing screens as a side effect of other work.

The visual identity is reserved by [`TRADEMARKS.md`](TRADEMARKS.md). The Apache-2.0 license covers the code, not the brand. A fork should choose its own name, logo, and look.

## Principles

1. **One question at a time.** The phase card sits in the middle and tells the player what is happening and what they can do now. Everything else supports it.
2. **Never leak a secret.** Show a role, an investigation result, or a target only when the server has sent it to this player. Do not hint at hidden information through color, order, or a disabled control.
3. **Say it in words.** Color and symbols support a text label. They never replace it.
4. **Quiet night, one light.** The page is dark and calm. Gold marks the main action and the current focus, so use it sparingly.

## Color

**Today.** The client is dark only (`color-scheme: dark`). The tokens are in `:root` in `internal/webui/static/app.css`. Contrast is measured against the page background `--bg` and against a panel, taken as `#13192b`.

| Token | Value | Use | On `--bg` | On a panel |
| --- | --- | --- | --- | --- |
| `--bg` | `#080b14` | Page background | | |
| `--bg-deep` | `#05070d` | Bottom of the page gradient | | |
| `--text` | `#f1f3f9` | Main text | 17.7:1 | 15.8:1 |
| `--muted` | `#929bb2` | Secondary text | 7.1:1 | 6.3:1 |
| `--faint` | `#687188` | Hints, timestamps, room-bar labels, player status text | 4.0:1 | 3.6:1 |
| `--gold` | `#e8bb68` | Main accent, eyebrows, text buttons, away status | 11.0:1 | 9.8:1 |
| `--gold-bright` | `#ffd98f` | Focus outline, countdown, shooter | | |
| `--blue` | `#74a7df` | Council side. A tint of it colors secondary buttons | 7.8:1 | 6.9:1 |
| `--green` | `#63c39c` | Connected, live chat, "not the killer" result | 9.2:1 | 8.2:1 |
| `--red` | `#e57878` | Killer side, "killer" result | 6.8:1 | 6.1:1 |
| `--line`, `--line-bright` | translucent blue-grey | Borders and dividers | | |

`--panel`, `--panel-strong`, and `--violet` are defined but not used.

**Rules**

- Use a token. If no token fits, add one with a clear name instead of writing a new hex value in a rule.
- Gold is the only main accent. Use one gold button per group of actions.
- Use green and red for a state or a result, not for decoration.
- Do not use `--faint` for text a player needs. It is below 4.5:1. Use `--muted`.
- There is no light theme. Do not add one piece by piece.

## Type

**Today.** Body text asks for Inter, then the system sans-serif font. Headings ask for Georgia, then Times New Roman. **No font files are bundled**, so each player sees whichever of these their device has. Only the join-page title and the phase title name a Chinese serif (`Noto Serif TC`). Other Georgia headings let the browser choose the Chinese font. The countdown uses a monospace font with equal-width digits.

**Rules**

- Georgia is for titles. Use the sans-serif font for controls, chat, and rules.
- Check every heading with Chinese text. That is what players read, and Georgia has no Chinese characters.
- Keep text a player must read at `0.75rem` or larger. Reuse a size already in the same card before adding another.
- The content security policy only allows files from the same origin, so a web font would have to be embedded in the binary.
- Interface text is Traditional Chinese (Taiwan). Write short, natural sentences with full-width punctuation.

### Eyebrow and heading

Most cards open with a small English line in gold capitals (`.eyebrow`) above a Chinese heading, for example `YOUR IDENTITY` above 你的身分. The English line is decoration. A player who cannot read it must lose nothing, so put all meaning in the Chinese heading. The seat list, the spectator list, and small subsections have no eyebrow.

## Layout and spacing

- The game view has three columns: identity, players, and rules on the left, the phase card and chat in the middle, and the log and win conditions on the right.
- At 1120px and below, the right column moves underneath. At 820px and below, there is one main column, and the room bar keeps only the countdown. At 560px and below, spacing gets tighter. The smallest supported width is 320px.
- Panels use `--radius` (18px). Buttons, inputs, and inner boxes use 10px. Chips and badges are fully rounded.
- There is no spacing scale today. Gaps run from 5px to 24px. For new work, copy the gap of the nearest similar component.

## Components

| Component | Class | Use |
| --- | --- | --- |
| Panel | `.panel` | Every card |
| Main button | `.primary-button` | The action that moves the game on: join, start, submit a target, vote. Dark text on gold, 48px tall |
| Second button | `.secondary-button` | Ready, save the rules, lock the room. Blue tint, 44px tall |
| Quiet button | `.ghost-button` | Leave, skip a night action, small room controls. No fill, 40px tall |
| Danger button | `.danger-button` | Shoot, or end the room's game and return to waiting. Red, 40px tall |
| Text button | `.text-button` | Copy the invitation link |
| Badge | `.badge`, `.count-badge`, `.live-badge` | A short state or number, always with text |
| Role symbol | `.role-sigil[data-role]` | Killer red, detective blue, doctor green, escort purple, shooter gold |
| Phase art | `.phase-art[data-phase]` | Background mood only. Hidden from screen readers |
| Message | `.toast`, `.toast.error` | Short feedback and server errors, in Chinese |

**Rules**

- A new role needs a Chinese name, a symbol, a one-sentence description, and a color that differs from the other five. Add them together in `internal/webui/static/app.js` and `app.css`.
- A new phase needs a Chinese label, title, and description, an English eyebrow, and a symbol, in the same `phases` table as the others.
- Insert player names and chat as text, never as HTML.
- Inline styles are blocked by the content security policy. Use a class or a `data-` attribute.

## Motion

**Today.** Color and border changes take 150–160ms, and buttons rise 1px on hover. There are no looping animations. When the player asks for reduced motion, transitions are cut to almost nothing.

**Rule.** Motion may confirm an action. It must not carry information, delay a control, or distract during discussion. Any new animation has to stop under `prefers-reduced-motion`.

## Accessibility

[`docs/web-client.md`](docs/web-client.md#accessibility-and-responsive-layout) describes the current behaviour. When you change the interface, keep these true:

- Life, connection, readiness, phase, and result are always written in words, such as 存活, 已出局, 已斷線, and 暫離.
- Every control is a native button, input, or select, has a label, and shows the 2px focus outline.
- Decorative symbols have `aria-hidden="true"`.
- Normal text has at least 4.5:1 contrast. Large text and control borders that carry meaning have at least 3:1.
- New touch targets are at least 44px tall where there is room, and never below 24px.

## Known gaps

These are true today. Fix them in their own change, not as part of something else.

- **Colors outside the tokens.** The stylesheet has 33 different hex values outside `:root`, and many one-off `rgba()` values.
- **Too many text sizes.** There are 35 different `font-size` values. Much of the small text is between `0.58rem` and `0.78rem`. The chat timestamp is the smallest, at `0.58rem` (about 9px).
- **Low contrast.** `--faint` is used for small text at 3.6:1 on panels, including each player's status. Eliminated players are also faded to 48% opacity, which lowers it further.
- **Small targets.** The button that removes a player is 28px square.
- **Room bar between about 821px and 1000px.** The leave button and the room name can wrap onto two lines.
- **Unlabelled symbols.** The two symbols in the win-conditions card lack `aria-hidden`.
- **One symbol, three meanings.** ✦ stands for the shooter, the council side, and the finished phase.
- **Theme color.** The browser theme color is `#090d1a`, not `--bg`.

## Open questions

- Should fonts be bundled so that every player sees the same type, or is the system fallback good enough?
- Should the English eyebrows stay if the interface is translated into other languages?
