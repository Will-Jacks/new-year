import { expect, test } from 'vitest'
import { calcularAcerto } from './acerto'

const ana = { id: 'a', nome: 'Ana' }
const bruno = { id: 'b', nome: 'Bruno' }
const caio = { id: 'c', nome: 'Caio' }
const duda = { id: 'd', nome: 'Duda' }
const pagou = (participante_id: string, valor_centavos: number) => ({ participante_id, valor_centavos })

function calcular(...args: Parameters<typeof calcularAcerto>) {
  const acerto = calcularAcerto(...args)
  const soma = (campo: 'parte' | 'saldo') => acerto.pessoas.reduce((s, p) => s + p[campo], 0)
  expect(soma('saldo')).toBe(0)
  if (acerto.pessoas.length > 0) expect(soma('parte')).toBe(acerto.total)
  expect(acerto.transferencias.length).toBeLessThanOrEqual(Math.max(acerto.pessoas.length - 1, 0))
  return {
    total: acerto.total,
    partes: acerto.pessoas.map((p) => p.parte),
    transferencias: acerto.transferencias.map((t) => [t.de.nome, t.para.nome, t.valor]),
  }
}

test('divide igualmente, inclusive com quem não pagou', () => {
  const pagamentos = [pagou('a', 30000), pagou('b', 12000), pagou('d', 6000)]
  expect(calcular([ana, bruno, caio, duda], pagamentos)).toEqual({
    total: 48000,
    partes: [12000, 12000, 12000, 12000],
    transferencias: [
      ['Caio', 'Ana', 12000],
      ['Duda', 'Ana', 6000],
    ],
  })
})

test('distribui os centavos que sobram na ordem dos participantes', () => {
  expect(calcular([ana, bruno, caio], [pagou('a', 10000)])).toEqual({
    total: 10000,
    partes: [3334, 3333, 3333],
    transferencias: [
      ['Bruno', 'Ana', 3333],
      ['Caio', 'Ana', 3333],
    ],
  })
})

test('soma vários pagamentos da mesma pessoa e, se todos pagaram igual, não transfere', () => {
  const pagamentos = [pagou('a', 2000), pagou('a', 3000), pagou('b', 5000), pagou('c', 5000)]
  expect(calcular([ana, bruno, caio], pagamentos).transferencias).toEqual([])
})

test('sem pagamentos ou sem participantes', () => {
  expect(calcular([ana, bruno], [])).toEqual({ total: 0, partes: [0, 0], transferencias: [] })
  expect(calcular([], [])).toEqual({ total: 0, partes: [], transferencias: [] })
})

test('vários credores e devedores', () => {
  const pagamentos = [pagou('a', 10001), pagou('b', 7000)]
  expect(calcular([ana, bruno, caio, duda], pagamentos).transferencias).toEqual([
    ['Caio', 'Ana', 4250],
    ['Duda', 'Bruno', 2750],
    ['Duda', 'Ana', 1500],
  ])
})
