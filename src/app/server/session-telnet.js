/**
 * Telnet终端会话管理类
 * 用于处理Telnet连接的创建和管理
 */
import _ from 'lodash'
import log from '../common/log.js'
import { Telnet } from './telnet.js'
import { TerminalBase } from './session-base.js'
import globalState from './global-state.js'

class TerminalTelnet extends TerminalBase {
  /**
   * 初始化Telnet连接
   * @returns {Promise<boolean|TerminalTelnet>} 如果是测试模式返回true，否则返回终端实例
   */
  async init () {
    const connection = new Telnet()

    const { initOptions } = this
    // 配置shell选项
    const shellOpts = {
      highWaterMark: 64 * 1024 * 16
    }
    // 提取Telnet连接参数
    const params = _.pick(
      initOptions,
      [
        'host',
        'port',
        'timeout',
        'username',
        'password',
        'terminalWidth',
        'terminalHeight'
      ]
    )
    // 合并连接配置
    Object.assign(
      params,
      {
        negotiationMandatory: false,
        // terminalWidth: initOptions.cols,
        // terminalHeight: initOptions.rows,
        timeout: initOptions.readyTimeout,
        sendTimeout: initOptions.readyTimeout,
        socketConnectOptions: shellOpts
      }
    )
    // 建立连接
    await connection.connect(params)
    this.port = connection.shell(shellOpts)
    this.channel = connection

    // 如果是测试模式，直接返回
    if (this.isTest) {
      this.kill()
      return true
    }

    // 在全局状态中注册终端
    globalState.setSession(this.initOptions.sessionId, {
      id: this.initOptions.sessionId,
      sftps: {},
      terminals: {
        [this.pid]: this
      }
    })
  }

  /**
   * 调整终端大小
   * @param {number} cols 列数
   * @param {number} rows 行数
   */
  resize (cols, rows) {
    Object.assign(this.channel.options, {
      terminalWidth: cols,
      terminalHeight: rows
    })
    this.channel.sendWindowSize()
  }

  /**
   * 添加事件监听器
   * @param {string} event 事件名
   * @param {Function} cb 回调函数
   */
  on (event, cb) {
    this.port.on(event, cb)
  }

  /**
   * 向终端写入数据
   * @param {string|Buffer} data 要写入的数据
   */
  write (data) {
    try {
      this.port.write(data)
      if (this.sessionLogger) {
        this.sessionLogger.write(data)
      }
    } catch (e) {
      log.error(e)
    }
  }

  /**
   * 终止Telnet会话
   */
  kill () {
    this.channel && this.channel.end()
    if (this.sessionLogger) {
      this.sessionLogger.destroy()
    }
    const inst = globalState.getSession(this.initOptions.sessionId)
    if (this.ws) {
      delete this.ws
    }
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
 * 创建Telnet终端实例
 * @param {Object} initOptions 初始化选项
 * @param {WebSocket} ws WebSocket实例
 * @returns {Promise<TerminalTelnet>} Telnet终端实例
 */
export const terminalTelnet = async function (initOptions, ws) {
  const term = new TerminalTelnet(initOptions, ws)
  await term.init()
  return term
}

/**
 * 测试Telnet连接
 * @param {Object} options 连接选项
 * @returns {Promise<boolean>} 测试结果
 */
export const testConnectionTelnet = (options) => {
  return (new TerminalTelnet(options, undefined, true))
    .init()
    .then(() => true)
    .catch(() => {
      return false
    })
}
