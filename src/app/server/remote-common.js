/**
 * 远程进程处理的通用函数
 * 用于处理sftp、终端和传输功能
 */

// const _ = require('loadsh')
import globalState from './global-state.js'

/**
 * 获取会话实例
 * @param {string} sessionId 会话ID
 * @returns {Object} 会话实例
 */
export function session (sessionId) {
  return globalState.getSession(sessionId)
}

/**
 * SFTP实例管理
 * @param {string} id SFTP实例ID
 * @param {string} sessionId 会话ID
 * @param {Object} inst SFTP实例（可选）
 * @returns {Object} SFTP实例
 */
export function sftp (id, sessionId, inst) {
  const ss = session(sessionId)
  if (!ss) {
    return
  }
  if (inst) {
    ss.sftps[id] = inst
    return inst
  }
  return ss.sftps[id]
}

/**
 * 终端实例管理
 * @param {string} id 终端实例ID
 * @param {string} sessionId 会话ID
 * @param {Object} inst 终端实例（可选）
 * @returns {Object} 终端实例
 */
export function terminals (id, sessionId, inst) {
  const ss = session(sessionId)
  if (!ss) {
    return
  }
  if (inst) {
    ss.terminals[id] = inst
    return inst
  }
  return ss.terminals[id]
}

/**
 * 传输实例管理
 * @param {string} id 传输实例ID
 * @param {string} sftpId SFTP实例ID
 * @param {string} sessionId 会话ID
 * @param {Object} inst 传输实例（可选）
 * @returns {Object} 传输实例
 */
export function transfer (id, sftpId, sessionId, inst) {
  const ss = sftp(sftpId, sessionId)
  if (!ss) {
    return
  }
  if (inst) {
    ss.transfers[id] = inst
    return inst
  }
  return ss.transfers[id]
}

/**
 * 销毁SFTP实例
 * @param {string} id SFTP实例ID
 * @param {string} sessionId 会话ID
 */
export function onDestroySftp (id, sessionId) {
  const inst = sftp(id, sessionId)
  inst && inst.kill && inst.kill()
}

/**
 * 销毁终端实例
 * @param {string} id 终端实例ID
 * @param {string} sessionId 会话ID
 */
export function onDestroyTerminal (id, sessionId) {
  const inst = sftp(id, sessionId)
  inst && inst.kill && inst.kill()
}

/**
 * 销毁传输实例
 * @param {string} id 传输实例ID
 * @param {string} sftpId SFTP实例ID
 * @param {string} sessionId 会话ID
 */
export function onDestroyTransfer (id, sftpId, sessionId) {
  const sftpInst = sftp(sftpId, sessionId)
  const inst = transfer(id, sftpId, sessionId)
  inst && inst.destroy && inst.destroy()
  sftpInst && delete sftpInst.transfers[id]
}
