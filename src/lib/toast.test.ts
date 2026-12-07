import { describe, expect, it, vi } from 'vitest'
import { toast as sonner } from 'sonner'
import { toast } from './toast'

vi.mock('sonner', () => ({
  toast: Object.assign(vi.fn(), {
    success: vi.fn(),
    warning: vi.fn(),
    info: vi.fn(),
    dismiss: vi.fn(),
    error: vi.fn(),
  }),
}))

describe('toast', () => {
  it('shows an error for 10 seconds', () => {
    toast.error('Could not save')
    expect(sonner.error).toHaveBeenCalledWith('Could not save', { duration: 10_000 })
  })

  it('keeps the other options of an error, and a duration given by the caller', () => {
    toast.error('Could not save', { description: 'Try again', duration: 3_000 })
    expect(sonner.error).toHaveBeenCalledWith('Could not save', { description: 'Try again', duration: 3_000 })
  })

  it('passes a plain toast through unchanged', () => {
    toast('Copied', { id: 'copy' })
    expect(sonner).toHaveBeenCalledWith('Copied', { id: 'copy' })
  })

  it('uses sonner for the other kinds', () => {
    expect(toast.success).toBe(sonner.success)
    expect(toast.warning).toBe(sonner.warning)
    expect(toast.info).toBe(sonner.info)
    expect(toast.dismiss).toBe(sonner.dismiss)
  })
})
