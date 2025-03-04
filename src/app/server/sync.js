/**
 * 处理与GitHub/Gitee同步功能
 * 提供数据同步和备份功能
 */

import GitHubOri from 'gist-wrapper'
import GiteeOri from 'gitee-client'
import customSync from 'electerm-sync'
import log from '../common/log.js'
import { createProxyAgent } from '../lib/proxy-agent.js'

/**
 * Gitee API客户端类
 * 扩展原始Gitee客户端，添加Gist相关功能
 */
class Gitee extends GiteeOri {
  /**
   * 创建Gist
   * @param {Object} data Gist数据
   * @param {Object} conf 配置选项
   * @returns {Promise} API响应
   */
  create (data, conf) {
    return this.post('/v5/gists', data, conf)
  }

  /**
   * 更新Gist
   * @param {string} gistId Gist ID
   * @param {Object} data 更新数据
   * @param {Object} conf 配置选项
   * @returns {Promise} API响应
   */
  update (gistId, data, conf) {
    return this.patch(`/v5/gists/${gistId}`, data, conf)
  }

  /**
   * 获取单个Gist
   * @param {string} gistId Gist ID
   * @param {Object} conf 配置选项
   * @returns {Promise} API响应
   */
  getOne (gistId, conf) {
    return this.get(`/v5/gists/${gistId}`, conf)
  }

  /**
   * 删除Gist
   * @param {string} gistId Gist ID
   * @param {Object} conf 配置选项
   * @returns {Promise} API响应
   */
  delOne (gistId, conf) {
    return this.delete(`/gists/${gistId}`, conf)
  }

  /**
   * 测试API连接
   * @param {Object} conf 配置选项
   * @returns {Promise} API响应
   */
  test (conf) {
    return this.get('/v5/gists?page=1&per_page=1', conf)
  }
}

/**
 * GitHub API客户端类
 * 扩展原始GitHub客户端，添加测试功能
 */
class GitHub extends GitHubOri {
  /**
   * 测试API连接
   * @param {Object} conf 配置选项
   * @returns {Promise} API响应
   */
  test (conf) {
    return this.get('/gists?page=1&per_page=1', conf)
  }
}

// 支持的同步服务类型
const dist = {
  gitee: Gitee,
  github: GitHub,
  custom: customSync,
  cloud: customSync
}

/**
 * 执行同步操作
 * @param {string} type 同步服务类型
 * @param {string} func 要执行的函数名
 * @param {Array} args 函数参数
 * @param {string} token 认证令牌
 * @param {string} proxy 代理配置
 * @returns {Promise} 同步操作结果
 */
async function doSync (type, func, args, token, proxy) {
  const argsArr = [...args]
  const inst = new dist[type](token)
  if (type === 'cloud' && func === 'getOne') {
    argsArr[0] = ''
  }
  const agent = createProxyAgent(proxy)
  const conf = agent
    ? {
        httpsAgent: agent
      }
    : {
        proxy: false
      }
  return inst[func](...argsArr, conf)
    .then(r => r.data)
    .catch(e => {
      log.error('同步错误')
      log.error(e)
      return {
        error: e
      }
    })
}

/**
 * WebSocket同步处理函数
 * @param {WebSocket} ws WebSocket实例
 * @param {Object} msg 消息对象
 */
export default async function wsSyncHandler (ws, msg) {
  const { id, type, args, func, token, proxy } = msg
  const res = await doSync(type, func, args, token, proxy)
  if (res.error) {
    ws.s({
      error: res.error,
      id
    })
  } else {
    ws.s({
      data: res,
      id
    })
  }
}
