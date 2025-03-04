/**
 * 终端/SFTP/串口的通用功能扩展
 * 提供环境变量处理和命令执行等通用功能
 */

/**
 * 为类添加通用功能扩展
 * @param {Class} Cls 需要扩展的类
 * @returns {Class} 扩展后的类
 */
export function commonExtends (Cls) {
  /**
   * 解析自定义环境变量字符串
   * @param {string} envs 环境变量字符串，格式为"KEY1=VALUE1 KEY2=VALUE2"
   * @returns {Object} 解析后的环境变量对象
   */
  Cls.prototype.customEnv = function (envs) {
    if (!envs) {
      return {}
    }
    return envs.split(' ').reduce((p, k) => {
      const [key, value] = k.split('=')
      if (key && value) {
        p[key] = value
      }
      return p
    }, {})
  }

  /**
   * 获取完整的环境变量配置
   * @param {Object} initOptions 初始化选项（可选，默认使用实例的initOptions）
   * @returns {Object} 完整的环境变量配置
   */
  Cls.prototype.getEnv = function (initOptions = this.initOptions) {
    return {
      LANG: initOptions.envLang || 'en_US.UTF-8',
      ...this.customEnv(initOptions.setEnv)
    }
  }

  /**
   * 获取命令执行选项
   * @returns {Object} 命令执行选项
   */
  Cls.prototype.getExecOpts = function () {
    return {
      env: this.getEnv()
    }
  }

  /**
   * 在连接中执行命令
   * @param {string} cmd 要执行的命令
   * @param {Object} conn 连接实例（可选，默认使用实例的conn或client）
   * @returns {Promise<string>} 命令执行结果
   */
  Cls.prototype.runCmd = function (cmd, conn) {
    return new Promise((resolve, reject) => {
      const client = conn || this.conn || this.client
      client.exec(cmd, this.getExecOpts(), (err, stream) => {
        if (err) reject(err)
        if (stream) {
          let r = ''
          stream
            .on('data', function (data) {
              const d = data.toString()
              r = r + d
            })
            .on('close', (code, signal) => {
              resolve(r)
            })
        } else {
          resolve('')
        }
      })
    })
  }
  return Cls
}
