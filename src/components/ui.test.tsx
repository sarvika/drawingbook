import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { ArrowRight, Check, Plus } from 'lucide-react'
import { renderWithProviders } from '../test/render'
import {
  announce,
  Textarea,
  Avatar,
  AvatarStack,
  Badge,
  BarList,
  Button,
  Card,
  Chip,
  Collapse,
  ColorInput,
  Empty,
  ErrorState,
  ErrorText,
  Field,
  Figure,
  Tag,
  FileInput,
  IconButton,
  Input,
  LazyFooter,
  LiveAnnouncer,
  LoadingRegion,
  MenuButton,
  Modal,
  Notice,
  PageHeader,
  PageSkeleton,
  Pagination,
  Person,
  PersonList,
  Progress,
  QueryBoundary,
  Refreshing,
  SearchInput,
  SectionHeading,
  Segmented,
  Select,
  Spinner,
  Stat,
  StatArea,
  StatCells,
  Table,
  Tabs,
  Td,
  Th,
  Tr,
  Skeleton,
  StatColumns,
} from './ui'

/** A matchMedia where the reduced-motion query matches when `reduced` is true. */
const stubReducedMotion = (reduced: boolean) =>
  vi.stubGlobal('matchMedia', (query: string) => ({ media: query, matches: reduced, addEventListener: () => {}, removeEventListener: () => {} }))

beforeAll(() => {
  // jsdom has no scrolling: the Select keeps its highlighted option in view with this
  if (!Element.prototype.scrollIntoView) Element.prototype.scrollIntoView = () => {}
})

beforeEach(() => {
  // Reduced motion by default: floating lists and dialogs leave at once, figures show their value at once
  stubReducedMotion(true)
})

afterEach(() => {
  vi.useRealTimers()
})

describe('Button', () => {
  it('calls onClick', () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Save</Button>)

    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(onClick).toHaveBeenCalledOnce()
  })

  it('ignores clicks while loading and shows the spinner only after 200 ms', () => {
    vi.useFakeTimers()
    const onClick = vi.fn()
    render(
      <Button loading loadingLabel="Saving" onClick={onClick}>
        Save
      </Button>,
    )
    const button = screen.getByRole('button')
    expect(button).toHaveAttribute('aria-busy', 'true')
    expect(button).toHaveAttribute('aria-disabled', 'true')

    fireEvent.click(button)
    expect(onClick).not.toHaveBeenCalled()
    expect(within(button).getByRole('status')).toHaveTextContent('')

    act(() => {
      vi.advanceTimersByTime(200)
    })
    expect(within(button).getByRole('status')).toHaveTextContent('Saving')
  })

  it('says Done for a moment after the action succeeded', () => {
    vi.useFakeTimers()
    const { rerender } = render(<Button>Save</Button>)

    rerender(<Button done>Save</Button>)
    act(() => {
      vi.advanceTimersByTime(0)
    })
    expect(screen.getByRole('status')).toHaveTextContent('Done')

    act(() => {
      vi.advanceTimersByTime(1600)
    })
    expect(screen.getByRole('status')).toHaveTextContent('')
  })
})

describe('IconButton', () => {
  it('is named and titled by its label', () => {
    render(<IconButton label="Delete record">x</IconButton>)

    expect(screen.getByRole('button', { name: 'Delete record' })).toHaveAttribute('title', 'Delete record')
  })
})

describe('MenuButton', () => {
  const renderMenu = (onSelect = vi.fn()) => {
    const result = renderWithProviders(
      <MenuButton
        label="Actions"
        items={[
          { heading: 'Row' },
          { label: 'Duplicate', onSelect },
          { label: 'Open report', to: '/report' },
          { label: 'Download', href: '/api/export.xlsx', download: true },
        ]}
      />,
    )
    return { ...result, onSelect }
  }

  it('opens a menu and focuses its first item', () => {
    renderMenu()
    const button = screen.getByRole('button', { name: 'Actions' })

    fireEvent.click(button)

    expect(button).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('menu', { name: 'Actions' })).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Duplicate' })).toHaveFocus()
    expect(screen.getByText('Row')).toBeInTheDocument()
  })

  it('moves between items with the arrow keys, Home and End', () => {
    renderMenu()
    fireEvent.click(screen.getByRole('button', { name: 'Actions' }))
    const menu = screen.getByRole('menu')

    fireEvent.keyDown(menu, { key: 'ArrowDown' })
    expect(screen.getByRole('menuitem', { name: 'Open report' })).toHaveFocus()
    fireEvent.keyDown(menu, { key: 'End' })
    expect(screen.getByRole('menuitem', { name: 'Download' })).toHaveFocus()
    fireEvent.keyDown(menu, { key: 'ArrowDown' })
    expect(screen.getByRole('menuitem', { name: 'Duplicate' })).toHaveFocus()
    fireEvent.keyDown(menu, { key: 'ArrowUp' })
    expect(screen.getByRole('menuitem', { name: 'Download' })).toHaveFocus()
    fireEvent.keyDown(menu, { key: 'Home' })
    expect(screen.getByRole('menuitem', { name: 'Duplicate' })).toHaveFocus()
  })

  it('runs an action and closes', async () => {
    const { onSelect } = renderMenu()
    fireEvent.click(screen.getByRole('button', { name: 'Actions' }))

    fireEvent.click(screen.getByRole('menuitem', { name: 'Duplicate' }))

    expect(onSelect).toHaveBeenCalledOnce()
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument())
  })

  it('follows a link item', async () => {
    const { navigate } = renderMenu()
    fireEvent.click(screen.getByRole('button', { name: 'Actions' }))

    await act(async () => fireEvent.click(screen.getByRole('menuitem', { name: 'Open report' })))

    expect(navigate).toHaveBeenCalledWith('/report')
  })

  it('offers a file download', () => {
    renderMenu()
    fireEvent.click(screen.getByRole('button', { name: 'Actions' }))

    const download = screen.getByRole('menuitem', { name: 'Download' })
    expect(download).toHaveAttribute('href', '/api/export.xlsx')
    expect(download).toHaveAttribute('download')
  })

  it('closes on Escape and returns the focus to its button', async () => {
    renderMenu()
    const button = screen.getByRole('button', { name: 'Actions' })
    fireEvent.click(button)

    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' })

    expect(button).toHaveFocus()
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument())
  })

  it('closes on a click outside', async () => {
    renderMenu()
    fireEvent.click(screen.getByRole('button', { name: 'Actions' }))

    fireEvent.mouseDown(document.body)

    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument())
  })

  it('marks the chosen one of a set of choices', () => {
    renderWithProviders(
      <MenuButton
        label="Density"
        iconOnly
        items={[
          { label: 'Compact', onSelect: () => {}, checked: false },
          { label: 'Comfortable', onSelect: () => {}, checked: true },
        ]}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Density' }))

    expect(screen.getByRole('menuitemradio', { name: 'Comfortable' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('menuitemradio', { name: 'Compact' })).toHaveAttribute('aria-checked', 'false')
  })
})

describe('Input', () => {
  it('lets the mouse wheel scroll the page instead of changing a focused number', () => {
    const onWheel = vi.fn()
    render(<Input type="number" aria-label="Quantity" onWheel={onWheel} />)
    const input = screen.getByRole('spinbutton', { name: 'Quantity' })
    input.focus()

    fireEvent.wheel(input)

    expect(onWheel).toHaveBeenCalledOnce()
    expect(input).not.toHaveFocus()
  })

  it('keeps the focus of a text field under the wheel', () => {
    render(<Input aria-label="Name" />)
    const input = screen.getByRole('textbox', { name: 'Name' })
    input.focus()

    fireEvent.wheel(input)

    expect(input).toHaveFocus()
  })
})

describe('SearchInput', () => {
  function Controlled({ onChange = () => {}, ...props }: Partial<Parameters<typeof SearchInput>[0]>) {
    const [value, setValue] = useState('')
    return (
      <>
        <SearchInput
          {...props}
          value={value}
          onChange={(v) => {
            onChange(v)
            setValue(v)
          }}
        />
        <input aria-label="Other field" />
      </>
    )
  }

  it('reports what is typed and shows the matches', () => {
    const onChange = vi.fn()
    render(<Controlled onChange={onChange} count={{ shown: 2, total: 9 }} />)

    fireEvent.change(screen.getByRole('textbox', { name: 'Search' }), { target: { value: 'ada' } })

    expect(onChange).toHaveBeenCalledWith('ada')
    expect(screen.getByText(/of 9/)).toHaveTextContent('2 of 9')
  })

  it('is named after what it searches', () => {
    render(<Controlled searches={['people', 'roles', 'projects']} />)

    expect(screen.getByRole('textbox', { name: 'Search people, roles and projects' })).toBeInTheDocument()
  })

  it('takes the focus on "/" unless another field is being typed in', () => {
    render(<Controlled />)
    const search = screen.getByRole('textbox', { name: 'Search' })
    const other = screen.getByRole('textbox', { name: 'Other field' })

    other.focus()
    fireEvent.keyDown(other, { key: '/' })
    expect(other).toHaveFocus()

    fireEvent.keyDown(document.body, { key: '/' })
    expect(search).toHaveFocus()
  })

  it('ignores "/" with the shortcut off', () => {
    render(<Controlled shortcut={false} />)

    fireEvent.keyDown(document.body, { key: '/' })

    expect(screen.getByRole('textbox', { name: 'Search' })).not.toHaveFocus()
  })

  it('clears on Escape, then leaves the field on a second Escape', () => {
    render(<Controlled />)
    const search = screen.getByRole('textbox', { name: 'Search' })
    search.focus()
    fireEvent.change(search, { target: { value: 'ada' } })

    fireEvent.keyDown(search, { key: 'Escape' })
    expect(search).toHaveValue('')
    expect(search).toHaveFocus()

    fireEvent.keyDown(search, { key: 'Escape' })
    expect(search).not.toHaveFocus()
  })

  it('leaves the field on Enter and keeps the text', () => {
    render(<Controlled />)
    const search = screen.getByRole('textbox', { name: 'Search' })
    search.focus()
    fireEvent.change(search, { target: { value: 'ada' } })

    fireEvent.keyDown(search, { key: 'Enter' })

    expect(search).not.toHaveFocus()
    expect(search).toHaveValue('ada')
  })

  it('clears from its button and keeps the focus in the field', () => {
    render(<Controlled />)
    const search = screen.getByRole('textbox', { name: 'Search' })
    fireEvent.change(search, { target: { value: 'ada' } })

    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }))

    expect(search).toHaveValue('')
    expect(search).toHaveFocus()
    expect(screen.queryByRole('button', { name: 'Clear search' })).not.toBeInTheDocument()
  })
})

