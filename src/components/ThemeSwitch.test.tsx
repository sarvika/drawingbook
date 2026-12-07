import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { THEME_KEY } from '../lib/theme'
import ThemeSwitch from './ThemeSwitch'

describe('ThemeSwitch', () => {
  it('is off in the light theme', () => {
    render(<ThemeSwitch />)

    const toggle = screen.getByRole('switch', { name: 'Appearance: dark mode' })
    expect(toggle).toHaveAttribute('aria-checked', 'false')
    expect(toggle).toHaveAttribute('title', 'Switch to dark')
  })

  it('switches to dark, keeps the choice and themes the page', () => {
    render(<ThemeSwitch />)
    const toggle = screen.getByRole('switch', { name: 'Appearance: dark mode' })

    fireEvent.click(toggle)

    expect(toggle).toHaveAttribute('aria-checked', 'true')
    expect(toggle).toHaveAttribute('title', 'Switch to light')
    expect(localStorage.getItem(THEME_KEY)).toBe('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('switches back to light and forgets the saved choice', () => {
    localStorage.setItem(THEME_KEY, 'dark')
    render(<ThemeSwitch />)
    const toggle = screen.getByRole('switch', { name: 'Appearance: dark mode' })
    expect(toggle).toHaveAttribute('aria-checked', 'true')

    fireEvent.click(toggle)

    expect(toggle).toHaveAttribute('aria-checked', 'false')
    expect(localStorage.getItem(THEME_KEY)).toBeNull()
    expect(document.documentElement.dataset.theme).toBe('light')
  })
})
