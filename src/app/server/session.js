/**
 * 终端会话管理模块
 * 用于创建和测试不同类型的终端连接
 */

import {
  terminalTelnet,
  testConnectionTelnet
} from './session-telnet.js'

import {
  terminalSsh,
  testConnectionSsh
} from './session-ssh.js'

import {
  terminalLocal,
  testConnectionLocal
} from './session-local.js'

import {
  terminalSerial,
  testConnectionSerial
} from './session-serial.js'

import {
  terminalRdp,
  testConnectionRdp
} from './session-rdp.js'

import {
  terminalVnc,
  testConnectionVnc
} from './session-vnc.js'

/**
 * 创建终端实例
 * @param {Object} initOptions 初始化选项
 * @param {WebSocket} ws WebSocket实例
 * @returns {Promise<Object>} 终端实例
 */
export const terminal = async function (initOptions, ws) {
  const type = initOptions.termType || initOptions.type
  // 根据终端类型创建相应的实例
  if (type === 'telnet') {
    return terminalTelnet(initOptions, ws)
  } else if (type === 'rdp') {
    return terminalRdp(initOptions, ws)
  } else if (type === 'vnc') {
    return terminalVnc(initOptions, ws)
  } else if (type === 'serial') {
    return terminalSerial(initOptions, ws)
  } else if (type === 'local') {
    return terminalLocal(initOptions, ws)
  } else {
    return terminalSsh(initOptions, ws)
  }
}

/**
 * 测试终端连接
 * @param {Object} initOptions 初始化选项
 * @returns {Promise<boolean>} 测试结果
 */
export const testConnection = (initOptions) => {
  const type = initOptions.termType || initOptions.type
  // 根据终端类型测试相应的连接
  if (type === 'telnet') {
    return testConnectionTelnet(initOptions)
  } else if (type === 'rdp') {
    return testConnectionRdp(initOptions)
  } else if (type === 'vnc') {
    return testConnectionVnc(initOptions)
  } else if (type === 'local') {
    return testConnectionLocal(initOptions)
  } else if (type === 'serial') {
    return testConnectionSerial(initOptions)
  } else {
    return testConnectionSsh(initOptions)
  }
}
