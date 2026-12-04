import type { JSX as ReactJSX } from 'react'

// The Google wrapper still declares its components using the pre-React 19 JSX namespace.
declare global {
  namespace JSX {
    type Element = ReactJSX.Element
  }
}
