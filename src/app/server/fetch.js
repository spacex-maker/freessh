/**
 * 服务器端的网络请求处理
 */

import rp from 'axios'
import { createProxyAgent } from '../lib/proxy-agent.js'

// 禁用默认代理
rp.defaults.proxy = false

/**
 * 执行HTTP请求
 * @param {Object} options 请求配置选项
 * @returns {Promise} 返回请求结果
 */
function fetch (options) {
  return rp(options)
    .then((res) => {
      return res.data
    })
    .catch(error => {
      return {
        error
      }
    })
}

/**
 * WebSocket的HTTP请求处理函数
 * @param {WebSocket} ws WebSocket实例
 * @param {Object} msg 消息对象
 */
export default async function wsFetchHandler (ws, msg) {
  const { id, options, proxy } = msg
  // 创建代理代理（如果需要）
  const agent = createProxyAgent(proxy)
  if (agent) {
    options.httpsAgent = agent
  } else {
    options.proxy = false
  }
  // 执行请求并处理结果
  const res = await fetch(options)
  if (res.error) {
    console.log(res.error)
    ws.s({
      error: res.error.message,
      id
    })
  } else {
    ws.s({
      data: res,
      id
    })
  }
}
