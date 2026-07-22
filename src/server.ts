// tsx ==> só pra ambiente de desenvolvimento

import { app } from './app.js'
import { env } from './env'

app
  .listen({
    port: env.PORT,
  })
  .then(() => {
    console.log('http server runing')
  })
