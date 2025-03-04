/**
 * webview和应用程序之间的通信
 * 在独立进程中运行函数，避免直接使用electron.remote
 */

import { Sftp } from './session-sftp.js'
import {
  sftp,
  transfer,
  onDestroySftp,
  onDestroyTransfer
} from './remote-common.js'
import { Transfer } from './transfer.js'
import fs from './fs.js'
import log from '../common/log.js'
import fetch from './fetch.js'
import sync from './sync.js'
import { verify } from '../lib/jwt.js'
import { runSync } from '../lib/run-sync.js'
import {
  createTerm,
  testTerm,
  resize,
  runCmd,
  toggleTerminalLog,
  toggleTerminalLogTimestamp
} from './terminal-api.js'

const {
  SERVER_USER
} = process.env

/**
 * 为WebSocket添加发送函数
 * @param {WebSocket} ws WebSocket实例
 */
const wsDec = (ws) => {
  // 添加发送JSON数据的便捷方法
  ws.s = msg => {
    try {
      ws.send(JSON.stringify(msg))
    } catch (e) {
      log.error('ws发送错误')
      log.error(e)
    }
  }
  // 添加错误处理
  ws.on('error', log.error)
  // 添加一次性事件监听方法
  ws.once = (callack, id) => {
    const func = (evt) => {
      const arg = JSON.parse(evt.data)
      if (id === arg.id) {
        callack(arg)
        ws.removeEventListener('message', func)
      }
    }
    ws.addEventListener('message', func)
  }
  // 设置保持连接
  ws._socket.setKeepAlive(true, 30 * 1000)
}

/**
 * 验证WebSocket连接
 * @param {Object} req 请求对象
 */
export function verifyWs (req) {
  const { token } = req.query
  const data = verify(token)
  if (SERVER_USER !== data.id) {
    throw new Error('无效请求')
  }
}

/**
 * 初始化WebSocket服务
 * @param {Express} app Express应用实例
 */
export function initWs (app) {
  // SFTP功能
  app.ws('/sftp/:id', (ws, req) => {
    verifyWs(req)
    wsDec(ws)
    const { id } = req.params
    const { sessionId } = req.query
    ws.on('close', () => {
      onDestroySftp(id, sessionId)
    })
    ws.on('message', (message) => {
      const msg = JSON.parse(message)
      const { action } = msg

      // 处理不同的SFTP操作
      if (action === 'sftp-new') {
        // 创建新的SFTP实例
        const { id, sessionId } = msg
        sftp(id, sessionId, new Sftp({
          uid: id,
          sessionId,
          type: 'sftp'
        }))
      } else if (action === 'sftp-func') {
        // 执行SFTP功能
        const { id, args, func, sessionId } = msg
        const uid = func + ':' + id
        const inst = sftp(id, sessionId)
        if (inst) {
          inst[func](...args)
            .then(data => {
              ws.s({
                id: uid,
                data
              })
            })
            .catch(err => {
              ws.s({
                id: uid,
                error: {
                  message: err.message,
                  stack: err.stack
                }
              })
            })
        }
      } else if (action === 'sftp-destroy') {
        // 销毁SFTP实例
        const { id, sessionId } = msg
        ws.close()
        onDestroySftp(id, sessionId)
      }
    })
  })

  // 文件传输功能
  app.ws('/transfer/:id', (ws, req) => {
    verifyWs(req)
    wsDec(ws)
    const { id } = req.params
    const { sessionId, sftpId } = req.query
    ws.on('close', () => {
      onDestroyTransfer(id, sftpId, sessionId)
    })
    ws.on('message', (message) => {
      const msg = JSON.parse(message)
      const { action } = msg

      // 处理不同的传输操作
      if (action === 'transfer-new') {
        // 创建新的传输实例
        const { sftpId, id, sessionId } = msg
        const opts = Object.assign({}, msg, {
          sftp: sftp(sftpId, sessionId).sftp,
          sftpId,
          sessionId,
          ws
        })
        transfer(id, sftpId, sessionId, new Transfer(opts))
      } else if (action === 'transfer-func') {
        // 执行传输功能
        const { id, func, args, sftpId, sessionId } = msg
        if (func === 'destroy') {
          return onDestroyTransfer(id, sftpId, sessionId)
        }
        transfer(id, sftpId, sessionId)[func](...args)
      }
    })
  })

  // 通用功能
  app.ws('/common/s', (ws, req) => {
    verifyWs(req)
    wsDec(ws)
    ws.on('message', async (message) => {
      try {
        const msg = JSON.parse(message)
        const { action } = msg
        // 处理不同的通用操作
        if (action === 'fetch') {
          fetch(ws, msg)
        } else if (action === 'sync') {
          sync(ws, msg)
        } else if (action === 'fs') {
          fs(ws, msg)
        } else if (action === 'create-terminal') {
          createTerm(ws, msg)
        } else if (action === 'test-terminal') {
          testTerm(ws, msg)
        } else if (action === 'resize-terminal') {
          resize(ws, msg)
        } else if (action === 'toggle-terminal-log') {
          toggleTerminalLog(ws, msg)
        } else if (action === 'toggle-terminal-log-timestamp') {
          toggleTerminalLogTimestamp(ws, msg)
        } else if (action === 'run-cmd') {
          runCmd(ws, msg)
        } if (action === 'runSync') {
          runSync(ws, msg)
        }
      } catch (e) {
        log.error(e)
      }
    })
  })
}
