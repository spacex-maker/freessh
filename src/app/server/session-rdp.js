/**
 * RDP（远程桌面协议）会话管理类
 * 用于处理远程桌面连接
 */

import _ from 'lodash'
import log from '../common/log.js'
import rdp from '@electerm/rdpjs'
import { TerminalBase } from './session-base.js'
import { isDev } from '../common/runtime-constants.js'
import globalState from './global-state.js'

class TerminalRdp extends TerminalBase {
  /**
   * 初始化RDP会话
   * @returns {Promise<TerminalRdp>} RDP会话实例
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
   * 启动RDP连接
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
      port,
      ...rest
    } = this.initOptions
    const opts = {
      ...rest,
      logLevel: isDev ? 'DEBUG' : 'ERROR',
      screen: {
        width,
        height
      }
    }
    if (!opts.domain) {
      opts.domain = host
    }
    const channel = rdp.createClient(opts)
      .on('error', this.onError)
      .on('connect', this.onConnect)
      .on('bitmap', this.onBitmap)
      .on('end', this.kill)
      .connect(host, port)
    this.channel = channel
    this.width = width
    this.height = height
  }

  /**
   * 调整窗口大小（RDP暂不支持）
   */
  resize () {
    // RDP暂不支持动态调整大小
  }

  /**
   * 处理连接错误
   * @param {Error} err 错误对象
   */
  onError = (err) => {
    if (err.message.includes('read ECONNRESET')) {
      // 连接重置时尝试重新连接
      this.ws && this.start(
        this.width,
        this.height
      )
    } else {
      log.error('rdp error', err)
    }
  }

  /**
   * 测试RDP连接
   * @returns {Promise<boolean>} 测试结果
   */
  test = async () => {
    return new Promise((resolve, reject) => {
      const {
        host,
        port,
        ...rest
      } = this.initOptions
      const client = rdp.createClient(rest)
        .on('error', (err) => {
          log.error(err)
          reject(err)
        })
        .on('connect', () => {
          resolve(client)
        })
        .connect(host, port)
    })
  }

  /**
   * 处理连接成功
   */
  onConnect = () => {
    this.isRunning = false
    if (this.ws) {
      if (!this.isWsEventRegistered) {
        this.ws.on('message', this.onAction)
        this.ws.on('close', this.kill)
        this.isWsEventRegistered = true
      }
      this.ws.send(
        JSON.stringify(
          {
            action: 'session-rdp-connected',
            ..._.pick(this.initOptions, [
              'sessionId',
              'tabId'
            ])
          }
        )
      )
    }
  }

  /**
   * 处理位图数据
   * @param {Object} bitmap 位图数据
   */
  onBitmap = (bitmap) => {
    this.ws && this.ws.send(JSON.stringify(
      bitmap
    ))
  }

  /**
   * 处理用户操作
   * 支持的操作:
   * - 'sendPointerEvent': 发送鼠标事件，参数: x, y, button, isPressed
   * - 'sendWheelEvent': 发送滚轮事件，参数: x, y, step, isNegative, isHorizontal
   * - 'sendKeyEventScancode': 发送键盘扫描码事件，参数: code, isPressed
   * - 'sendKeyEventUnicode': 发送键盘Unicode事件，参数: code, isPressed
   * @param {string} _data 操作数据
   */
  onAction = (_data) => {
    if (!this.channel || this.isRunning) {
      return
    }
    const data = JSON.parse(_data)
    const {
      action,
      params
    } = data
    if (action === 'reload') {
      this.start(
        ...params
      )
    } else if (
      [
        'sendPointerEvent',
        'sendWheelEvent',
        'sendKeyEventScancode',
        'sendKeyEventUnicode'
      ].includes(action)
    ) {
      this.channel[action](...params)
    } else {
      log.error('invalid action', action)
    }
  }

  /**
   * 终止RDP会话
   */
  kill = () => {
    log.debug('Closed rdp session ' + this.pid)
    if (this.ws) {
      this.ws?.close()
      delete this.ws
    }
    this.channel && this.channel.close()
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
 * 创建RDP终端实例
 * @param {Object} initOptions 初始化选项
 * @param {WebSocket} ws WebSocket实例
 * @returns {Promise<TerminalRdp>} RDP终端实例
 */
export const terminalRdp = async function (initOptions, ws) {
  const term = new TerminalRdp(initOptions, ws)
  await term.init()
  return term
}

/**
 * 测试RDP连接
 * @param {Object} options 连接选项
 * @returns {Promise<boolean>} 测试结果
 */
export const testConnectionRdp = (options) => {
  return (new TerminalRdp(options, undefined, true))
    .test()
    .then((res) => {
      res.close()
      return true
    })
    .catch(() => {
      return false
    })
}
