import { createContext, useContext, type AnchorHTMLAttributes, type ComponentType, type ReactNode, type Ref } from 'react'

/** The props every link of the components gets: `to` is the address. */
export interface LinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  to: string
  ref?: Ref<HTMLAnchorElement>
}

export type LinkComponent = ComponentType<LinkProps>

export interface Routing {
  /** Renders links; a router's own link keeps navigation inside the app. */
  link: LinkComponent
  /** Opens an address from code (the command palette, keyboard shortcuts). */
  navigate: (to: string) => void
}

function PlainLink({ to, ...props }: LinkProps) {
  return <a href={to} {...props} />
}

const DEFAULT: Routing = {
  link: PlainLink,
  navigate: (to) => window.location.assign(to),
}

const RoutingContext = createContext<Routing>(DEFAULT)

/**
 * Tells the components how the app moves between pages. Without it links are plain anchors and navigation loads the
 * page. With a router, pass its link component and navigate function:
 *
 * ```tsx
 * <RoutingProvider link={RouterLink} navigate={navigate}>
 * ```
 */
export function RoutingProvider({ link = DEFAULT.link, navigate = DEFAULT.navigate, children }: Partial<Routing> & { children: ReactNode }) {
  return <RoutingContext.Provider value={{ link, navigate }}>{children}</RoutingContext.Provider>
}

export const useRouting = (): Routing => useContext(RoutingContext)

/** A link through the app's router (see RoutingProvider), or a plain anchor. */
export function Link(props: LinkProps) {
  const { link: Component } = useRouting()
  return <Component {...props} />
}
