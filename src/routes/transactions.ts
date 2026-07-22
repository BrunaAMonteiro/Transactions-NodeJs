import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { randomUUID } from 'node:crypto'
import { knex } from '../database.js'
import { checkSessionIdExists } from '../middlewares/check-session-id-exists.js'

// Testes automatizados
// unitários: unidade da sua aplicação
// integração: comunicação entre duas ou mais unidades
// e2e - ponta a ponta: simulam um usuário operando na nossa aplicação

// front-end: abre a página de login, figite o texto 'bruna@gmail.com' ...
// back-end: chamadas HTTP, websockets

// Pirâmide de testes: e2e (não dependem de nenhuma tecnologia, não dependem de arquitetura)
// 2000 testes -> Testes e2e => 16min (e2e = testes longos)

// cookies <--> forma da gente manter contexto entre requisições

export async function transactionsRoutes(app: FastifyInstance) {
  // preHendler global para que todas as rotas do arquivo dispare esta function
  app.addHook('preHandler', async (request) => {
    console.log(`[${request.method}] ${request.url}`)
  })

  app.get('/', { preHandler: [checkSessionIdExists] }, async (request) => {
    // const sessionId = request.cookies.sessionId
    const { sessionId } = request.cookies

    const transactions = await knex('transactions')
      .where('session_id', sessionId)
      .select()

    return {
      transactions,
    }
  })

  app.get('/:id', { preHandler: [checkSessionIdExists] }, async (request) => {
    const createSchemaParams = z.object({
      id: z.string().uuid(),
    })
    const { id } = createSchemaParams.parse(request.params)

    const { sessionId } = request.cookies

    const transactions = await knex('transactions')
      .where({
        session_id: sessionId,
        id,
      })
      .first()

    return {
      transactions,
    }
  })

  app.get(
    '/summary',
    { preHandler: [checkSessionIdExists] },
    async (request) => {
      const { sessionId } = request.cookies
      const summary = await knex('transactions')
        .where('session_id', sessionId) // session_id tenha o mesmo sessionId dos cookies
        .sum('amount', { as: 'amount' })
        .first()

      return { summary }
    },
  )

  app.post('/', async (request, reply) => {
    // { title, amount, type: credit or debit }

    const createTransactionBodySchema = z.object({
      // tipando o body
      title: z.string(),
      amount: z.number(),
      type: z.enum(['credit', 'debit']),
    })

    // desestruturação + .parse => valida se o request.body tem os objetos do createTransactionBodySchema se existir coloca na variavel (title, amount, type)

    const { title, amount, type } = createTransactionBodySchema.parse(
      request.body,
    )

    let sessionId = request.cookies.sessionId

    if (!sessionId) {
      sessionId = randomUUID()

      reply.cookie('sessionId', sessionId, {
        path: '/',
        maxAge: 60 * 60 * 24 * 7, // 7 dias 'clean code'
      })
    }

    await knex('transactions').insert({
      id: randomUUID(),
      title,
      amount: type === 'credit' ? amount : amount * -1,
      session_id: sessionId,
    })

    // query builders / orm

    return reply.status(201).send('Transação Criada com Sucesso')
  })
}
