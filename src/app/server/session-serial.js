/**
 * 串口终端会话管理类
 * 用于处理串口连接的创建和管理
 */
import { TerminalBase } from './session-base.js'
import log from '../common/log.js'
import { SerialPort } from 'serialport'
import globalState from './global-state.js'
// 模拟串口用于测试
// const { MockBinding } = require('@serialport/binding-mock')
// MockBinding.createPort('/dev/ROBOT', { echo: true, record: true })

class TerminalSerial extends TerminalBase {
  /**
   * 初始化串口连接
   * @returns {Promise<boolean|TerminalSerial>} 如果是测试模式返回true，否则返回终端实例
   */
  async init () {
    // 配置串口参数：https://serialport.io/docs/api-stream
    const {
      autoOpen = true, // 是否自动打开
      baudRate = 9600, // 波特率
      dataBits = 8, // 数据位
      lock = true, // 是否锁定
      stopBits = 1, // 停止位
      parity = 'none', // 校验位
      rtscts = false, // 硬件流控制
      xon = false, // 软件流控制
      xoff = false, // 软件流控制
      xany = false, // 软件流控制
      path // 串口路径
    } = this.initOptions

    // 创建并打开串口
    await new Promise((resolve, reject) => {
      this.port = new SerialPort({
        // binding: MockBinding, // 用于测试
        path,
        autoOpen,
        baudRate,
        dataBits,
        lock,
        stopBits,
        parity,
        rtscts,
        xon,
        xoff,
        xany
      }, (err) => {
        if (err) {
          reject(err)
        } else {
          resolve('ok')
        }
      })
    })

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
   * 调整终端大小（串口不需要此功能）
   */
  resize () {
    // 串口不需要调整大小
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
   * 向串口写入数据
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
   * 终止串口连接
   */
  kill () {
    if (this.sessionLogger) {
      this.sessionLogger.destroy()
    }
    this.port && this.port.isOpen && this.port.close()
    delete this.port
    this.onEndConn()
  }
}

/**
 * 创建串口终端实例
 * @param {Object} initOptions 初始化选项
 * @param {WebSocket} ws WebSocket实例
 * @returns {Promise<TerminalSerial>} 串口终端实例
 */
export async function terminalSerial (initOptions, ws) {
  const term = new TerminalSerial(initOptions, ws)
  await term.init()
  return term
}

/**
 * 测试串口连接
 * @param {Object} initOptions 初始化选项
 * @returns {Promise<boolean>} 测试结果
 */
export function testConnectionSerial (initOptions) {
  return (new TerminalSerial(initOptions, undefined, true))
    .init()
    .then(() => true)
    .catch(() => {
      return false
    })
}