describe('Select', () => {
  function Controlled({
    initial = 'b',
    onChange = () => {},
    children,
    ...props
  }: Partial<Parameters<typeof Select>[0]> & { initial?: string; onChange?: (v: string) => void }) {
    const [value, setValue] = useState(initial)
    return (
      <>
        <Select
          aria-label="Team"
          {...props}
          value={value}
          onChange={(e) => {
            onChange(e.target.value)
            setValue(e.target.value)
          }}
        >
          {children ?? (
            <>
              <option value="a">Alpha</option>
              <option value="b">Beta</option>
              <option value="c" disabled>
                Gamma
              </option>
              <option value="d">Delta</option>
            </>
          )}
        </Select>
        <p>Outside</p>
      </>
    )
  }

  const button = () => screen.getByRole('button', { name: 'Team' })

  it('shows the chosen option on its button', () => {
    render(<Controlled />)

    expect(button()).toHaveTextContent('Beta')
    expect(button()).toHaveAttribute('aria-haspopup', 'listbox')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('shows the placeholder while no option matches the value', () => {
    render(<Controlled initial="" placeholder="Choose a team" />)

    expect(button()).toHaveTextContent('Choose a team')
  })

  it('opens a list and takes a clicked option', async () => {
    const onChange = vi.fn()
    render(<Controlled onChange={onChange} />)

    fireEvent.click(button())
    const list = screen.getByRole('listbox', { name: 'Team' })
    expect(within(list).getByRole('option', { name: 'Beta' })).toHaveAttribute('aria-selected', 'true')
    fireEvent.click(within(list).getByRole('option', { name: 'Alpha' }))

    expect(onChange).toHaveBeenCalledWith('a')
    expect(button()).toHaveTextContent('Alpha')
    expect(button()).toHaveFocus()
    await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument())
  })

  it('does not report the option that is already chosen', () => {
    const onChange = vi.fn()
    render(<Controlled onChange={onChange} />)

    fireEvent.click(button())
    fireEvent.click(screen.getByRole('option', { name: 'Beta' }))

    expect(onChange).not.toHaveBeenCalled()
  })

  it('ignores a disabled option', () => {
    const onChange = vi.fn()
    render(<Controlled onChange={onChange} />)

    fireEvent.click(button())
    const gamma = screen.getByRole('option', { name: 'Gamma' })
    expect(gamma).toHaveAttribute('aria-disabled', 'true')
    fireEvent.click(gamma)

    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByRole('listbox')).toBeInTheDocument()
  })

  it('works from the keyboard, skipping a disabled option', () => {
    const onChange = vi.fn()
    render(<Controlled onChange={onChange} />)

    fireEvent.keyDown(button(), { key: 'ArrowDown' })
    fireEvent.keyDown(button(), { key: 'ArrowUp' })
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    fireEvent.keyDown(button(), { key: 'Enter' })
    expect(screen.getByRole('listbox')).toBeInTheDocument()
    fireEvent.keyDown(button(), { key: 'ArrowDown' })
    fireEvent.keyDown(button(), { key: 'Enter' })

    expect(onChange).toHaveBeenCalledWith('d')
  })

  it('closes on Escape without choosing', async () => {
    const onChange = vi.fn()
    const onClose = vi.fn()
    render(<Controlled onChange={onChange} onClose={onClose} />)

    fireEvent.click(button())
    fireEvent.keyDown(button(), { key: 'Escape' })

    expect(onClose).toHaveBeenCalledOnce()
    expect(onChange).not.toHaveBeenCalled()
    await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument())
  })

  it('closes on a click outside', async () => {
    render(<Controlled />)

    fireEvent.click(button())
    fireEvent.mouseDown(screen.getByText('Outside'))

    await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument())
  })

  it('picks the next option starting with a typed letter while closed', () => {
    const onChange = vi.fn()
    render(<Controlled onChange={onChange} />)

    fireEvent.keyDown(button(), { key: 'd' })

    expect(onChange).toHaveBeenCalledWith('d')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('opens a list with a search box on a typed letter, with the letter in the box', () => {
    const onChange = vi.fn()
    render(<Controlled onChange={onChange} searchable />)

    fireEvent.keyDown(button(), { key: 'd' })

    const search = screen.getByRole('textbox', { name: 'Search options' })
    expect(search).toHaveValue('d')
    expect(search).toHaveFocus()
    expect(onChange).not.toHaveBeenCalled()
    fireEvent.keyDown(search, { key: 'Enter' })
    expect(onChange).toHaveBeenCalledWith('d')
  })

  it('does not open while disabled', () => {
    render(<Controlled disabled />)

    expect(button()).toBeDisabled()
    fireEvent.click(button())

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('opens by itself with autoOpen', () => {
    render(<Controlled autoOpen />)

    expect(screen.getByRole('listbox')).toBeInTheDocument()
    expect(button()).toHaveFocus()
  })

  it('searches a long list', () => {
    const names = ['Ada', 'Alan', 'Barbara', 'Claude', 'Donald', 'Edsger', 'Grace', 'John', 'Ken']
    render(
      <Controlled initial="">
        {names.map((n) => (
          <option key={n} value={n}>
            {n}
          </option>
        ))}
      </Controlled>,
    )

    fireEvent.click(button())
    fireEvent.change(screen.getByRole('textbox', { name: 'Search options' }), { target: { value: 'gr' } })
    expect(screen.getAllByRole('option')).toHaveLength(1)
    expect(screen.getByRole('option')).toHaveTextContent('Grace')

    fireEvent.change(screen.getByRole('textbox', { name: 'Search options' }), { target: { value: 'zzz' } })
    expect(screen.getByText('No matches')).toBeInTheDocument()
  })

  it('offers what was typed as a value of its own with allowCustom', () => {
    const onChange = vi.fn()
    render(<Controlled initial="" onChange={onChange} allowCustom={(q) => `Use field ID “${q}”`} />)

    fireEvent.click(button())
    fireEvent.change(screen.getByRole('textbox', { name: 'Search options' }), { target: { value: 'customfield_1' } })
    fireEvent.click(screen.getByRole('option', { name: 'Use field ID “customfield_1”' }))

    expect(onChange).toHaveBeenCalledWith('customfield_1')
    expect(button()).toHaveTextContent('customfield_1')
  })

  it('lists options under their groups', () => {
    render(
      <Controlled initial="">
        <optgroup label="Website">
          <option value="1">Build (B1)</option>
          <option value="2">Support (S1)</option>
        </optgroup>
        <optgroup label="Other">
          <option value="3">Research (R1)</option>
        </optgroup>
      </Controlled>,
    )

    fireEvent.click(button())

    const list = screen.getByRole('listbox')
    expect(within(list).getByText('Website')).toBeInTheDocument()
    expect(within(list).getByText('Other')).toBeInTheDocument()
    expect(
      within(list)
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual(['Build (B1)', 'Support (S1)', 'Research (R1)'])
  })

})

describe('Field', () => {
  it('shows the hint under the control', () => {
    render(
      <Field label="Name" hint="As on the ID card" optional>
        <Input />
      </Field>,
    )

    expect(screen.getByText('As on the ID card')).toBeInTheDocument()
    expect(screen.getByText('(optional)')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('replaces the hint with the error', () => {
    render(
      <Field label="Name" hint="As on the ID card" error="Enter a name">
        <Input />
      </Field>,
    )

    expect(screen.getByRole('alert')).toHaveTextContent('Enter a name')
    expect(screen.queryByText('As on the ID card')).not.toBeInTheDocument()
  })
})

describe('Card', () => {
  it('draws a footer band under the body', () => {
    const { getByText } = render(<Card footer={<button type="button">Save</button>}><p>Body</p></Card>)
    expect(getByText('Save').parentElement!.className).toContain('bg-panel')
  })

  it('draws an outline card with a line edge and no shadow', () => {
    const { container } = render(<Card variant="outline"><p>Body</p></Card>)
    expect(container.firstElementChild!.className).toContain('ring-line')
    expect(container.firstElementChild!.className).not.toContain('shadow-card')
  })

  it('splits a divided body into padded sections with rules between them', () => {
    const { container } = render(<Card divided><p>One</p><p>Two</p></Card>)
    const sections = container.querySelector('.divide-y')!.children
    expect(sections).toHaveLength(2)
    expect(sections[0]!.className).toBe('p-5')
    expect(sections[1]!.textContent).toBe('Two')
  })

  it('shows its title, actions and body', () => {
    render(
      <Card title="Revenue" note="This month" actions={<button type="button">Export</button>}>
        <p>Body</p>
      </Card>,
    )

    expect(screen.getByRole('heading', { name: 'Revenue' })).toBeInTheDocument()
    expect(screen.getByText('This month')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Export' })).toBeInTheDocument()
    expect(screen.getByText('Body')).toBeInTheDocument()
  })

  it('clips its content without becoming a scroll area, so sticky content inside it sticks to the page', () => {
    render(<Card title="Revenue"><p>Body</p></Card>)
    const card = screen.getByRole('heading', { name: 'Revenue' }).closest('section')
    expect(card).toHaveClass('overflow-clip')
    expect(card).not.toHaveClass('overflow-hidden')
  })

  it('shows the skeleton only after a short wait on the first load', () => {
    vi.useFakeTimers()
    render(
      <Card title="Revenue" loading skeleton={<p>Placeholder</p>}>
        <p>Body</p>
      </Card>,
    )

    expect(screen.queryByText('Body')).not.toBeInTheDocument()
    expect(screen.queryByText('Placeholder')).not.toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(200)
    })
    expect(screen.getByText('Placeholder')).toBeInTheDocument()
  })

  it('shows an error with a retry instead of the body', () => {
    const onRetry = vi.fn()
    render(
      <Card title="Revenue" error="Couldn’t load the revenue" onRetry={onRetry}>
        <p>Body</p>
      </Card>,
    )

    expect(screen.getByRole('alert')).toHaveTextContent('Couldn’t load the revenue')
    expect(screen.queryByText('Body')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalledOnce()
  })
})

describe('PageHeader', () => {
  it('shows the title with its count, description and actions', () => {
    render(<PageHeader title="People" count={12} description="Everyone in the company" actions={<button type="button">Add</button>} />)

    expect(screen.getByRole('heading', { level: 1, name: 'People' })).toBeInTheDocument()
    expect(screen.getByText('12')).toBeInTheDocument()
    expect(screen.getByText('Everyone in the company')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add' })).toBeInTheDocument()
  })

  it('shows a count of zero', () => {
    render(<PageHeader title="People" count={0} />)

    expect(screen.getByText('0')).toBeInTheDocument()
  })
})

describe('SectionHeading', () => {
  it('links to more on the right', () => {
    renderWithProviders(<SectionHeading title="Recent invoices" to="/invoices" link="All invoices" />)

    expect(screen.getByRole('heading', { level: 2, name: 'Recent invoices' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'All invoices' })).toHaveAttribute('href', '/invoices')
  })

  it('puts its id on the heading', () => {
    renderWithProviders(<SectionHeading id="recent" title="Recent invoices" />)

    expect(screen.getByRole('heading', { level: 2, name: 'Recent invoices' })).toHaveAttribute('id', 'recent')
  })
})

describe('LiveAnnouncer', () => {
  it('says an announcement politely', async () => {
    render(<LiveAnnouncer />)

    act(() => announce('Record saved'))

    expect(await screen.findByText('Record saved')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite')
  })

  it('ignores an announcement while nothing listens', () => {
    expect(() => announce('Nobody hears this')).not.toThrow()
  })
})

describe('Chip', () => {
  it('is removed after it fades, moves the focus to the next chip and says so', () => {
    vi.useFakeTimers()
    const onRemove = vi.fn()
    render(
      <>
        <LiveAnnouncer />
        <span>
          <Chip label="Team: Build" onRemove={onRemove}>
            Build
          </Chip>
          <Chip label="Person: Ada" onRemove={() => {}}>
            Ada
          </Chip>
        </span>
      </>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Remove Team: Build' }))
    expect(onRemove).not.toHaveBeenCalled()

    act(() => {
      vi.advanceTimersByTime(150)
    })
    expect(onRemove).toHaveBeenCalledOnce()
    expect(screen.getByRole('button', { name: 'Remove Person: Ada' })).toHaveFocus()

    act(() => {
      vi.advanceTimersByTime(60)
    })
    expect(screen.getByRole('status')).toHaveTextContent('Removed Team: Build')
  })

  it('is removed with Delete or Backspace', () => {
    vi.useFakeTimers()
    const onRemove = vi.fn()
    render(
      <Chip label="Team: Build" onRemove={onRemove}>
        Build
      </Chip>,
    )

    fireEvent.keyDown(screen.getByRole('button', { name: 'Remove Team: Build' }), { key: 'Backspace' })
    act(() => {
      vi.advanceTimersByTime(150)
    })

    expect(onRemove).toHaveBeenCalledOnce()
  })
  it('has no remove button without onRemove', () => {
    render(<Chip onClick={() => {}}>Open</Chip>)

    expect(screen.queryByRole('button', { name: /Remove/ })).not.toBeInTheDocument()
  })

  it('names the remove button from its text when no label is given', () => {
    render(<Chip onRemove={() => {}}>Design</Chip>)

    expect(screen.getByRole('button', { name: 'Remove Design' })).toBeInTheDocument()
  })

  it('is a toggle button with onClick', () => {
    const onClick = vi.fn()
    render(<Chip selected onClick={onClick}>Open</Chip>)

    const button = screen.getByRole('button', { name: 'Open' })
    expect(button).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(button)
    expect(onClick).toHaveBeenCalledOnce()
  })
})

describe('Notice', () => {
  it('shows its title, text and action as a note', () => {
    render(
      <Notice title="Month closed" action={<button type="button">Reopen</button>}>
        Invoices can no longer be changed.
      </Notice>,
    )

    const note = screen.getByRole('note')
    expect(note).toHaveTextContent('Month closed')
    expect(note).toHaveTextContent('Invoices can no longer be changed.')
    expect(within(note).getByRole('button', { name: 'Reopen' })).toBeInTheDocument()
  })

  it('is an alert for an error that blocks', () => {
    render(
      <Notice tone="bad" alert>
        The import failed.
      </Notice>,
    )

    expect(screen.getByRole('alert')).toHaveTextContent('The import failed.')
  })

  it('names the dismiss button in every variant', () => {
    const variants = ['card', 'outline', 'soft', 'solid'] as const
    render(
      <>
        {variants.map((variant) => (
          <Notice key={variant} variant={variant} tone="warn" title={variant} onDismiss={() => undefined} dismissLabel={`Hide ${variant}`} />
        ))}
      </>,
    )

    expect(screen.getAllByRole('note')).toHaveLength(4)
    for (const variant of variants) expect(screen.getByRole('button', { name: `Hide ${variant}` })).toBeInTheDocument()
  })

  it('is dismissed after it closes and passes the focus on', () => {
    vi.useFakeTimers()
    const onDismiss = vi.fn()
    render(
      <>
        <Notice title="Tip" onDismiss={onDismiss} dismissLabel="Hide tip" />
        <button type="button">Next control</button>
      </>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Hide tip' }))
    expect(onDismiss).not.toHaveBeenCalled()

    act(() => {
      vi.advanceTimersByTime(160)
    })
    expect(onDismiss).toHaveBeenCalledOnce()
    expect(screen.getByRole('button', { name: 'Next control' })).toHaveFocus()
  })
})



describe('Avatar', () => {
  it('shows the initials and is hidden beside a visible name', () => {
    const { container } = render(<Avatar name="Ada Lovelace" />)

    expect(container).toHaveTextContent('AL')
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true')
  })

  it('is read as the name when it stands alone', () => {
    render(<Avatar name="Ada Lovelace" alone />)

    expect(screen.getByRole('img', { name: 'Ada Lovelace' })).toBeInTheDocument()
  })

  it('reads its status with the name', () => {
    render(<Avatar name="Ada Lovelace" status="away" />)

    expect(screen.getByRole('img', { name: 'Ada Lovelace, Away' })).toBeInTheDocument()
  })

  it('keeps the initials when the photo fails', () => {
    const { container } = render(<Avatar name="Ada Lovelace" src="https://example.com/ada.png" />)
    const photo = container.querySelector('img')!
    expect(photo).toHaveAttribute('src', 'https://example.com/ada.png')

    fireEvent.error(photo)

    expect(container.querySelector('img')).toBeNull()
    expect(container).toHaveTextContent('AL')
  })
})

describe('AvatarStack', () => {
  it('names everyone, the people left over in the +N', () => {
    const people = ['Ada Lovelace', 'Alan Turing', 'Grace Hopper', 'Ken Thompson', 'Barbara Liskov', 'Edsger Dijkstra'].map((name) => ({ key: name, name }))

    render(<AvatarStack people={people} max={4} />)

    const stack = screen.getByRole('group', { name: '6 people' })
    expect(within(stack).getByRole('img', { name: 'Ada Lovelace' })).toBeInTheDocument()
    expect(within(stack).queryByRole('img', { name: 'Barbara Liskov' })).not.toBeInTheDocument()
    expect(within(stack).getByRole('img', { name: 'and 2 more: Barbara Liskov, Edsger Dijkstra' })).toHaveTextContent('+2')
  })

  it('counts one person in the singular', () => {
    render(<AvatarStack people={[{ key: '1', name: 'Ada Lovelace' }]} />)

    expect(screen.getByRole('group', { name: '1 person' })).toBeInTheDocument()
  })
})

describe('Person', () => {
  it('shows the name, the employee ID and the second line', () => {
    render(<Person name="Ada Lovelace" code="E001" sub="Engineer" />)

    expect(screen.getByText('Ada Lovelace')).toBeInTheDocument()
    expect(screen.getByText('E001')).toBeInTheDocument()
    expect(screen.getByText('Engineer')).toBeInTheDocument()
  })
})

describe('PersonList', () => {
  it('lists each person', () => {
    render(<PersonList people={[{ name: 'Ada Lovelace' }, { name: 'Alan Turing' }]} />)

    expect(screen.getByText('Ada Lovelace')).toBeInTheDocument()
    expect(screen.getByText('Alan Turing')).toBeInTheDocument()
  })

  it('shows the empty text when there is nobody', () => {
    render(<PersonList people={[]} empty="No reviewers" />)

    expect(screen.getByText('No reviewers')).toBeInTheDocument()
  })
})

describe('Stat', () => {
  it('shows the label, the figure with its unit and the note', () => {
    render(<Stat label="Revenue" value="36.5" unit="k" note="On track" tone="good" delta="+3% on last week" />)

    expect(screen.getByText('Revenue')).toBeInTheDocument()
    expect(screen.getByText('36.5')).toBeInTheDocument()
    expect(screen.getByText('k')).toBeInTheDocument()
    expect(screen.getByText('On track')).toBeInTheDocument()
    expect(screen.getByText('+3% on last week')).toBeInTheDocument()
  })

  it('links to the detail page', () => {
    renderWithProviders(<Stat label="Revenue" value="36.5" to="/revenue" />)

    expect(screen.getByRole('link', { name: /Revenue/ })).toHaveAttribute('href', '/revenue')
  })

  it('is a filter toggle with onClick', () => {
    const onClick = vi.fn()
    render(<Stat label="Late" value="3" onClick={onClick} active />)

    const toggle = screen.getByRole('button', { name: /Late/ })
    expect(toggle).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(toggle)
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('opens a dialog instead of toggling with opens', () => {
    render(<Stat label="Late" value="3" onClick={() => {}} opens />)

    const button = screen.getByRole('button', { name: /Late/ })
    expect(button).toHaveAttribute('aria-haspopup', 'dialog')
    expect(button).not.toHaveAttribute('aria-pressed')
  })

  it('hides the figure and the note while loading', () => {
    render(<Stat label="Revenue" value="36.5" note="On track" loading />)

    expect(screen.getByText('Revenue')).toBeInTheDocument()
    expect(screen.queryByText('36.5')).not.toBeInTheDocument()
    expect(screen.queryByText('On track')).not.toBeInTheDocument()
  })
})

describe('StatArea', () => {
  it('draws nothing for fewer than two points', () => {
    const { container } = render(<StatArea data={[3]} />)

    expect(container).toBeEmptyDOMElement()
  })
})

describe('StatCells', () => {
  it('shows each number, linking the ones with a page', () => {
    renderWithProviders(
      <StatCells
        items={[
          { key: 'revenue', label: 'Revenue', value: '120', unit: 'k', to: '/revenue' },
          { key: 'people', label: 'People', value: '8', note: 'All in' },
        ]}
      />,
    )

    expect(screen.getByRole('link', { name: /Revenue/ })).toHaveAttribute('href', '/revenue')
    expect(screen.getByText('People')).toBeInTheDocument()
    expect(screen.getByText('All in')).toBeInTheDocument()
  })
})

describe('Progress', () => {
  it('reports its value as a percentage', () => {
    render(<Progress value={0.25} label="Tasks done" valueText="42 of 168 tasks" />)

    const bar = screen.getByRole('progressbar', { name: 'Tasks done' })
    expect(bar).toHaveAttribute('aria-valuenow', '25')
    expect(bar).toHaveAttribute('aria-valuetext', '42 of 168 tasks')
  })

  it('keeps the value between 0 and 100', () => {
    render(
      <>
        <Progress value={1.4} label="Over" />
        <Progress value={-1} label="Under" />
        <Progress label="None" />
      </>,
    )

    expect(screen.getByRole('progressbar', { name: 'Over' })).toHaveAttribute('aria-valuenow', '100')
    expect(screen.getByRole('progressbar', { name: 'Under' })).toHaveAttribute('aria-valuenow', '0')
    expect(screen.getByRole('progressbar', { name: 'None' })).toHaveAttribute('aria-valuenow', '0')
  })
})

describe('BarList', () => {
  it('writes out the value and share of each row', () => {
    render(
      <BarList
        total={40}
        format={(n) => `${n.toFixed(1)}k`}
        unit="thousand dollars"
        items={[
          { key: 'B1', name: 'Build', code: 'B1', value: 30 },
          { key: 'S1', value: 10 },
        ]}
      />,
    )

    const rows = screen.getAllByRole('listitem')
    expect(rows[0]).toHaveTextContent('Build')
    expect(rows[0]).toHaveTextContent('30.0k 75%')
    expect(within(rows[0]!).getByRole('progressbar', { name: 'Build' })).toHaveAttribute('aria-valuetext', '30 thousand dollars')
    // A row without a name goes by its key; its bar is a third of the largest
    expect(within(rows[1]!).getByRole('progressbar', { name: 'S1' })).toHaveAttribute('aria-valuenow', '33')
    expect(rows[1]).toHaveTextContent('10.0k 25%')
  })

  it('shows 0% when the total is zero', () => {
    render(<BarList total={0} items={[{ key: 'B1', name: 'Build', value: 0 }]} />)

    expect(screen.getByRole('listitem')).toHaveTextContent('0 0%')
  })
})

describe('Figure', () => {
  it('shows the value at once under reduced motion', () => {
    render(<Figure value="$1,490.50" />)

    expect(screen.getByText('$1,490.50')).toBeInTheDocument()
  })

  it('counts up to the value, which screen readers get at once', async () => {
    stubReducedMotion(false)
    // jsdom passes frames a time from another clock than performance.now(); give them the same one, as a browser does
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => window.setTimeout(() => cb(performance.now()), 16))
    vi.stubGlobal('cancelAnimationFrame', (id: number) => window.clearTimeout(id))
    const { container } = render(<Figure value="1,490.50" unit="h" />)

    // The sr-only copy and the counting copy
    expect(screen.getByText('1,490.50')).toBeInTheDocument()
    const counting = container.querySelector('[aria-hidden="true"]')!
    expect(counting).not.toHaveTextContent('1,490.50')

    await waitFor(() => expect(counting).toHaveTextContent('1,490.50'), { timeout: 2000 })
  })

  it('shows text that is not a number as it is', () => {
    stubReducedMotion(false)

    render(<Figure value="n/a" />)

    expect(screen.getByText('n/a')).toBeInTheDocument()
  })
})

describe('Segmented', () => {
  const options = [
    { value: 'day', label: 'Day' },
    { value: 'week', label: 'Week', disabled: true },
    { value: 'month', label: 'Month', count: 3 },
  ] as const

  function Controlled({ onChange = () => {}, activation }: { onChange?: (v: string) => void; activation?: 'auto' | 'manual' }) {
    const [value, setValue] = useState<'day' | 'week' | 'month'>('day')
    return (
      <Segmented
        label="Range"
        options={options}
        value={value}
        activation={activation}
        onChange={(v) => {
          onChange(v)
          setValue(v)
        }}
      />
    )
  }

  it('is a radio group with one checked option and one Tab stop', () => {
    render(<Controlled />)

    expect(screen.getByRole('radiogroup', { name: 'Range' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Day' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('radio', { name: 'Day' })).toHaveAttribute('tabindex', '0')
    expect(screen.getByRole('radio', { name: /Month/ })).toHaveAttribute('tabindex', '-1')
  })

  it('chooses on click but not an unavailable option', () => {
    const onChange = vi.fn()
    render(<Controlled onChange={onChange} />)

    fireEvent.click(screen.getByRole('radio', { name: 'Week' }))
    expect(onChange).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('radio', { name: /Month/ }))
    expect(onChange).toHaveBeenCalledWith('month')
  })

  it('moves and chooses with the arrow keys, skipping an unavailable option', () => {
    const onChange = vi.fn()
    render(<Controlled onChange={onChange} />)
    const day = screen.getByRole('radio', { name: 'Day' })
    const month = screen.getByRole('radio', { name: /Month/ })

    fireEvent.keyDown(day, { key: 'ArrowRight' })
    expect(onChange).toHaveBeenLastCalledWith('month')
    expect(month).toHaveFocus()

    fireEvent.keyDown(month, { key: 'ArrowRight' })
    expect(onChange).toHaveBeenLastCalledWith('day')

    fireEvent.keyDown(day, { key: 'End' })
    expect(onChange).toHaveBeenLastCalledWith('month')
    fireEvent.keyDown(month, { key: 'Home' })
    expect(onChange).toHaveBeenLastCalledWith('day')
  })

  it('only moves the focus with manual activation', () => {
    const onChange = vi.fn()
    render(<Controlled onChange={onChange} activation="manual" />)
    const month = screen.getByRole('radio', { name: /Month/ })

    fireEvent.keyDown(screen.getByRole('radio', { name: 'Day' }), { key: 'ArrowRight' })

    expect(onChange).not.toHaveBeenCalled()
    expect(month).toHaveFocus()
    expect(month).toHaveAttribute('tabindex', '0')
  })
})

describe('Tabs', () => {
  it('is a tab list with the chosen tab selected', () => {
    const onChange = vi.fn()
    render(
      <Tabs
        label="Sections"
        options={[
          { value: 'invoices', label: 'Invoices' },
          { value: 'summary', label: 'Summary' },
        ]}
        value="invoices"
        onChange={onChange}
      />,
    )

    expect(screen.getByRole('tablist', { name: 'Sections' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Invoices' })).toHaveAttribute('aria-selected', 'true')
    fireEvent.click(screen.getByRole('tab', { name: 'Summary' }))
    expect(onChange).toHaveBeenCalledWith('summary')
  })
})

describe('Spinner', () => {
  it('says Loading after 200 ms, and that the wait is long after ten seconds', () => {
    vi.useFakeTimers()
    const onRetry = vi.fn()
    render(<Spinner label="Loading invoices" onRetry={onRetry} />)

    const status = screen.getByRole('status')
    expect(status).toHaveTextContent('')

    act(() => {
      vi.advanceTimersByTime(200)
    })
    expect(status).toHaveTextContent('Loading invoices')
    expect(screen.queryByText(/taking longer than usual/)).not.toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(10_000)
    })
    expect(screen.getByText(/taking longer than usual/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalledOnce()
  })
})

describe('PageSkeleton', () => {
  it('says Loading after 200 ms', () => {
    vi.useFakeTimers()
    render(<PageSkeleton title />)

    expect(screen.getByRole('status')).toHaveTextContent('')
    act(() => {
      vi.advanceTimersByTime(200)
    })
    expect(screen.getByRole('status')).toHaveTextContent('Loading')
  })
})

describe('LoadingRegion', () => {
  it('shows its placeholder after 200 ms', () => {
    vi.useFakeTimers()
    render(
      <LoadingRegion label="Loading the plan">
        <p>Placeholder</p>
      </LoadingRegion>,
    )

    expect(screen.queryByText('Placeholder')).not.toBeInTheDocument()
    act(() => {
      vi.advanceTimersByTime(200)
    })
    expect(screen.getByText('Placeholder')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Loading the plan')
  })
})

describe('Refreshing', () => {
  it('marks old data busy while the next loads', () => {
    const { rerender } = render(
      <Refreshing active>
        <p>Old data</p>
      </Refreshing>,
    )
    expect(screen.getByText('Old data').parentElement).toHaveAttribute('aria-busy', 'true')

    rerender(
      <Refreshing active={false}>
        <p>Old data</p>
      </Refreshing>,
    )
    expect(screen.getByText('Old data').parentElement).not.toHaveAttribute('aria-busy')
  })
})

describe('QueryBoundary', () => {
  const query = (over: Partial<Parameters<typeof QueryBoundary<string[]>>[0]['query']>) => ({
    data: undefined,
    isLoading: false,
    error: null,
    refetch: vi.fn(),
    ...over,
  })
  const renderBoundary = (q: ReturnType<typeof query>) =>
    render(
      <QueryBoundary query={q} skeleton={<p>Skeleton</p>} errorTitle="Couldn’t load the invoices" isEmpty={(d) => d.length === 0} empty={<p>No invoices</p>}>
        {(data) => <p>{data.join(', ')}</p>}
      </QueryBoundary>,
    )

  it('shows the skeleton while there is no data', () => {
    renderBoundary(query({ isLoading: true }))

    expect(screen.getByText('Skeleton')).toBeInTheDocument()
  })

  it('shows the error with a retry when the first load fails', () => {
    const q = query({ error: new Error('Server error') })
    renderBoundary(q)

    expect(screen.getByRole('alert')).toHaveTextContent('Couldn’t load the invoices')
    expect(screen.getByText('Server error')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(q.refetch).toHaveBeenCalledOnce()
  })

  it('shows the empty state for empty data', () => {
    renderBoundary(query({ data: [] }))

    expect(screen.getByText('No invoices')).toBeInTheDocument()
  })

  it('shows the data, marked busy while it is kept from before', () => {
    renderBoundary(query({ data: ['a', 'b'], isPlaceholderData: true }))

    expect(screen.getByText('a, b').parentElement).toHaveAttribute('aria-busy', 'true')
  })
})

describe('Empty', () => {
  it('shows the title, the reason and the action', () => {
    render(
      <Empty title="No invoices yet" action={<button type="button">New invoice</button>}>
        Invoices you create show here.
      </Empty>,
    )

    expect(screen.getByRole('heading', { name: 'No invoices yet' })).toBeInTheDocument()
    expect(screen.getByText('Invoices you create show here.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'New invoice' })).toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('is announced when it follows an action', () => {
    render(<Empty title="No invoices match these filters" live />)

    expect(screen.getByRole('status')).toHaveTextContent('No invoices match these filters')
  })
})

describe('ErrorState', () => {
  it('is an alert with a retry and the details behind a toggle', () => {
    const onRetry = vi.fn()
    render(
      <ErrorState title="Couldn’t load your invoices" onRetry={onRetry} retryLabel="Load again" details="HTTP 503" code="503">
        Your invoices are safe.
      </ErrorState>,
    )

    const alert = screen.getByRole('alert')
    expect(within(alert).getByRole('heading', { level: 3, name: 'Couldn’t load your invoices' })).toBeInTheDocument()
    expect(alert).toHaveTextContent('503')
    expect(alert).toHaveTextContent('Your invoices are safe.')
    expect(screen.getByText('Details')).toBeInTheDocument()
    expect(screen.getByText('HTTP 503')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Load again' }))
    expect(onRetry).toHaveBeenCalledOnce()
  })

  it('is the page heading and takes the focus as a whole page', () => {
    render(<ErrorState title="Page not found" page />)

    expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toHaveFocus()
  })
})

describe('FileInput', () => {
  const sheet = new File(['x'.repeat(2048)], 'orders.xlsx', { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  const text = new File(['notes'], 'notes.txt', { type: 'text/plain' })
  const picker = (container: HTMLElement) => container.querySelector<HTMLInputElement>('input[type="file"]')!

  it('takes a chosen file of the accepted type', () => {
    const onChange = vi.fn()
    const { container } = render(<FileInput accept=".xlsx" file={null} onChange={onChange} />)
    expect(screen.getByRole('button', { name: /Choose a file or drag it here/ })).toHaveTextContent('.xlsx')

    fireEvent.change(picker(container), { target: { files: [sheet] } })

    expect(onChange).toHaveBeenCalledWith(sheet)
  })

  it('opens the picker from the drop area', () => {
    const { container } = render(<FileInput accept=".xlsx" file={null} onChange={() => {}} />)
    const click = vi.spyOn(picker(container), 'click')

    fireEvent.click(screen.getByRole('button', { name: /Choose a file/ }))

    expect(click).toHaveBeenCalledOnce()
  })

  it('refuses a file of another type', () => {
    const onChange = vi.fn()
    const { container } = render(<FileInput accept=".xlsx" file={null} onChange={onChange} />)

    fireEvent.change(picker(container), { target: { files: [text] } })

    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent('notes.txt is not a .xlsx file')
  })

  it('takes a dropped file', () => {
    const onChange = vi.fn()
    render(<FileInput accept=".xlsx" file={null} onChange={onChange} />)

    fireEvent.drop(screen.getByRole('button', { name: /Choose a file/ }), { dataTransfer: { files: [sheet] } })

    expect(onChange).toHaveBeenCalledWith(sheet)
  })

  it('ignores a drop while disabled', () => {
    const onChange = vi.fn()
    render(<FileInput accept=".xlsx" file={null} onChange={onChange} disabled />)

    fireEvent.drop(screen.getByRole('button', { name: /Choose a file/ }), { dataTransfer: { files: [sheet] } })

    expect(onChange).not.toHaveBeenCalled()
  })

  it('shows the chosen file and removes it', () => {
    const onChange = vi.fn()
    render(<FileInput accept=".xlsx" file={sheet} onChange={onChange} />)

    expect(screen.getByText('orders.xlsx')).toBeInTheDocument()
    expect(screen.getByText('2 KB')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Remove the file' }))

    expect(onChange).toHaveBeenCalledWith(null)
  })
})

describe('ColorInput', () => {
  it('picks a preset color', () => {
    const onChange = vi.fn()
    render(<ColorInput label="Color" value="#4f46e5" onChange={onChange} />)

    expect(screen.getByRole('group', { name: 'Color' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '#4F46E5' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getByRole('button', { name: '#DC2626' }))

    expect(onChange).toHaveBeenCalledWith('#DC2626')
  })

  it('applies a typed color once it is a full hex value', () => {
    const onChange = vi.fn()
    render(<ColorInput label="Color" value="#4F46E5" onChange={onChange} />)
    const hex = screen.getByRole('textbox', { name: 'Color (hex)' })

    fireEvent.change(hex, { target: { value: '0d94' } })
    expect(hex).toHaveValue('#0d94')
    expect(onChange).not.toHaveBeenCalled()

    fireEvent.change(hex, { target: { value: '#0d9488' } })
    expect(onChange).toHaveBeenCalledWith('#0D9488')
  })

  it('goes back to the color in use when an unfinished value is left', () => {
    render(<ColorInput label="Color" value="#4F46E5" onChange={() => {}} />)
    const hex = screen.getByRole('textbox', { name: 'Color (hex)' })

    fireEvent.change(hex, { target: { value: '#12' } })
    fireEvent.blur(hex)

    expect(hex).toHaveValue('#4F46E5')
  })
})

describe('Collapse', () => {
  it('makes its content inert while closed', () => {
    const { rerender } = render(
      <Collapse open={false}>
        <button type="button">Hidden action</button>
      </Collapse>,
    )
    expect(screen.getByText('Hidden action').closest('[inert]')).not.toBeNull()

    rerender(
      <Collapse open>
        <button type="button">Hidden action</button>
      </Collapse>,
    )
    expect(screen.getByRole('button', { name: 'Hidden action' }).closest('[inert]')).toBeNull()
  })
})

describe('ErrorText', () => {
  it('says what an HTTP error means in words', () => {
    render(<ErrorText error={new Error('Forbidden')} />)

    expect(screen.getByRole('alert')).toHaveTextContent('You do not have permission to do this.')
  })

  it('shows any other message as it is', () => {
    render(<ErrorText error={new Error('The month is closed')} />)

    expect(screen.getByRole('alert')).toHaveTextContent('The month is closed')
  })

  it('shows nothing without an error', () => {
    const { container } = render(<ErrorText error={null} />)

    expect(container).toBeEmptyDOMElement()
  })
})

describe('Modal', () => {
  const renderModal = (props: Partial<Parameters<typeof Modal>[0]> = {}) => {
    const onClose = vi.fn()
    render(
      <Modal open title="Edit record" onClose={onClose} footer={<button type="button">Save</button>} {...props}>
        <p>Form</p>
      </Modal>,
    )
    return onClose
  }

  it('shows a named dialog with its footer', () => {
    renderModal()

    const dialog = screen.getByRole('dialog', { name: 'Edit record' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(within(dialog).getByText('Form')).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: 'Save' })).toBeInTheDocument()
  })

  it('shows nothing while closed', () => {
    renderModal({ open: false })

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('closes from its button, on Escape and on the backdrop', () => {
    const onClose = renderModal()

    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    fireEvent.keyDown(window, { key: 'Escape' })
    fireEvent.mouseDown(screen.getByRole('dialog').parentElement!)

    expect(onClose).toHaveBeenCalledTimes(3)
  })

  it('stays open on a click inside and on an Escape a list inside already used', () => {
    const onClose = renderModal()

    fireEvent.mouseDown(screen.getByText('Form'))
    const used = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    used.preventDefault()
    act(() => {
      window.dispatchEvent(used)
    })

    expect(onClose).not.toHaveBeenCalled()
  })

  it('closes only from its buttons when not dismissable', () => {
    const onClose = renderModal({ dismissable: false })

    fireEvent.keyDown(window, { key: 'Escape' })
    fireEvent.mouseDown(screen.getByRole('dialog').parentElement!)
    expect(onClose).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalledOnce()
  })
})

describe('Table', () => {
  const rows = (n: number) =>
    Array.from({ length: n }, (_, i) => (
      <Tr key={i}>
        <Td>Row {i + 1}</Td>
        <Td>{i}</Td>
      </Tr>
    ))

  it('lets the page scroll, its headings sticking to the top of the window', () => {
    render(<Table columns={[{ label: 'Name', sortKey: 'name' }, { label: 'Amount' }]} onSort={() => {}}>{rows(2)}</Table>)

    expect(screen.getByRole('columnheader', { name: 'Name' })).toHaveClass('sticky', 'top-[var(--header-h,0px)]')
    expect(screen.getByRole('columnheader', { name: 'Amount' })).toHaveClass('sticky', 'top-[var(--header-h,0px)]')
    expect(screen.getByRole('table').parentElement!.parentElement).toHaveClass('overflow-x-clip')
  })

  it('marks the row under the pointer unless highlight is off', () => {
    const { container, rerender } = render(<Table columns={[{ label: 'Name' }]}>{rows(2)}</Table>)
    expect(container.querySelector('.bg-accent-soft\\/50')).not.toBeNull()

    rerender(<Table columns={[{ label: 'Name' }]} highlight={false}>{rows(2)}</Table>)
    expect(container.querySelector('.bg-accent-soft\\/50')).toBeNull()
  })

  it('keeps its footer (the pages) at the bottom of the window while the table is in view', () => {
    render(<Table columns={[{ label: 'Name' }]} footer={<nav aria-label="Pages">1 of 3</nav>}>{rows(2)}</Table>)
    expect(screen.getByRole('navigation', { name: 'Pages' }).parentElement).toHaveClass('sticky', 'bottom-0')
  })

  it('sorts by a column heading and marks the sort', () => {
    const onSort = vi.fn()
    render(
      <Table
        columns={[{ label: 'Name', sortKey: 'name' }, { label: 'Amount', sortKey: 'amount', align: 'right' }, { label: 'Notes' }]}
        sort={{ col: 'amount', dir: -1 }}
        onSort={onSort}
      >
        {rows(2)}
      </Table>,
    )

    const heading = (name: string) => screen.getByRole('button', { name }).closest('th')
    expect(heading('Sort by Amount')).toHaveAttribute('aria-sort', 'descending')
    expect(heading('Sort by Name')).toHaveAttribute('aria-sort', 'none')
    expect(screen.getByRole('columnheader', { name: 'Notes' })).not.toHaveAttribute('aria-sort')

    fireEvent.click(screen.getByRole('button', { name: 'Sort by Name' }))
    expect(onSort).toHaveBeenCalledWith('name')
  })

  it('sizes the columns by their headings when fixed', () => {
    const { rerender } = render(<Table columns={[{ label: 'Name', className: 'w-40' }, { label: 'Amount' }]}>{rows(1)}</Table>)
    expect(screen.getByRole('table')).not.toHaveClass('table-fixed')

    rerender(<Table fixed columns={[{ label: 'Name', className: 'w-40' }, { label: 'Amount' }]}>{rows(1)}</Table>)
    expect(screen.getByRole('table')).toHaveClass('table-fixed')
    expect(screen.getByRole('columnheader', { name: 'Name' })).toHaveClass('w-40')
  })

  it('marks an ascending sort', () => {
    render(
      <Table columns={[{ label: 'Name', sortKey: 'name' }]} sort={{ col: 'name', dir: 1 }} onSort={() => {}}>
        {rows(1)}
      </Table>,
    )

    expect(screen.getByRole('button', { name: 'Sort by Name' }).closest('th')).toHaveAttribute('aria-sort', 'ascending')
  })

  it('loads a long list in steps', () => {
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        observe() {}
        disconnect() {}
      },
    )
    render(
      <Table columns={[{ label: 'Name' }, { label: 'Amount' }]} lazy={50}>
        {rows(120)}
      </Table>,
    )

    expect(screen.getAllByRole('row')).toHaveLength(51)
    expect(screen.getByText(/^Showing/)).toHaveTextContent('Showing 50 of 120')

    fireEvent.click(screen.getByRole('button', { name: 'Load 50 more' }))
    expect(screen.getAllByRole('row')).toHaveLength(101)

    fireEvent.click(screen.getByRole('button', { name: 'Load 20 more' }))
    expect(screen.getAllByRole('row')).toHaveLength(121)
    expect(screen.getByText('End of the list')).toBeInTheDocument()
  })
})

describe('LazyFooter', () => {
  it('shows nothing for a list of one step', () => {
    const { container } = render(<LazyFooter shown={20} total={20} step={50} more={() => {}} sentinel={() => {}} />)

    expect(container).toBeEmptyDOMElement()
  })
})

describe('Pagination', () => {
  it('shows which rows are on the page and moves between pages', () => {
    const onPage = vi.fn()
    render(<Pagination page={2} pageSize={30} total={230} onPage={onPage} />)

    expect(screen.getByRole('navigation', { name: 'Pages' })).toHaveTextContent('31–60 of 230')
    fireEvent.click(screen.getByRole('button', { name: 'Previous page' }))
    expect(onPage).toHaveBeenLastCalledWith(1)
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
    expect(onPage).toHaveBeenLastCalledWith(3)
  })

  it('turns off the arrows at the first and last page', () => {
    const { rerender } = render(<Pagination page={1} pageSize={30} total={70} onPage={() => {}} />)
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Next page' })).toBeEnabled()

    rerender(<Pagination page={3} pageSize={30} total={70} onPage={() => {}} />)
    expect(screen.getByRole('navigation', { name: 'Pages' })).toHaveTextContent('61–70 of 70 rows')
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled()
  })

  it('offers the first, the last and the pages near the current one', () => {
    const onPage = vi.fn()
    render(<Pagination page={6} pageSize={10} total={200} onPage={onPage} noun="invoices" />)

    expect(screen.getByRole('navigation', { name: 'Pages' })).toHaveTextContent('51–60 of 200 invoices')
    expect(screen.getAllByRole('button', { name: /^Page / }).map((b) => b.textContent)).toEqual(['1', '4', '5', '6', '7', '8', '20'])
    expect(screen.getByRole('button', { name: 'Page 6' })).toHaveAttribute('aria-current', 'page')
    fireEvent.click(screen.getByRole('button', { name: 'Page 20' }))
    expect(onPage).toHaveBeenLastCalledWith(20)
  })

  it('shows nothing when the list fits on the smallest page', () => {
    const { container } = render(<Pagination page={1} pageSize={50} total={20} sizes={[25, 50]} onPage={() => {}} onPageSize={() => {}} />)

    expect(container).toBeEmptyDOMElement()
  })

  it('changes the number of rows per page', () => {
    const onPageSize = vi.fn()
    render(<Pagination page={1} pageSize={25} total={230} sizes={[25, 50, 100]} onPage={() => {}} onPageSize={onPageSize} />)

    fireEvent.click(screen.getByRole('button', { name: 'Rows per page' }))
    fireEvent.click(screen.getByRole('option', { name: '50' }))

    expect(onPageSize).toHaveBeenCalledWith(50)
  })
})

describe('Tag', () => {
  it('shows the name with the code and detail under it', () => {
    render(<Tag name="Website" code="WEB" color="#2563EB" detail="Northwind" />)
    expect(screen.getByText('Website')).toBeInTheDocument()
    expect(screen.getByText('WEB').parentElement).toHaveTextContent('WEB · Northwind')
  })

  it('puts the code on the line of the name when inline', () => {
    render(<Tag name="Website" code="WEB" color="#2563EB" layout="inline" />)
    expect(screen.getByText('Website').parentElement).toHaveTextContent('WebsiteWEB')
  })

  it('leaves out the second line without a code or detail', () => {
    render(<Tag name="Unassigned" />)
    expect(screen.getByText('Unassigned').parentElement?.childElementCount).toBe(1)
  })
})

describe('Badge', () => {
  it('shows a dot by default and an icon in its place', () => {
    const { container, rerender } = render(<Badge tone="green">Paid</Badge>)
    expect(container.querySelector('.rounded-full.size-1\\.5')).toBeInTheDocument()
    rerender(<Badge tone="green" icon={Check}>Paid</Badge>)
    expect(container.querySelector('svg')).toBeInTheDocument()
    expect(container.querySelector('.size-1\\.5')).not.toBeInTheDocument()
  })

  it('takes the fill of its variant and its shape', () => {
    render(<Badge tone="red" variant="solid" shape="square" dot={false}>Overdue</Badge>)
    const badge = screen.getByText('Overdue')
    expect(badge).toHaveClass('bg-bad-solid', 'rounded-chip')
    expect(badge.childElementCount).toBe(0)
  })
})

describe('BarList with the default format', () => {
  it('writes the plain number and names it for screen readers by its text', () => {
    render(<BarList total={1500} items={[{ key: 'a', name: 'Alpha', value: 1200 }]} />)
    expect(screen.getByRole('listitem')).toHaveTextContent('1,200 80%')
    expect(screen.getByRole('progressbar', { name: 'Alpha' })).toHaveAttribute('aria-valuetext', '1,200')
  })
})

describe('Figure units', () => {
  it('puts a one-letter unit against the number and keeps a space before a word', () => {
    const { container, rerender } = render(<Figure value="36.5" unit="h" />)
    expect(container.firstElementChild).not.toHaveClass('gap-1')
    rerender(<Figure value="12" unit="people" />)
    expect(container.firstElementChild).toHaveClass('gap-1')
  })
})

describe('Textarea autosize', () => {
  it('grows with its text up to maxRows', () => {
    render(<Textarea aria-label="Note" autosize maxRows={3} defaultValue="" />)
    const box = screen.getByRole('textbox', { name: 'Note' })
    // jsdom has no layout: 20px lines (the fallback) and padding read as 0
    Object.defineProperty(box, 'scrollHeight', { configurable: true, value: 200 })
    fireEvent.input(box, { target: { value: 'a\nb\nc\nd\ne' } })
    expect(box.style.height).toBe('60px')
    expect(box.style.overflowY).toBe('auto')
  })
})

describe('Button icons', () => {
  it('draws icon before and iconEnd after the label, sized to the button', () => {
    const { container } = render(<><Button icon={Plus} iconEnd={ArrowRight}>Next</Button><Button size="sm" icon={Plus}>Add</Button></>)
    const [md, sm] = Array.from(container.querySelectorAll('button'))
    const icons = md!.querySelectorAll('svg')
    expect(icons).toHaveLength(2)
    expect(icons[0]!.getAttribute('class')).toContain('size-4')
    expect(md!.textContent).toBe('Next')
    expect(icons[0]!.compareDocumentPosition(icons[1]!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(sm!.querySelector('svg')!.getAttribute('class')).toContain('size-3.5')
  })

  it('gives an icon button its icon and name', () => {
    render(<IconButton label="Add" icon={Plus} />)
    const button = screen.getByRole('button', { name: 'Add' })
    expect(button.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true')
  })
})

describe('Skeleton sizes', () => {
  it('is a full-width 12px line by default', () => {
    const { container } = render(<Skeleton />)
    const el = container.firstElementChild as HTMLElement
    expect(el.style.width).toBe('100%')
    expect(el.style.height).toBe('12px')
  })

  it('takes a width, a height and a circle, which is as wide as it is tall', () => {
    const { container } = render(<><Skeleton width={160} height={16} /><Skeleton shape="circle" height={40} /></>)
    const [line, circle] = Array.from(container.children) as [HTMLElement, HTMLElement]
    expect(line.style.width).toBe('160px')
    expect(line.style.height).toBe('16px')
    expect(circle.style.width).toBe('40px')
    expect(circle.className).toContain('rounded-full')
  })

  it('leaves the size to a className when one is given', () => {
    const { container } = render(<Skeleton className="h-3 w-1/2" />)
    expect((container.firstElementChild as HTMLElement).style.width).toBe('')
  })
})

describe('Table cells, widths, totals and a pinned column', () => {
  it('aligns a numeric cell right in equal-width digits, and heads a row with Th', () => {
    render(<Table columns={[{ label: 'Person', width: 224 }, { label: 'Orders', align: 'right', width: '25%' }]} pinFirst totals={<Tr><Th>Total</Th><Td numeric>12</Td></Tr>}>
      {[<Tr key="a"><Th>Ada</Th><Td numeric>12</Td></Tr>]}
    </Table>)
    const header = screen.getByRole('rowheader', { name: 'Ada' })
    expect(header.getAttribute('scope')).toBe('row')
    const cell = screen.getAllByRole('cell', { name: '12' })[0]!
    expect(cell.className).toContain('text-right')
    expect(cell.className).toContain('tabular-nums')
    expect(screen.getByRole('columnheader', { name: 'Person' }).style.width).toBe('224px')
    expect(screen.getByRole('columnheader', { name: 'Orders' }).style.width).toBe('25%')
    const table = screen.getByRole('table')
    expect(table.className).toContain('translate-x-[var(--sx,0px)]')
    expect(table.querySelector('tfoot')!.textContent).toBe('Total12')
  })

  it('aligns a cell without numbers', () => {
    render(<table><tbody><tr><Td align="center">Paid</Td></tr></tbody></table>)
    expect(screen.getByRole('cell').className).toContain('text-center')
  })
})

describe('Progress, StatColumns and Refreshing sizes', () => {
  it('takes a bar thickness', () => {
    const { container } = render(<Progress value={0.5} size="lg" />)
    expect(container.querySelector('.bg-track')!.className).toContain('h-3')
  })

  it('takes a width for the columns', () => {
    const { container } = render(<StatColumns data={[1, 2]} width={72} />)
    expect((container.firstElementChild as HTMLElement).style.width).toBe('72px')
  })

  it('takes a gap between its children', () => {
    const { container } = render(<Refreshing active={false} gap={4}><p>A</p></Refreshing>)
    expect(container.firstElementChild!.className).toContain('gap-4')
  })
})

describe('Card padding and grow', () => {
  it('takes a top and bottom padding apart from the sides, and fills the space around it with grow', () => {
    const { container } = render(<Card title="Orders" paddingY={2} grow footer={<button type="button">Open</button>}><p>Body</p></Card>)
    const card = container.querySelector('section')!
    expect(card.className).toContain('flex-1')
    const body = screen.getByText('Body').parentElement!
    for (const cls of ['px-5', 'py-2', 'flex-1']) expect(body.className).toContain(cls)
    expect(screen.getByRole('button', { name: 'Open' }).parentElement!.className).not.toContain('flex-1')
  })
})

