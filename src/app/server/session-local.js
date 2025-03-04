/**
 * 本地终端会话管理类
 * 用于处理本地终端的创建和管理
 */
import pty from 'node-pty'
import { resolve as pathResolve } from 'path'
import log from '../common/log.js'
import globalState from './global-state.js'
import { TerminalBase } from './session-base.js'

class TerminalLocal extends TerminalBase {
  /**
   * 初始化本地终端
   * @returns {Promise<TerminalLocal>} 终端实例
   */
  init () {
    const {
      cols,
      rows,
      execWindows,
      execMac,
      execLinux,
      execWindowsArgs,
      execMacArgs,
      execLinuxArgs,
      termType,
      term
    } = this.initOptions

    this.isLocal = true
    const { platform } = process

    // 根据平台选择适当的shell程序
    const exec = platform.startsWith('win')
      ? pathResolve(
        process.env.windir,
        execWindows
      )
      : platform === 'darwin' ? execMac : execLinux

    // 根据平台选择shell参数
    const arg = platform.startsWith('win')
      ? execWindowsArgs
      : platform === 'darwin' ? execMacArgs : execLinuxArgs

    // 获取用户主目录作为工作目录
    const cwd = process.env[platform === 'win32' ? 'USERPROFILE' : 'HOME']

    // macOS需要特殊处理登录参数
    const argv = platform.startsWith('darwin') ? ['--login', ...arg] : arg

    // 创建伪终端实例
    this.term = pty.spawn(exec, argv, {
      name: term,
      encoding: null,
      cols: cols || 80,
      rows: rows || 24,
      cwd,
      env: process.env
    })
    this.term.termType = termType

    // 在全局状态中注册终端
    const { sessionId } = this.initOptions
    globalState.setSession(sessionId, {
      id: sessionId,
      sftps: {},
      terminals: {
        [this.pid]: this
      }
    })

    return Promise.resolve(this)
  }

  /**
   * 调整终端大小
   * @param {number} cols 列数
   * @param {number} rows 行数
   */
  resize (cols, rows) {
    this.term.resize(cols, rows)
  }

  /**
   * 添加事件监听器
   * @param {string} event 事件名
   * @param {Function} cb 回调函数
   */
  on (event, cb) {
    this.term.on(event, cb)
  }

  /**
   * 向终端写入数据
   * @param {string|Buffer} data 要写入的数据
   */
  write (data) {
    try {
      this.term.write(data)
      if (this.sessionLogger) {
        this.sessionLogger.write(data)
      }
    } catch (e) {
      log.error(e)
    }
  }

  /**
   * 终止终端
   */
  kill () {
    if (this.sessionLogger) {
      this.sessionLogger.destroy()
    }
    this.term && this.term.kill()
    this.onEndConn()
  }
}

/**
 * 创建本地终端实例
 * @param {Object} initOptions 初始化选项
 * @param {WebSocket} ws WebSocket实例
 * @returns {Promise<TerminalLocal>} 终端实例
 */
export const terminalLocal = function (initOptions, ws) {
  return (new TerminalLocal(initOptions, ws)).init()
}

/**
 * 测试本地终端连接
 * @param {Object} initOptions 初始化选项
 * @returns {Promise<boolean>} 测试结果
 */
export const testConnectionLocal = (initOptions) => {
  return Promise.resolve(true)
}
