/**
 * VNC（虚拟网络计算）终端会话管理类
 * 用于处理VNC远程桌面连接
 */

import _ from 'lodash'
import log from '../common/log.js'
import { TerminalBase } from './session-base.js'
import net from 'net'
import proxySock from './socks.js'
import uid from '../common/uid.js'
import { terminalSsh } from './session-ssh.js'
import globalState from './global-state.js'

/**
 * 获取可用端口
 * @param {number} fromPort 起始端口号
 * @returns {Promise<number>} 可用端口号
 */
function getPort (fromPort = 120023) {
  return new Promise((resolve, reject) => {
    require('find-free-port')(fromPort, '127.0.0.1', function (err, freePort) {
      if (err) {
        reject(err)
      } else {
        resolve(freePort)
      }
    })
  })
}

class TerminalVnc extends TerminalBase {
  /**
   * 初始化VNC会话
   * @returns {Promise<TerminalVnc>} VNC会话实例
   */
  init = async () => {
    // 在全局状态中注册终端
    globalState.setSession(this.initOptions.sessionId, {
      id: this.initOptions.sessionId,
      sftps: {},
      terminals: {
        [this.pid]: this
      }
    })
    return Promise.resolve(this)
  }

  /**
   * 启动VNC连接
   * @param {number} width 屏幕宽度
   * @param {number} height 屏幕高度
   */
  start = async (width, height) => {
    if (this.isRunning) {
      return
    }
    this.isRunning = true
    if (this.channel) {
      this.channel.close()
      delete this.channel
    }
    const {
      host,
      port
    } = this.initOptions
    // 建立连接
    const info = await this.hop()
    const target = net.createConnection({
      port,
      host,
      ...info
    })
    this.channel = target
    target.on('data', this.onData)
    target.on('end', this.kill)
    target.on('error', this.onError)

    this.ws.on('message', this.onMsg)
    this.ws.on('close', this.kill)
    this.width = width
    this.height = height
  }

  /**
   * 处理SSH跳板机连接
   * @returns {Promise<Object>} 代理配置信息
   */
  hop = async () => {
    const {
      host,
      port,
      proxy,
      readyTimeout,
      connectionHoppings
    } = this.initOptions
    // 如果没有跳板机配置，直接返回代理配置
    if (!connectionHoppings || !connectionHoppings.length) {
      return proxy
        ? await proxySock({
          readyTimeout,
          host,
          port,
          proxy
        })
        : undefined
    }
    // 处理跳板机连接
    const hop = connectionHoppings.pop()
    const fp = await getPort(12023)
    const initOpts = {
      connectionHoppings,
      hasHopping: true,
      ...hop,
      cols: 80,
      rows: 24,
      term: 'xterm-256color',
      saveTerminalLogToFile: false,
      id: uid(),
      enableSsh: true,
      encode: 'utf-8',
      envLang: 'en_US.UTF-8',
      proxy,
      sessionId: uid(),
      sshTunnels: [
        {
          sshTunnel: 'dynamicForward',
          sshTunnelLocalHost: '127.0.0.1',
          sshTunnelLocalPort: fp,
          id: uid()
        }
      ]
    }
    this.ssh = await terminalSsh(initOpts)
    const proxyA = `socks5://127.0.0.1:${fp}`
    return proxySock({
      readyTimeout,
      host,
      port,
      proxy: proxyA
    })
  }

  /**
   * 处理WebSocket消息
   * @param {string|Buffer} msg 消息数据
   */
  onMsg = (msg) => {
    this.channel.write(msg)
  }

  /**
   * 处理VNC数据
   * @param {Buffer} data VNC数据
   */
  onData = (data) => {
    try {
      this.ws?.send(data)
    } catch (e) {
      log.error('vnc connection send data error', e)
    }
  }

  /**
   * 调整窗口大小（VNC暂不支持）
   */
  resize () {
    // VNC暂不支持动态调整大小
  }

  /**
   * 处理连接错误
   * @param {Error} err 错误对象
   */
  onError = (err) => {
    log.error('vnc error', err)
    this.kill()
  }

  /**
   * 测试VNC连接
   * @returns {Promise<boolean>} 测试结果
   */
  test = async () => {
    return new Promise((resolve, reject) => {
      const {
        host,
        port
      } = this.initOptions
      return this.hop()
        .then(info => {
          net.createConnection({
            port,
            host,
            ...info
          }, () => {
            resolve(true)
          })
        })
        .catch(err => reject(err))
    })
  }

  /**
   * 终止VNC会话
   */
  kill = () => {
    log.debug('Closed vnc session ' + this.pid)
    if (this.ws) {
      this.ws.close()
      delete this.ws
    }
    if (this.ssh) {
      this.ssh.kill()
      delete this.ssh
    }
    this.channel && this.channel.end()
    if (this.sessionLogger) {
      this.sessionLogger.destroy()
    }
    const inst = globalState.getSession(this.initOptions.sessionId)
    if (!inst) {
      return
    }
    delete inst.terminals[this.pid]
    if (
      _.isEmpty(inst.terminals)
    ) {
      globalState.removeSession(this.initOptions.sessionId)
    }
  }
}

/**
 * 创建VNC终端实例
 * @param {Object} initOptions 初始化选项
 * @param {WebSocket} ws WebSocket实例
 * @returns {Promise<TerminalVnc>} VNC终端实例
 */
export const terminalVnc = async function (initOptions, ws) {
  const term = new TerminalVnc(initOptions, ws)
  await term.init()
  return term
}

/**
 * 测试VNC连接
 * @param {Object} options 连接选项
 * @returns {Promise<boolean>} 测试结果
 */
export const testConnectionVnc = (options) => {
  const inst = new TerminalVnc(options, undefined, true)
  return inst.test()
    .then(() => {
      inst.kill()
      return true
    })
    .catch(() => {
      inst.kill()
      return false
    })
}
