# Dark mode

Drawing Book has two color themes, Light and Dark. A person switches between them with the **Appearance** switch in the account menu (the row is titled **Appearance**, with a line under it that says Light or Dark), or with a `ThemeSwitch` placed anywhere else. Nothing saved means Light.

## Usage

Components never check the theme: they use color tokens, and each token has a light and a dark value. An app calls `initTheme()` once at startup and adds the short script below to the page, so the theme is set before the first paint.

### When to use

- Use the color tokens (`ink`, `muted`, `surface`, `canvas`, `accent`, `ok`, `warn`, `bad` and the rest) for every color in the app, so both themes work.
- Use the tokens for the special cases (`on-primary`, `on-accent`, `on-fixed`, `inverse`, `console`) where a plain token would break in one theme.
- Use a fixed color only for colors that come from data, such as a series or record color chosen by a person.

### Do

- Check every new screen in both themes.
- Mix text in a data color toward the page text with `--data-ink-mix`, and use `text-on-fixed` for text on a data color.
- Give every raised surface a visible edge as well as a shadow.
- Pair status colors with an icon or words.

### Don't

- Don't write raw hex values or Tailwind palette colors such as `bg-white` or `text-gray-500` in a component.
- Don't check the theme in a component to pick a color; add or use a token.
- Don't use the primary fill for a selected tab or segment; use `selected` and `on-selected`.
- Don't use `text-faint` for text that has to be read.

## How it works

- The theme is the `data-theme` attribute on `<html>`: `light` or `dark`.
- All colors are tokens in `src/styles/tokens.css`. The `@theme` blocks hold the light values. One block, `:root[data-theme="dark"]`, overrides the same names with dark values. A component never checks the theme; it uses the token.
- `src/lib/theme.ts` holds the choice: `initTheme()` applies it and follows a change made in another tab, `setTheme(theme)` changes and saves it, `useTheme()` gives components `{ theme, setTheme }`, and `storedTheme()` reads it. It is kept in this browser (`localStorage`, key `drawingbook-theme`, exported as `THEME_KEY`); a stored `system` is read as the device setting.
- A short script in the page sets the theme before the first paint, so a dark page never flashes white. It repeats the rules of `theme.ts`, and its canvas colors match `THEME_COLOR` (`#F1F1F2` light, `#131316` dark):

  ```html
  <meta name="theme-color" content="#F1F1F2">
  <script>
    (function () {
      var t = 'light'
      try {
        var v = localStorage.getItem('drawingbook-theme')
        if (v === 'dark') t = 'dark'
        else if (v === 'system' && matchMedia('(prefers-color-scheme: dark)').matches) t = 'dark'
      } catch (e) {}
      var root = document.documentElement
      root.dataset.theme = t
      root.style.colorScheme = t
      document.querySelector('meta[name="theme-color"]').setAttribute('content', t === 'dark' ? '#131316' : '#F1F1F2')
    })()
  </script>
  ```

- `color-scheme` is set on `<html>`, so scrollbars, form controls and the autofill color follow the theme. The browser-bar color (`theme-color`) is the canvas color of the theme.
- If the browser blocks storage, the choice lasts until the page is closed.

## The switch control

`ThemeSwitch` (`src/components/ThemeSwitch.tsx`), styled by `.theme-switch` in `base.css`. A pill (48 by 26 px, a `role="switch"` button named "Appearance: dark mode") with a 20 px thumb. In Light the thumb is a sun with eight rays over a pale sky with clouds. Pressing it slides the thumb across with a small overshoot, folds the rays away, shows craters to make a moon, drops the clouds and brings in a night sky with twinkling stars. Pressing it also plays the page reveal from the thumb (below). The artwork keeps fixed colors so it reads the same in both themes. Space or Enter switches it, it has a visible focus ring, and under reduced motion every change is instant and the stars hold still.

### When to use

- Use `ThemeSwitch` where a person changes the theme: the account menu already has it in its **Appearance** row.
- Place another `ThemeSwitch` only on a page without the account menu, such as a sign-in page or a settings page.
- Use `setTheme` from `useTheme()` instead when the theme is changed by another control, such as a settings form.

### Do

- Put it next to a visible label, such as **Appearance**, with a line that says Light or Dark.
- Call `initTheme()` once at startup, so the switch follows a change made in another tab.
- Keep its fixed artwork colors; they read the same in both themes.

### Don't

- Don't show more than one theme switch on the same screen.
- Don't restyle the switch with token colors; the sun and moon artwork uses fixed colors on purpose.
- Don't add a System option next to it; the choice is Light or Dark.

## The switch

