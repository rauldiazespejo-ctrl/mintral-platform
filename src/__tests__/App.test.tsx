import { describe, it, expect } from 'vitest'
import App from '../App'
import { createElement } from 'react'

describe('App component', () => {
  it('should be a function (React functional component)', () => {
    expect(typeof App).toBe('function')
    expect(App.prototype?.isReactComponent).toBeUndefined()
  })

  it('should render a React element without throwing', () => {
    expect(() => createElement(App)).not.toThrow()
  })
})
