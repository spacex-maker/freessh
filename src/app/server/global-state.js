/**
 * 全局状态管理类
 * 用于管理会话、升级实例和认证状态
 */
class GlobalState {
  // 私有属性
  #sessions = {} // 会话存储
  #upgradeInsts = {} // 升级实例存储
  #authed = false // 认证状态

  /**
   * 会话管理方法
   */
  // 获取会话
  getSession (sessionId) {
    return this.#sessions[sessionId]
  }

  // 设置会话
  setSession (sessionId, data) {
    this.#sessions[sessionId] = data
  }

  // 移除会话
  removeSession (sessionId) {
    delete this.#sessions[sessionId]
  }

  /**
   * 升级实例管理方法
   */
  // 获取升级实例
  getUpgradeInst (id) {
    return this.#upgradeInsts[id]
  }

  // 设置升级实例
  setUpgradeInst (id, inst) {
    this.#upgradeInsts[id] = inst
  }

  // 移除升级实例
  removeUpgradeInst (id) {
    delete this.#upgradeInsts[id]
  }

  /**
   * 认证状态管理
   */
  // 获取认证状态
  get authed () {
    return this.#authed
  }

  // 设置认证状态
  set authed (val) {
    this.#authed = val
  }
}

// 导出单例实例
export default new GlobalState()
