/**
 * 终端/SFTP/串口的基础会话类
 * 提供会话管理的基本功能
 */
import uid from '../common/uid.js'
import { createLogFileName } from '../common/create-session-log-file-path.js'
import { SessionLog } from './session-log.js'
import _ from 'lodash'
import globalState from './global-state.js'

export class TerminalBase {
  /**
   * 构造函数
   * @param {Object} initOptions 初始化选项
   * @param {WebSocket} ws WebSocket实例（可选）
   * @param {boolean} isTest 是否为测试模式（可选）
   */
  constructor (initOptions, ws, isTest) {
    this.type = initOptions.termType || initOptions.type
    this.pid = initOptions.uid || uid()
    this.initOptions = initOptions
    // 如果启用了日志记录，创建日志记录器
    if (initOptions.saveTerminalLogToFile) {
      this.sessionLogger = new SessionLog({
        logDir: initOptions.sessionLogPath,
        fileName: createLogFileName(initOptions.logName)
      })
    }
    if (ws) {
      this.ws = ws
    }
    if (isTest) {
      this.isTest = isTest
    }
  }

  /**
   * 切换终端日志时间戳显示
   */
  toggleTerminalLogTimestamp () {
    this.initOptions.addTimeStampToTermLog = !this.initOptions.addTimeStampToTermLog
  }

  /**
   * 切换终端日志记录
   */
  toggleTerminalLog () {
    if (this.sessionLogger) {
      this.sessionLogger.destroy()
      delete this.sessionLogger
    } else {
      this.sessionLogger = new SessionLog({
        logDir: this.initOptions.sessionLogPath,
        fileName: createLogFileName(this.initOptions.logName)
      })
    }
  }

  /**
   * 处理连接结束
   * 清理会话相关资源
   */
  onEndConn () {
    const inst = globalState.getSession(this.initOptions.sessionId)
    if (!inst) {
      return
    }
    if (this.ws) {
      delete this.ws
    }
    delete inst.sftps[this.pid]
    delete inst.terminals[this.pid]
    if (this.server && this.server.end) {
      this.server.end()
    }
    // 如果没有活动的SFTP和终端实例，则结束所有连接
    if (
      _.isEmpty(inst.sftps) &&
      _.isEmpty(inst.terminals)
    ) {
      this.endConns && this.endConns()
      globalState.removeSession(this.initOptions.sessionId)
    }
  }
}
