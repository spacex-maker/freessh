/**
 * SSH隧道管理模块
 * 提供远程端口转发、本地端口转发和动态转发功能
 */

import log from '../common/log.js'
import socks from 'socksv5'
import net from 'net'

/**
 * 远程端口转发到本地
 * 将远程主机的端口转发到本地主机的端口
 * @param {Object} options 转发配置
 * @param {Object} options.conn SSH连接实例
 * @param {number} options.sshTunnelRemotePort 远程端口
 * @param {number} options.sshTunnelLocalPort 本地端口
 * @param {string} options.sshTunnelRemoteHost 远程主机地址
 * @param {string} options.sshTunnelLocalHost 本地主机地址
 * @returns {Promise<number>} 成功返回1
 */
export function forwardRemoteToLocal ({
  conn,
  sshTunnelRemotePort,
  sshTunnelLocalPort,
  sshTunnelRemoteHost = '127.0.0.1',
  sshTunnelLocalHost = '127.0.0.1'
}) {
  return new Promise((resolve, reject) => {
    const result = `remote:${sshTunnelRemoteHost}:${sshTunnelRemotePort} => local:${sshTunnelLocalHost}:${sshTunnelLocalPort}`
    let server = null
    conn.on('tcp connection', (info, accept, reject) => {
      const srcStream = accept() // 源数据流
      conn.emit('forwardIn', srcStream)
    }).on('forwardIn', (srcStream) => {
      // 将源数据流连接到本地端口
      server = net.connect(sshTunnelLocalPort, sshTunnelLocalHost)
      srcStream.pipe(server).pipe(srcStream)
    }).on('close', () => {
      server && server.close && server.close()
      log.log('SSH连接已关闭')
    })
    // 将远程服务器的端口转发到本地机器的端口
    conn.forwardIn(sshTunnelRemoteHost, sshTunnelRemotePort, (err) => {
      if (err) {
        log.error('端口转发错误:', err)
        return reject(err)
      }
      log.log(`端口转发已建立: ${result}`)
      resolve(1)
    })
  })
}

/**
 * 本地端口转发到远程
 * 将本地主机的端口转发到远程主机的端口
 * @param {Object} options 转发配置
 * @param {Object} options.conn SSH连接实例
 * @param {number} options.sshTunnelRemotePort 远程端口
 * @param {number} options.sshTunnelLocalPort 本地端口
 * @param {string} options.sshTunnelRemoteHost 远程主机地址
 * @param {string} options.sshTunnelLocalHost 本地主机地址
 * @returns {Promise<number>} 成功返回1
 */
export function forwardLocalToRemote ({
  conn,
  sshTunnelRemotePort,
  sshTunnelLocalPort,
  sshTunnelRemoteHost = '127.0.0.1',
  sshTunnelLocalHost = '127.0.0.1'
}) {
  return new Promise((resolve, reject) => {
    const localServer = net.createServer((socket) => {
      conn.forwardOut(sshTunnelLocalHost, sshTunnelLocalPort, sshTunnelRemoteHost, sshTunnelRemotePort, (err, remoteSocket) => {
        if (err) {
          log.error('转发连接错误:', err)
          socket.end()
          return reject(err)
        }
        socket.pipe(remoteSocket).pipe(socket)
      })
    })
    // 开始监听本地连接
    localServer.listen(sshTunnelLocalPort, sshTunnelLocalHost, () => {
      log.log(`本地服务器监听端口 ${sshTunnelLocalPort}`)
      resolve(1)
    })
    localServer.on('error', (err) => {
      log.error('监听本地连接错误:', err)
      reject(err)
    })
    conn.on('close', () => {
      localServer && localServer.close()
    })
  })
}

/**
 * 动态端口转发
 * 创建SOCKS代理服务器进行动态端口转发
 * @param {Object} options 转发配置
 * @param {Object} options.conn SSH连接实例
 * @param {number} options.sshTunnelLocalPort 本地SOCKS代理端口
 * @param {string} options.sshTunnelLocalHost 本地SOCKS代理主机地址
 * @returns {Promise<number>} 成功返回1
 */
export function dynamicForward ({
  conn,
  sshTunnelLocalPort,
  sshTunnelLocalHost = '127.0.0.1'
}) {
  return new Promise((resolve, reject) => {
    const dproxyServer = socks.createServer((info, accept, deny) => {
      conn.forwardOut(
        info.srcAddr,
        info.srcPort,
        info.dstAddr,
        info.dstPort,
        (err, stream) => {
          if (err) {
            deny()
            return reject(err)
          }
          const clientSocket = accept(true)
          if (clientSocket) {
            stream.pipe(clientSocket).pipe(stream)
          }
        })
    })
    dproxyServer.listen(sshTunnelLocalPort, sshTunnelLocalHost, () => {
      log.log(`SOCKS服务器监听 ${sshTunnelLocalHost}:${sshTunnelLocalPort}`)
      resolve(1)
    }).useAuth(socks.auth.None())
    dproxyServer.on('error', (err) => {
      log.error('监听本地连接错误:', err)
      reject(err)
    })
    // 当SSH连接关闭时关闭SOCKS代理
    conn.on('close', () => {
      dproxyServer && dproxyServer.close()
    })
  })
}
