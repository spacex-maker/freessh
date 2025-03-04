/**
 * SFTP文件读写操作模块
 */

import { Readable, Writable } from 'stream'

/**
 * 从字符串创建可读流
 * @param {string} str 源字符串
 * @returns {Readable} 可读流
 */
function createReadStreamFromString (str) {
  const s = new Readable()
  s._read = () => {}
  s.push(str)
  s.push(null)
  return s
}

/**
 * 自定义写入流类
 * 用于接收数据并通过回调处理
 */
class FakeWrite extends Writable {
  /**
   * 构造函数
   * @param {Object} opts 配置选项，包含onData回调
   */
  constructor (opts) {
    super(opts)
    this.opts = opts
  }

  /**
   * 实现写入方法
   * @param {Buffer} data 要写入的数据
   * @param {string} encoding 编码方式
   * @param {Function} done 完成回调
   */
  _write (data, encoding, done) {
    this.opts.onData(data)
    done()
  }
}

/**
 * 写入远程文件
 * @param {Object} sftp SFTP实例
 * @param {string} path 文件路径
 * @param {string} str 要写入的内容
 * @param {number} mode 文件权限模式
 * @returns {Promise<string>} 完成后返回'ok'
 */
export function writeRemoteFile (sftp, path, str, mode) {
  return new Promise((resolve, reject) => {
    const writeStream = sftp.createWriteStream(path, {
      highWaterMark: 64 * 1024 * 4 * 4,
      mode
    })
    writeStream.on('close', () => {
      resolve('ok')
    })
    writeStream.on('error', (e) => {
      reject(e)
    })
    createReadStreamFromString(str).pipe(writeStream)
  })
}

/**
 * 读取远程文件
 * @param {Object} sftp SFTP实例
 * @param {string} path 文件路径
 * @returns {Promise<string>} 文件内容
 */
export function readRemoteFile (sftp, path) {
  return new Promise((resolve, reject) => {
    let final = Buffer.alloc(0)
    const writeStream = new FakeWrite({
      onData: data => {
        final = Buffer.concat(
          [final, data]
        )
      }
    })
    writeStream.on('finish', () => {
      resolve(final.toString())
    })
    writeStream.on('error', (e) => {
      reject(e)
    })
    sftp.createReadStream(path, {
      highWaterMark: 64 * 1024 * 4 * 4
    }).pipe(writeStream)
  })
}
