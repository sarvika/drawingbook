# Dashboard

How a dashboard or home page is put together from the library's parts: `Card`, `Stat`, `StatCells`, `Figure`, `Progress`, `ProgressNote`, `BarList`, `Person` and `ArrowLink`. Drawing Book has no dashboard component of its own; this page is the pattern.

## Usage

A dashboard is the page a person opens first: it says what needs them, how the current period is going, and where to go next. It is a grid of cards, each with one job.

### When to use

- Use a dashboard for an app's home page or for the overview of a team or an account.
- Use a list page ([page-layout.md](page-layout.md)) instead when the page's job is to work through records.
- Use a report page instead for charts that lead to no action.

### Do

- Start with one card for the greeting and what needs the person, each row a link to where it is fixed.
- Give each card one job and show each figure in one place only.
- Use one title size on every card (`Card` `title`).
- Make shares of a whole add up to 100%.
- Write in plain words that say what happened and what to do.

### Don't

- Don't put a single card in a row; pair a narrow card with a wide one.
- Don't stretch cards to equal heights; each column keeps its cards' natural height.
- Don't use color for decoration; it carries meaning only (amber for a gap, accent for the person's own records, gray for information).
- Don't use gradient text, small-caps labels or exclamation marks.

## Layout: a bento grid

Cards of different sizes sit side by side, so no row holds a single card. The grid follows the width of its own area (container queries), not the screen, so it stays tidy next to the side menu.

From an area of 860px, the greeting and what needs the person span the full width (12 of 12). Under it, the narrow column (5 of 12) holds a picker or overview, the breakdown and the organization figures; the wide column (7 of 12) holds the detail of what is picked, progress this period, the team and a ranked list.

- Two columns from an area of 860px: a narrow one (5 of 12) and a wide one (7 of 12). Below 860px the cards stack in one column, with the card the person acts on most first.
- Each column flows with its own cards and keeps their natural height; nothing is stretched, so no card has empty padding to fill a gap.
- A picker on the left with its detail on the right is the usual pattern: the person chooses on the left and reads or acts on the right.
- A card that needs width to keep its shape goes in the wide column.

Build it with [`Grid`](grid.md): one full-width `Column` for the greeting and what needs the person, then a `Column` with `span={5}` and one with `span={7}`, each holding its cards.

```tsx
<Grid>
  <Column><Greeting /><NeedsYou /></Column>
  <Column span={5}><TeamPicker /><Breakdown /></Column>
  <Column span={7}><TeamDetail /><Progress /></Column>
</Grid>
```

## One job per part, nothing said twice

Each card has one job, and a figure is shown in one place only.

| Part | Its one job |
|---|---|
| Greeting and what needs you (one card) | Say hello, count what needs the person, and list it one row each, each a link |
| Progress this period | The only place for done against expected: a `Progress` bar with a `marker` where the person should be today, a `ProgressNote` that says where they stand ("Behind by 4", "On pace", "Complete"), and up to three facts under it |
| Breakdown | Shares of a whole as a `BarList` (or a donut drawn with the chart colors, see [data.md](data.md)), with the total |
| Team | People who need attention first (`Person` rows with a figure), five listed, then "Show all" |
| Organization figures | A few related figures in one card (`StatCells`), not a row of separate cards |
| Ranked list | One `BarList`, nothing else; beyond six rows the rest are added up as "N more" |

Leave out a chart that leads to no action; its data belongs in a report.

## What needs you

A list of what the person should act on, each row one link. Color carries meaning: amber for a gap to fix, accent for news about the person's own records, gray for information.

| Row | When it shows | Opens |
|---|---|---|
| N orders wait for review | Orders past their review date | The list, filtered to those orders |
| Name changed N of your records | Someone else changed the person's records in the last 7 days | The latest change |
| N invoices are overdue | Invoices past their due date | The invoices, filtered to overdue |
| The period closes in N days | The last days of an open period; information only | |

With nothing to show, the card says so in one calm line. The line under the greeting counts the rows ("Three things need you today.") and never repeats a figure.

## Look

- **Greeting card.** The one card with an image or a tinted background; the text never sits straight on a busy image (a fade or a frosted panel goes under it). On a narrow area the list drops under the greeting.
- **Type.** Geist throughout. The greeting is large and light (weight 300, tight tracking), the rest is regular and semibold. No gradient text, no small-caps labels, no middle-dot meta strings.
- **Color.** Only for meaning. Series colors come from the chart palette (the largest series gets the first color, up to six, the rest gray).
- **Structure.** The greeting is the one image card; the rest are plain cards of different sizes, so the page has clearly different shapes.

## Language

- Plain words, short sentences, no exclamation marks, no jargon.
- Say what happened and what to do: "2 invoices are overdue. The oldest was due on Wednesday 11 November."
- Buttons name the action: Review, Take a look, Check, See who, Add order.

## Motion

One moment on load: figures count up (`Figure`), bars slide in (`Progress`, `BarList`) and stat graphs grow in. Pointing at a row or a slice answers the person's action. Under reduced motion everything shows its final state.

## Percentages add up to 100

Percentages that are rounded one by one can add up to 99 or 101 (50.2, 30.3 and 19.4 show as 50, 30 and 19). Wherever shares of a whole are listed, assign them so that the whole numbers always total 100: round each share down, and give the points left over to the shares with the biggest remainders. A share above zero that would show as 0 reads "<1%". `BarList` rounds each share on its own; pass a `format` and write the shares yourself where they must total 100.

## Sizes that are shared

- **Card titles:** one size on every card of the page. `Card`'s `title` is 14px semibold; a dashboard that draws its own card headings uses 16px semibold ink for all of them.
- **Card-level bars:** 12px high; row meters inside a list 10px; strips of small marks 8px. `Progress` takes the height as a class (`height="h-3"`).
- **Legend marks:** keys under a chart use 10px dots; swatch keys use 16px swatches, with the same row height and gap.
