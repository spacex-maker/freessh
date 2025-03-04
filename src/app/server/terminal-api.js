/**
 * 终端API模块
 * 提供终端相关的WebSocket接口
 */

import { terminals } from './remote-common.js'
import { terminal, testConnection } from './session.js'
import log from '../common/log.js'

/**
 * 在终端中执行命令
 * @param {WebSocket} ws WebSocket实例
 * @param {Object} msg 消息对象
 */
export async function runCmd (ws, msg) {
  const { id, pid, sessionId, cmd } = msg
  const term = terminals(pid, sessionId)
  let txt = ''
  if (term) {
    txt = await term.runCmd(cmd)
  }
  ws.s({
    id,
    data: txt
  })
}

/**
 * 调整终端大小
 * @param {WebSocket} ws WebSocket实例
 * @param {Object} msg 消息对象
 */
export function resize (ws, msg) {
  const { id, pid, sessionId, cols, rows } = msg
  const term = terminals(pid, sessionId)
  if (term) {
    term.resize(cols, rows)
  }
  ws.s({
    id,
    data: 'ok'
  })
}

/**
 * 切换终端日志记录
 * @param {WebSocket} ws WebSocket实例
 * @param {Object} msg 消息对象
 */
export function toggleTerminalLog (ws, msg) {
  const { id, pid, sessionId } = msg
  const term = terminals(pid, sessionId)
  if (term) {
    term.toggleTerminalLog()
  }
  ws.s({
    id,
    data: 'ok'
  })
}

/**
 * 切换终端日志时间戳
 * @param {WebSocket} ws WebSocket实例
 * @param {Object} msg 消息对象
 */
export function toggleTerminalLogTimestamp (ws, msg) {
  const { id, pid, sessionId } = msg
  const term = terminals(pid, sessionId)
  if (term) {
    term.toggleTerminalLogTimestamp()
  }
  ws.s({
    id,
    data: 'ok'
  })
}

/**
 * 创建新终端
 * @param {WebSocket} ws WebSocket实例
 * @param {Object} msg 消息对象
 */
export function createTerm (ws, msg) {
  const { id, body } = msg
  terminal(body, ws)
    .then(data => {
      ws.s({
        id,
        data: data.pid
      })
    })
    .catch(err => {
      log.error(err)
      ws.s({
        id,
        error: {
          message: err.message,
          stack: err.stack
        }
      })
    })
}

/**
 * 测试终端连接
 * @param {WebSocket} ws WebSocket实例
 * @param {Object} msg 消息对象
 */
export function testTerm (ws, msg) {
  const { id, body } = msg
  testConnection(body)
    .then(data => {
      if (data) {
        ws.s({
          id,
          data
        })
      } else {
        ws.s({
          id,
          error: {
            message: '测试失败',
            stack: '测试失败'
          }
        })
      }
    })
}
