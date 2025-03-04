/**
 * SSH2支持的所有算法配置
 * 包括密钥交换、加密、主机密钥、HMAC和压缩算法
 */

import nodeCrypto from 'crypto'
import browserDH from 'diffie-hellman/browser.js'

// 为Node.js的crypto模块添加浏览器兼容的Diffie-Hellman功能
nodeCrypto.createDiffieHellmanGroup = browserDH.createDiffieHellmanGroup
nodeCrypto.createDiffieHellman = browserDH.createDiffieHellman
nodeCrypto.ddd = 1

export default {
  // 密钥交换算法
  kex: [
    'curve25519-sha256', // (需要Node.js v13.9.0或更新版本)
    'curve25519-sha256@libssh.org', // (需要Node.js v13.9.0或更新版本)
    'diffie-hellman-group14-sha256',
    'diffie-hellman-group15-sha512',
    'diffie-hellman-group16-sha512',
    'diffie-hellman-group17-sha512',
    'diffie-hellman-group18-sha512',
    'ecdh-sha2-nistp256',
    'ecdh-sha2-nistp384',
    'ecdh-sha2-nistp521',
    'diffie-hellman-group-exchange-sha256',
    'diffie-hellman-group14-sha1',
    'diffie-hellman-group-exchange-sha1',
    'diffie-hellman-group1-sha1'
  ],

  // 加密算法（已注释）
  // cipher: [
  //   'chacha20-poly1305@openssh.com',
  //   'aes128-ctr',
  //   'aes192-ctr',
  //   'aes256-ctr',
  //   'aes128-gcm',
  //   'aes128-gcm@openssh.com',
  //   'aes256-gcm',
  //   'aes256-gcm@openssh.com',
  //   'aes256-cbc',
  //   'aes192-cbc',
  //   'aes128-cbc',
  //   'aes128-ctr',
  //   'aes192-ctr',
  //   'aes256-ctr',
  //   // 'blowfish-cbc',
  //   '3des-cbc'
  //   // 'arcfour256',
  //   // 'arcfour128',
  //   // 'cast128-cbc',
  //   // 'arcfour'
  // ],

  // 服务器主机密钥算法（已注释）
  // serverHostKey: [
  //   'ssh-rsa',
  //   'ssh-ed25519',
  //   'rsa-sha2-512',
  //   'rsa-sha2-256',
  //   'ecdsa-sha2-nistp256',
  //   'ecdsa-sha2-nistp384',
  //   'ecdsa-sha2-nistp521',
  //   'ssh-dss'
  // ],

  // HMAC（消息认证码）算法
  hmac: [
    'hmac-sha2-256',
    'hmac-sha2-512',
    'hmac-sha1',
    'hmac-md5',
    'hmac-sha2-256-96',
    'hmac-sha2-512-96',
    'hmac-ripemd160',
    'hmac-sha1-96',
    'hmac-md5-96',
    'hmac-sha2-256-etm@openssh.com',
    'hmac-sha2-512-etm@openssh.com',
    'hmac-sha1-etm@openssh.com'
  ],

  // 压缩算法
  compress: [
    'zlib@openssh.com',
    'zlib',
    'none'
  ]
}
