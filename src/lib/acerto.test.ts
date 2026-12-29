import { expect, test } from 'vitest'
import { calcularAcerto } from './acerto'

const ana = { id: 'a', nome: 'Ana' }
const bruno = { id: 'b', nome: 'Bruno' }
const caio = { id: 'c', nome: 'Caio' }
const duda = { id: 'd', nome: 'Duda' }
const pagou = (participante_id: string, valor_centavos: number, dividido_por: string[] | null = null) => ({
  participante_id,
  valor_centavos,
  dividido_por,
})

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

test('divide a compra só entre quem participou', () => {
  const pagamentos = [pagou('a', 40000), pagou('b', 6000, ['b', 'c'])]
  expect(calcular([ana, bruno, caio, duda], pagamentos)).toEqual({
    total: 46000,
    partes: [10000, 13000, 13000, 10000],
    transferencias: [
      ['Caio', 'Ana', 13000],
      ['Duda', 'Ana', 10000],
      ['Bruno', 'Ana', 7000],
    ],
  })
})

test('quem pagou pode não ter participado, e os centavos ficam entre os participantes', () => {
  expect(calcular([ana, bruno, caio, duda], [pagou('a', 1000, ['d', 'b', 'c'])])).toEqual({
    total: 1000,
    partes: [0, 334, 333, 333],
    transferencias: [
      ['Bruno', 'Ana', 334],
      ['Caio', 'Ana', 333],
      ['Duda', 'Ana', 333],
    ],
  })
})

test('marcar todo mundo é igual a não escolher ninguém', () => {
  const todos = ['c', 'a', 'b']
  const pagamentos = [pagou('a', 5000), pagou('b', 5000, todos), pagou('c', 5000)]
  const acerto = calcularAcerto([ana, bruno, caio], pagamentos)
  expect(acerto.transferencias).toEqual([])
  expect(acerto.divisaoIgual).toBe(true)
  expect(calcularAcerto([ana, bruno, caio], [pagou('a', 5000, ['a', 'b'])]).divisaoIgual).toBe(false)
})

test('ignora participantes que não existem mais', () => {
  expect(calcular([ana, bruno], [pagou('a', 1000, ['b', 'x'])]).partes).toEqual([0, 1000])
  expect(calcular([ana, bruno], [pagou('a', 1000, ['x'])]).partes).toEqual([500, 500])
})

const quitou = (de_id: string, para_id: string, valor_centavos: number) => ({ de_id, para_id, valor_centavos })

test('transferência já paga sai da lista e zera os dois saldos', () => {
  const pagamentos = [pagou('a', 9000)]
  const acerto = calcularAcerto([ana, bruno, caio], pagamentos, [quitou('b', 'a', 3000)])
  expect(acerto.total).toBe(9000)
  expect(acerto.pessoas.map((p) => p.saldo)).toEqual([3000, 0, -3000])
  expect(acerto.transferencias.map((t) => [t.de.nome, t.para.nome, t.valor])).toEqual([['Caio', 'Ana', 3000]])
})

test('compra nova depois de quitar cobra só a diferença', () => {
  const pagamentos = [pagou('a', 9000), pagou('a', 300)]
  const quitacoes = [quitou('b', 'a', 3000), quitou('c', 'a', 3000)]
  expect(calcular([ana, bruno, caio], pagamentos, quitacoes).transferencias).toEqual([
    ['Bruno', 'Ana', 100],
    ['Caio', 'Ana', 100],
  ])
})

test('se a compra diminui depois de quitar, quem recebeu devolve', () => {
  expect(calcular([ana, bruno], [pagou('a', 2000)], [quitou('b', 'a', 3000)]).transferencias).toEqual([
    ['Ana', 'Bruno', 2000],
  ])
})
