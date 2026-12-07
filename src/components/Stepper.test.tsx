import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Step, Stepper } from './Stepper'

const steps = (
  <>
    <Step step={0} label="Cart" />
    <Step step={1} label="Shipping" description="Where it goes" />
    <Step step={2} label="Payment" disabled />
    <Step step={3} label="Review" />
  </>
)

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

/** A ResizeObserver whose frame is always `width` pixels wide. */
function stubWidth(width: number) {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  )
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(width)
}

describe('Stepper', () => {
  it('lists the steps in order and marks done, current and upcoming', () => {
    render(<Stepper activeStep={1} label="Checkout">{steps}</Stepper>)

    const list = screen.getByRole('list', { name: 'Checkout' })
    const items = within(list).getAllByRole('listitem')
    expect(items).toHaveLength(4)
    expect(items[0]).toHaveAttribute('data-progress', 'done')
    expect(items[0]).toHaveTextContent('Cart(completed)')
    expect(items[1]).toHaveAttribute('aria-current', 'step')
    expect(items[1]).toHaveTextContent('Where it goes')
    expect(items[3]).toHaveTextContent('Review(not started)')
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('makes each step a button with onStepClick, and a disabled step does not act', () => {
    const onStepClick = vi.fn()
    render(<Stepper activeStep={1} onStepClick={onStepClick}>{steps}</Stepper>)

    fireEvent.click(screen.getByRole('button', { name: /Cart/ }))
    expect(onStepClick).toHaveBeenCalledWith(0)

    const payment = screen.getByRole('button', { name: /Payment/ })
    expect(payment).toHaveAttribute('aria-disabled', 'true')
    fireEvent.click(payment)
    expect(onStepClick).toHaveBeenCalledTimes(1)

    expect(screen.getByRole('button', { name: /Shipping/ })).toHaveAttribute('aria-current', 'step')
  })

  it('keeps focus on a step button when the step changes', () => {
    const { rerender } = render(<Stepper activeStep={1} onStepClick={() => {}}>{steps}</Stepper>)
    const cart = screen.getByRole('button', { name: /Cart/ })
    cart.focus()
    rerender(<Stepper activeStep={0} onStepClick={() => {}}>{steps}</Stepper>)
    expect(screen.getByRole('button', { name: /Cart/ })).toBe(cart)
    expect(cart).toHaveFocus()
  })

  it('reads a step state out and gives it an icon instead of the number', () => {
    render(
      <Stepper activeStep={1}>
        <Step step={0} label="Details" />
        <Step step={1} label="Payment" state="bad" />
        <Step step={2} label="Review" />
      </Stepper>,
    )
    const payment = screen.getAllByRole('listitem')[1]!
    expect(payment).toHaveTextContent('Payment(has a problem)')
    expect(payment.querySelector('.step-indicator')).not.toHaveTextContent('2')
  })

  it('shows Optional after the label and content under a vertical step', () => {
    render(
      <Stepper activeStep={0} orientation="vertical" track="on-track">
        <Step step={0} label="Team" optional endContent={<span>3 people</span>}>
          <input aria-label="Team name" />
        </Step>
        <Step step={1} label="Invite" />
      </Stepper>,
    )
    expect(screen.getByText('Optional')).toBeInTheDocument()
    expect(screen.getByText('3 people')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Team name' })).toBeVisible()
  })

  it('throws when a Step is outside a Stepper', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => render(<Step step={0} label="Alone" />)).toThrow('Step must be inside a Stepper')
  })

  describe('when narrow', () => {
    it('hides the labels from view, keeps them for screen readers and shows the current step', () => {
      stubWidth(200)
      render(<Stepper activeStep={1} onStepClick={() => {}}>{steps}</Stepper>)

      expect(screen.getAllByRole('listitem')[1]).toHaveTextContent('Shipping')
      expect(screen.getByText('Step 2 of 4')).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /^Shipping/ })).not.toBeInTheDocument()
    })

    it('moves with Previous and Next and skips a disabled step', () => {
      stubWidth(200)
      const onStepClick = vi.fn()
      render(<Stepper activeStep={1} onStepClick={onStepClick}>{steps}</Stepper>)

      fireEvent.click(screen.getByRole('button', { name: 'Previous step: Cart' }))
      expect(onStepClick).toHaveBeenLastCalledWith(0)
      fireEvent.click(screen.getByRole('button', { name: 'Next step: Review' }))
      expect(onStepClick).toHaveBeenLastCalledWith(3)
    })

    it('shows the label alone or nothing, as asked', () => {
      stubWidth(200)
      const { rerender } = render(<Stepper activeStep={1} narrow="label" onStepClick={() => {}}>{steps}</Stepper>)
      expect(screen.getByText('Step 2 of 4')).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /Next step/ })).not.toBeInTheDocument()

      rerender(<Stepper activeStep={1} narrow="none">{steps}</Stepper>)
      expect(screen.queryByText('Step 2 of 4')).not.toBeInTheDocument()
    })

    it('keeps every label when each step has room', () => {
      stubWidth(800)
      render(<Stepper activeStep={1}>{steps}</Stepper>)
      expect(screen.queryByText('Step 2 of 4')).not.toBeInTheDocument()
    })
  })
})
