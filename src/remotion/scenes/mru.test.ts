import { describe, expect, it } from 'vitest'
import { motion, encodeMotion, readMotion, sample, fmt } from './mru'

describe('Modèle pédagogique MRU', () => {
  const m = {origin:50, kmh:72, seconds:15}
  it('conserve les paramètres de la scène', () => {
    expect(readMotion(encodeMotion(m))).toEqual(m)
    expect(readMotion('Le MRU')).toBeNull()
    expect(readMotion('MRU · 0 m · 80 km/h · 15 s\nConclusion')).toBeNull()
  })
  it('distingue position et distance', () => {
    expect(sample(m,0)).toMatchObject({x:50, distance:0, position:0})
    expect(sample(m,0.5)).toMatchObject({x:200, distance:150, t:7.5})
    expect(sample(m,1)).toMatchObject({x:350, distance:300, position:1})
  })
  it('conserve une distance positive au retour', () => {
    expect(sample({...m,kmh:-72},1)).toMatchObject({x:-250,distance:300,position:0,initial:1})
  })
  it('garde la voiture immobile sans division par zéro', () => {
    expect(sample({...m,kmh:0},1)).toMatchObject({x:50,distance:0,position:0.5})
  })
  it('valide les limites et les décimales', () => {
    expect(motion(0,Infinity,2)).toBeNull()
    expect(motion(0,1,301)).toBeNull()
    expect(motion(0,1,0)).toBeNull()
    expect(motion(10001,1,5)).toBeNull()
    expect(motion(-10.5,3.6,1.5)).toBeTruthy()
    expect(fmt(7.5)).toBe('7,5')
  })
})