`setTheme` uses the View Transitions API (`document.startViewTransition`): the browser keeps one picture of the old page, the new theme is drawn underneath at once, and a circle (`clip-path`) of the new page opens from the pressed point in 700ms. Nothing is animated element by element, so the change stays smooth on a page with hundreds of elements. Browser support: Chrome and Edge 111 or later, Safari 18, Firefox 144 or later; elsewhere the change is instant. Sources: [MDN View Transition API](https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API), [Chrome: same-document view transitions](https://developer.chrome.com/docs/web-platform/view-transitions/same-document).

## Choices

| Choice | Decision |
|---|---|
| Default | Light. There is no System option; the choice is Light or Dark. |
| Saved | In this browser only. |
| Palette | Neutral grays with one indigo accent in both themes, with a soft glow at the top of every page (see Background glow). |
| Switching | A circular reveal from where the person pressed (700 ms). Instant under reduced motion, in a browser without view transitions, on page load, and when the choice changes in another tab. |

## Colors

Where an accent or status color failed contrast as text, it is darkened (light) or lightened (dark) a step and the hue is kept.

| Role | Light | Dark |
|---|---|---|
| Canvas (page) | `#F1F1F2` | `#131316` |
| Panel (inset) | `#F7F7F7` | `#19191C` |
| Surface (cards) | `#FFFFFF` | `#1E1E20` (raised and tonal: `#2C2C2E`) |
| Ink | `#131316` | `#ECECEF` |
| Muted / subtle | `#545459` / `#6B6B74` | `#BABAC1` / `#ADADB5` |
| Edges (`line`) | `#EBEBEC` | `#2E2E31` |
| Primary button | `#131316` fill, `#F7F7F7` text | `#E2E2E6` fill, `#131316` text |
| Selected tab or segment | `#131316` fill, `#F7F7F7` text | `#3A3A40` fill, `#ECECEF` text (a raised gray, so it does not sit next to the primary button as a second white pill) |
| Solid danger button | `#A03A1B` fill | `#C4452E` fill, white text |
| Accent | `#6040E0`, strong `#5631ED` | `#A594FE`, strong `#BCAEFE` |
| Accent tint and its text | `#EAE5FF`, `#231268` | `#2A2062`, `#D5CCFF` |
| Success text / tint | `#11743A` / `#DCF9E6` | `#58E487` / `#0A3519` |
| Warning text / tint | `#B15108` / `#FFF8EB` (amber) | `#DCA55A` / `#221D16` (amber) |
| Error text / tint | `#A03A1B` / `#F9DBD2` | `#F09275` / `#57200F` |

Error is an orange-red; warning is amber. The accent holds 4.5:1 on its own hover tint in both themes (4.66:1 light, 4.78:1 dark).

## Comfort review

The dark theme was reviewed for readability, glare and eye strain, with the colors measured in APCA (a contrast model that handles dark backgrounds better than the WCAG ratio).

What the evidence supports: body text near APCA 90 to 95, not higher (very bright text on a very dark page is more tiring); secondary text near 60 or more (small text needs it); dividers and focus rings visible but quiet. What it does not support: a claim that dark mode is easier on the eyes in general. The advantage of light text on a dark page is not shown for normal vision, so Light stays available.

Measured: text `#ECECEF` scores 94 on cards and 95 on the page; muted 64; subtle 56; faint (placeholders, disabled) 28.

What the dark theme does as a result:
- Selected tabs and segments are a raised gray, not near-white.
- A disabled button is a quiet gray block with dim text, not the bright fill at half strength.
- The solid danger button is a deeper red.
- Avatar colors are calm: a deep tint with the light step of the same hue.
- Fills that come from data are toned down (`.data-fill`: 75% saturation, 82% brightness).
- Menus, dialogs, pickers and popovers have a brighter edge (white at about 14%), and the command palette's selected row is clear.
- The page glow is dimmer (purple 30%, blue 14%) so gray text over it keeps its contrast.
- Scrollbars are slim and dim, with no arrow buttons.
- Form fields have a visible edge and a darker well (`field`, `field-bg`, `field-hover`), so a field reads as a field inside a card or dialog. Checkboxes and radios are drawn controls with a visible edge (`field-strong`) and a drawn tick, in both themes.
- The tooltip is a raised gray (`tooltip`), not a white pill; toasts are raised with an edge (`toast`, `toast-line`), and their close button sits inside at the top right.
- The progress track is a neutral gray-indigo (`#303043`), so an empty bar does not look filled.
- The date picker's weekend cells are neutral in dark (a red tint read as an error).
- The primary button is a touch softer (`#E2E2E6`); `inverse` (the progress marker, tooltips in light) follows it.
- A bare HTTP error ("Bad Request") in `ErrorText` is replaced by a plain sentence.

## Background glow

Both themes have the same soft wash at the top of every page: two radial gradients on `body`, a purple one in the middle and a blue one at the left (`--glow-a`, `--glow-b`). The wash fades into the canvas within about 350 px and is fixed to the window, so it stays while the page scrolls.

| | Light | Dark |
|---|---|---|
| `--glow-a` | purple `#6D49FD` at 12% | the same purple at 30% |
| `--glow-b` | blue `#45A4F7` at 10% | the same blue at 14% |

It is dim on purpose so that gray text on it keeps its contrast.

The glow is the default page background. `AppShell`'s `background` can replace it with a plain canvas, a single band, dots or a grid (see App shell, Background).

Elevation follows the rule that a higher layer is lighter: canvas, panel, surface, then raised. In dark, shadows are replaced by a faint light edge (white at 6 to 14%) plus a deeper drop shadow.

## Tokens for the cases a theme would otherwise break

| Token | Use |
|---|---|
| `on-primary` | Text on the primary button. |
| `selected`, `on-selected` | The selected tab or segment and its text. |
| `on-accent` | Text on a solid accent, ok or bad fill. In dark it is dark, because the fills are light. |
| `bad-solid`, `on-bad-solid` | The solid danger button. |
| `on-fixed`, `on-fixed-muted` | Text on a color that does not change: a color from the data, a dark panel. |
| `inverse`, `on-inverse` | The progress marker and other marks that must stand out on either theme. |
| `tooltip`, `on-tooltip` | Tooltips. |
| `console`, `on-console`, `on-console-muted` | A code block that stays dark in both themes. |
| `scrim` | The backdrop behind dialogs and side panels (used as `bg-scrim/30`). |
| `hairline` | A faint edge on floating surfaces. |
| `skeleton`, `skeleton-shine` | Loading placeholders. |
| `field`, `field-bg`, `field-hover`, `field-strong` | Form fields and checkboxes. |
| `toast`, `toast-line` | Toasts. |
| `chart-axis`, `chart-label`, `chart-neutral` | Chart text and the color of a series with none of its own. |
| `avatar-1` to `avatar-7` (`-bg`, `-fg`) | Initials circles. |

Tokens used only from script strings and plain CSS (`chart-*`, `avatar-*`, `toast*`) are in the `@theme static` block, so Tailwind keeps them in the build.

## Colors that come from data

Series and record colors chosen by people (for example with `ColorInput`) do not change with the theme. Marks, dots and bars use them as they are; a fill can take `.data-fill` to be toned down in dark. Text in a data color should be mixed toward the page text with `--data-ink-mix` (100% in light, 55% in dark), for example `color-mix(in srgb, <color> var(--data-ink-mix), var(--color-ink))`, so a dark color stays readable. Text on a data color is `text-on-fixed`.

## Charts

The dark chart colors are mid-tone: lightness between 0.48 and 0.67 (OKLCH), at least 4.6:1 on the dark card. Slot 1 is the accent purple in both themes. Both sets passed the palette validator (lightness band, chroma, color-blind separation, normal-vision separation). The light set keeps a known warning: aqua, yellow and magenta are under 3:1 on white, so a legend or direct labels is always required.

| Slot | Light | Dark |
|---|---|---|
| 1 | `#6444E4` | `#8972FE` |
| 2 | `#EB6834` | `#EA630C` |
| 3 | `#1BAF7A` | `#15AC7D` |
| 4 | `#EDA100` | `#BB8D0C` |
| 5 | `#E87BA4` | `#E9548D` |
| 6 | `#008300` | `#11A22F` |

## Checks

Every light token has a dark value. Every text and fill pair of the tokens was checked for contrast in both themes: 4.5:1 for text, 7:1 for the primary, inverse and ink pairs.

## Accessibility

- Text 4.5:1 or more, in both themes. Focus rings, selected states and chart marks 3:1 or more.
- Windows high-contrast mode removes shadows. Every raised surface also has a visible edge.
- Color is never the only cue: status colors come with an icon or words.
- The choice is a switch, not a promise about eyes: light mode usually reads better for people with normal vision, and dark mode is offered as a choice.

## Known gaps

- `text-faint` (disabled and placeholder text) is about 2.5:1. It is for disabled controls and decoration only.
- Thin separators drawn in the `line` color between empty values are decorative.
- A very dark data color as a mark on the dark card can fall under 3:1. Put the name beside the mark.

## Sources

- Radix Colors (dark scales): https://www.radix-ui.com/colors
- shadcn/ui theming: https://ui.shadcn.com/docs/theming
- IBM Carbon themes: https://carbondesignsystem.com/elements/color/overview/
- Atlassian design tokens, elevation: https://atlassian.design/foundations/color
- WCAG 1.4.11 Non-text contrast: https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html
- Nielsen Norman Group, dark mode vs light mode: https://www.nngroup.com/articles/dark-mode/
- MDN `color-scheme`: https://developer.mozilla.org/en-US/docs/Web/CSS/color-scheme
- MDN `forced-colors`: https://developer.mozilla.org/en-US/docs/Web/CSS/@media/forced-colors
