import app from './app'
import { config, printConfig } from './config'

printConfig()

app.listen(config.port, '0.0.0.0', () => {
  console.log(`[server] MINISO 种草机已启动: http://0.0.0.0:${config.port}`)
  console.log(`[server] 健康检查: http://localhost:${config.port}/health`)
})
