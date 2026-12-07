import { useTheme } from '../lib/theme'

/**
 * The Light and Dark switch. A pill with a sun that turns into a moon as it slides across: the sun's rays fold away and
 * craters appear, a pale sky with clouds becomes a night sky with twinkling stars. The artwork has its own fixed colors
 * (see `.theme-switch` in base.css) so it reads the same in either theme. Pressing it also plays the page reveal that
 * opens from the thumb (lib/theme.ts). One Tab stop; Space or Enter switches it.
 */
export default function ThemeSwitch() {
  const { theme, setTheme } = useTheme()
  const dark = theme === 'dark'
  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="Appearance: dark mode"
      title={dark ? 'Switch to light' : 'Switch to dark'}
      data-dark={dark ? 'true' : 'false'}
      className="theme-switch"
      onClick={() => setTheme(dark ? 'light' : 'dark')}
    >
      <span className="ts-night" aria-hidden />
      <span className="ts-stars" aria-hidden>
        <i /><i /><i /><i /><i />
      </span>
      <span className="ts-clouds" aria-hidden>
        <i /><i /><i />
      </span>
      <span className="ts-thumb" aria-hidden>
        <svg viewBox="0 0 28 28" width="28" height="28">
          <g className="ts-rays">
            {Array.from({ length: 8 }, (_, i) => (
              <line key={i} x1="14" y1="1.8" x2="14" y2="4.4" transform={`rotate(${i * 45} 14 14)`} />
            ))}
          </g>
          <circle className="ts-disc" cx="14" cy="14" r="8.2" />
          <g className="ts-craters">
            <circle cx="11.4" cy="11.6" r="1.9" />
            <circle cx="16.6" cy="15.8" r="1.5" />
            <circle cx="11.9" cy="17.2" r="1.1" />
          </g>
        </svg>
      </span>
    </button>
  )
}
