/**
 * SOCKS代理包装模块
 * 提供SOCKS和HTTP代理支持
 */
import { SocksClient } from 'socks'
import { request } from 'http'

/**
 * 验证IP地址格式是否有效
 * @param {string} input IP地址字符串
 * @returns {boolean} 是否为有效IP地址
 */
function isValidIP (input) {
  // 检查IPv4格式
  const ipv4Pattern = /^((25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/
  if (ipv4Pattern.test(input)) {
    return true
  }

  // 检查IPv6格式
  const ipv6Pattern = /^([\da-f]{1,4}:){7}[\da-f]{1,4}$/i
  if (ipv6Pattern.test(input)) {
    return true
  }

  // 如果不匹配IPv4或IPv6格式，则不是有效IP
  return false
}

/**
 * 解析URL字符串
 * @param {string} str URL字符串
 * @returns {URL|undefined} URL对象或undefined
 */
function parseUrl (str) {
  try {
    return new URL(str)
  } catch (e) {
    console.log(`解析URL错误: ${e.message}, url: ${str}`)
  }
}

/**
 * 创建代理连接
 * @param {Object} initOptions 初始化选项
 * @param {string} initOptions.readyTimeout 连接超时时间
 * @param {string} initOptions.host 目标主机
 * @param {number} initOptions.port 目标端口
 * @param {string} initOptions.proxy 代理URL
 * @returns {Promise<Object>} 代理连接
 */
export default (initOptions) => {
  const {
    readyTimeout,
    host,
    port,
    proxy
  } = initOptions
  const proxyURL = parseUrl(proxy)
  if (!proxyURL) {
    throw new Error('代理格式不正确:', proxy)
  }
  // 使用HTTP代理
  const {
    protocol,
    hostname,
    username,
    password
  } = proxyURL
  const proxyPort = Number(proxyURL.port)
  const proxyHost = proxyURL.host
  if (protocol === 'http:' || protocol === 'https:') {
    return new Promise((resolve, reject) => {
      const opts = {
        agent: false,
        protocol,
        hostname,
        port: proxyPort,
        host: proxyHost,
        path: `${host}:${port}`,
        method: 'CONNECT',
        timeout: readyTimeout
      }
      if (username) {
        opts.auth = `${username}:${password}`
      }
      request(opts)
        .on('error', (e) => {
          console.error(`连接代理失败: ${e.message}`)
          reject(e)
        })
        .on('connect', (res, socket) => {
          resolve({ socket })
        })
        .end()
    })
  }
  // 使用SOCKS代理
  const type = protocol.includes('5') ? 5 : 4
  const isIp = isValidIP(hostname)
  const options = {
    proxy: {
      port: proxyPort,
      type,
      userId: username,
      password
    },

    command: 'connect',
    timeout: readyTimeout,

    destination: {
      host,
      port
    }
  }
  if (isIp) {
    options.proxy.ipaddress = hostname
  } else {
    options.proxy.host = hostname
  }

  return SocksClient.createConnection(options)
}
