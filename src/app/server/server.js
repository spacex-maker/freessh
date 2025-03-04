/**
 * 服务器主程序
 * 配置和初始化Express应用
 */

import express from 'express'
import { wsRoutes } from '../routes/ws.js'
import { httpRoutes } from '../routes/http.js'
import { applyExtensions } from '../lib/extensions.js'
import morgan from 'morgan'
import {
  isDev,
  cwd
} from '../common/runtime-constants.js'
import { resolve } from 'path'

/**
 * 创建并配置Express应用实例
 * @returns {Promise<express.Application>} 配置好的Express应用实例
 */
export async function createApp () {
  const app = express()
  
  // 配置请求体解析中间件
  app.use(express.urlencoded({ extended: true })) // 解析URL编码的请求体
  app.use(express.json()) // 解析JSON请求体

  // 配置日志中间件
  app.use(morgan(
    ':method :url :status :res[content-length] - :response-time ms'
  ))

  // 配置视图引擎
  app.set('view engine', 'pug')
  app.set(
    'views',
    process.env.VIEW_FOLDER ||
    (
      !isDev
        ? resolve(cwd, 'dist/views')
        : resolve(cwd, 'src/app/views')
    )
  )

  // 禁用X-Powered-By头
  app.set('x-powered-by', false)

  // 配置路由
  httpRoutes(app) // HTTP路由
  wsRoutes(app) // WebSocket路由
  
  // 应用扩展
  await applyExtensions(app)
  
  return app
}
