import { useGlobalShortcuts } from '../components/ShortcutsDialog'

/** The app-wide keys (Shift+Down and Shift+Up, Alt+Left and Alt+Right, the letters), for tests that press them on a component. */
export function GlobalKeys() {
  useGlobalShortcuts()
  return null
}
