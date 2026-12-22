import { expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { SecondsField } from './SecondsField'
it('convertit les secondes, respecte les limites et ignore une saisie vide', () => {
  const commit = vi.fn()
  render(<SecondsField value={5000} min={0.1} max={300} commit={commit} />)
  const field = screen.getByRole<HTMLInputElement>('spinbutton')
  expect(field.value).toBe('5')
  fireEvent.change(field, { target: { value: '' } }); fireEvent.blur(field)
  expect(field.value).toBe('5'); expect(commit).not.toHaveBeenCalled()
  fireEvent.change(field, { target: { value: '7.25' } }); fireEvent.keyDown(field, { key: 'Enter' })
  expect(commit).toHaveBeenLastCalledWith(7250)
  fireEvent.change(field, { target: { value: '900' } }); fireEvent.blur(field)
  expect(commit).toHaveBeenLastCalledWith(300000)
})
