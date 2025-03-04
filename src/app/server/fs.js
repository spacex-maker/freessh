/**
 * 子进程中的文件系统操作处理
 */

import { fsExport as fs } from '../lib/fs.js'

/**
 * 处理文件系统相关的WebSocket请求
 * @param {WebSocket} ws WebSocket实例
 * @param {Object} msg 消息对象，包含id、args和func属性
 */
export default function handleFs (ws, msg) {
  const { id, args, func } = msg
  // 执行文件系统操作并返回结果
  fs[func](...args)
    .then(data => {
      ws.s({
        id,
        data
      })
    })
    .catch(err => {
      ws.s({
        id,
        error: {
          message: err.message,
          stack: err.stack
        }
      })
    })
}
