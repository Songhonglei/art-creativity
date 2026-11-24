/**
 * 本地存储工具
 * 负责用户数据存储、读取、同步管理
 */

class StorageManager {
  constructor() {
    this.keys = {
      userData: 'userData',
      userProgress: 'userProgress',
      gameData: 'gameData',
      settings: 'settings',
      deviceConfig: 'deviceConfig',
      audioCache: 'audioCache',
      lastSync: 'lastSync'
    }

    this.defaultData = {
      userData: {
        userInfo: {
          nickName: '音乐学习者',
          avatarUrl: '/assets/icons/profile.png'
        },
        totalScore: 0,
        studyDays: 0,
        currentStreak: 0,
        joinDate: new Date().toISOString(),
        lastLoginDate: new Date().toISOString()
      },
      userProgress: {
        notes: { completed: false, score: 0, accuracy: 0, timeSpent: 0 },
        interval: { completed: false, score: 0, accuracy: 0, attempts: 0 },
        rhythm: { completed: false, score: 0, accuracy: 0, patterns: [] },
        chord: { completed: false, score: 0, accuracy: 0, chordsLearned: [] },
        piano: { completed: false, score: 0, accuracy: 0, notesPlayed: 0 },
        guitar: { completed: false, score: 0, accuracy: 0, chordsLearned: 0 },
        ukulele: { completed: false, score: 0, accuracy: 0, chordsLearned: 0 },
        drums: { completed: false, score: 0, accuracy: 0, rhythmsCompleted: 0 },
        harmonica: { completed: false, score: 0, accuracy: 0, notesPlayed: 0 },
        guqin: { completed: false, score: 0, accuracy: 0, piecesLearned: 0 }
      },
      gameData: {
        farm: { level: 1, plants: [], stickers: [], totalHarvests: 0, highestScore: 0 },
        rhythmGame: { highScore: 0, level: 1, combo: 0, accuracy: 0, perfectHits: 0 }
      },
      settings: {
        soundEnabled: true,
        musicEnabled: true,
        vibrationEnabled: true,
        darkMode: false,
        autoPlay: true,
        showHints: true,
        language: 'zh-CN',
        soundVolume: 1.0
      }
    }
  }

  /**
   * 获取数据
   * @param {string} key - 数据键
   * @param {*} defaultValue - 默认值
   * @returns {*} 数据值
   */
  get(key, defaultValue = null) {
    try {
      const value = wx.getStorageSync(key)
      return value !== '' ? value : defaultValue
    } catch (error) {
      console.error(`❌ 读取存储数据失败: ${key}`, error)
      return defaultValue
    }
  }

  /**
   * 设置数据
   * @param {string} key - 数据键
   * @param {*} value - 数据值
   * @returns {boolean} 是否成功
   */
  set(key, value) {
    try {
      wx.setStorageSync(key, value)
      return true
    } catch (error) {
      console.error(`❌ 保存存储数据失败: ${key}`, error)
      return false
    }
  }

  /**
   * 删除数据
   * @param {string} key - 数据键
   * @returns {boolean} 是否成功
   */
  remove(key) {
    try {
      wx.removeStorageSync(key)
      return true
    } catch (error) {
      console.error(`❌ 删除存储数据失败: ${key}`, error)
      return false
    }
  }

  /**
   * 获取用户数据
   * @returns {Object} 用户数据
   */
  getUserData() {
    return this.get(this.keys.userData, this.defaultData.userData)
  }

  /**
   * 设置用户数据
   * @param {Object} data - 用户数据
   * @returns {boolean} 是否成功
   */
  setUserData(data) {
    return this.set(this.keys.userData, data)
  }

  /**
   * 获取学习进度
   * @returns {Object} 学习进度
   */
  getUserProgress() {
    return this.get(this.keys.userProgress, this.defaultData.userProgress)
  }

  /**
   * 设置学习进度
   * @param {Object} progress - 学习进度
   * @returns {boolean} 是否成功
   */
  setUserProgress(progress) {
    return this.set(this.keys.userProgress, progress)
  }

  /**
   * 获取游戏数据
   * @returns {Object} 游戏数据
   */
  getGameData() {
    return this.get(this.keys.gameData, this.defaultData.gameData)
  }

  /**
   * 设置游戏数据
   * @param {Object} gameData - 游戏数据
   * @returns {boolean} 是否成功
   */
  setGameData(gameData) {
    return this.set(this.keys.gameData, gameData)
  }

  /**
   * 获取设置
   * @returns {Object} 设置数据
   */
  getSettings() {
    return this.get(this.keys.settings, this.defaultData.settings)
  }

  /**
   * 设置配置
   * @param {Object} settings - 设置数据
   * @returns {boolean} 是否成功
   */
  setSettings(settings) {
    return this.set(this.keys.settings, settings)
  }

  /**
   * 更新设置项
   * @param {string} settingKey - 设置键
   * @param {*} value - 设置值
   * @returns {boolean} 是否成功
   */
  updateSetting(settingKey, value) {
    try {
      const settings = this.getSettings()
      settings[settingKey] = value
      return this.setSettings(settings)
    } catch (error) {
      console.error('❌ 更新设置失败:', error)
      return false
    }
  }

  /**
   * 获取模块进度
   * @param {string} moduleName - 模块名称
   * @returns {Object} 模块进度
   */
  getModuleProgress(moduleName) {
    try {
      const progress = this.getUserProgress()
      return progress[moduleName] || { completed: false, score: 0, accuracy: 0 }
    } catch (error) {
      console.error(`❌ 获取模块进度失败: ${moduleName}`, error)
      return { completed: false, score: 0, accuracy: 0 }
    }
  }

  /**
   * 设置模块进度
   * @param {string} moduleName - 模块名称
   * @param {Object} moduleProgress - 模块进度
   * @returns {boolean} 是否成功
   */
  setModuleProgress(moduleName, moduleProgress) {
    try {
      const progress = this.getUserProgress()
      progress[moduleName] = {
        ...progress[moduleName],
        ...moduleProgress
      }
      return this.setUserProgress(progress)
    } catch (error) {
      console.error(`❌ 设置模块进度失败: ${moduleName}`, error)
      return false
    }
  }

  /**
   * 更新用户分数
   * @param {number} points - 分数
   * @param {string} module - 模块名称
   * @returns {boolean} 是否成功
   */
  updateUserScore(points, module = null) {
    try {
      const userData = this.getUserData()
      const progress = this.getUserProgress()

      userData.totalScore += points

      if (module && progress[module]) {
        progress[module].score += points
      }

      this.setUserData(userData)
      this.setUserProgress(progress)

      return true
    } catch (error) {
      console.error('❌ 更新用户分数失败:', error)
      return false
    }
  }

  /**
   * 更新学习天数
   * @returns {boolean} 是否成功
   */
  updateStudyDays() {
    try {
      const userData = this.getUserData()
      const now = new Date()
      const lastLogin = new Date(userData.lastLoginDate)

      // 检查是否是新的一天
      if (now.toDateString() !== lastLogin.toDateString()) {
        userData.studyDays += 1
        userData.currentStreak += 1
        userData.lastLoginDate = now.toISOString()
      } else {
        userData.lastLoginDate = now.toISOString()
      }

      return this.setUserData(userData)
    } catch (error) {
      console.error('❌ 更新学习天数失败:', error)
      return false
    }
  }

  /**
   * 获取游戏数据
   * @param {string} gameName - 游戏名称
   * @returns {Object} 游戏数据
   */
  getGameProgress(gameName) {
    try {
      const gameData = this.getGameData()
      return gameData[gameName] || {}
    } catch (error) {
      console.error(`❌ 获取游戏进度失败: ${gameName}`, error)
      return {}
    }
  }

  /**
   * 设置游戏数据
   * @param {string} gameName - 游戏名称
   * @param {Object} gameProgress - 游戏数据
   * @returns {boolean} 是否成功
   */
  setGameProgress(gameName, gameProgress) {
    try {
      const gameData = this.getGameData()
      gameData[gameName] = {
        ...gameData[gameName],
        ...gameProgress
      }
      return this.setGameData(gameData)
    } catch (error) {
      console.error(`❌ 设置游戏进度失败: ${gameName}`, error)
      return false
    }
  }

  /**
   * 清除所有数据
   * @returns {boolean} 是否成功
   */
  clearAll() {
    try {
      Object.values(this.keys).forEach(key => {
        this.remove(key)
      })
      return true
    } catch (error) {
      console.error('❌ 清除所有数据失败:', error)
      return false
    }
  }

  /**
   * 重置为默认数据
   * @returns {boolean} 是否成功
   */
  resetToDefault() {
    try {
      this.setUserData(this.defaultData.userData)
      this.setUserProgress(this.defaultData.userProgress)
      this.setGameData(this.defaultData.gameData)
      this.setSettings(this.defaultData.settings)
      return true
    } catch (error) {
      console.error('❌ 重置默认数据失败:', error)
      return false
    }
  }

  /**
   * 导出数据
   * @returns {Object} 所有数据
   */
  exportData() {
    try {
      return {
        userData: this.getUserData(),
        userProgress: this.getUserProgress(),
        gameData: this.getGameData(),
        settings: this.getSettings(),
        exportTime: new Date().toISOString()
      }
    } catch (error) {
      console.error('❌ 导出数据失败:', error)
      return null
    }
  }

  /**
   * 导入数据
   * @param {Object} data - 导入的数据
   * @returns {boolean} 是否成功
   */
  importData(data) {
    try {
      if (data.userData) this.setUserData(data.userData)
      if (data.userProgress) this.setUserProgress(data.userProgress)
      if (data.gameData) this.setGameData(data.gameData)
      if (data.settings) this.setSettings(data.settings)
      return true
    } catch (error) {
      console.error('❌ 导入数据失败:', error)
      return false
    }
  }

  /**
   * 获取存储统计信息
   * @returns {Object} 统计信息
   */
  getStorageStats() {
    try {
      const stats = {}
      Object.entries(this.keys).forEach(([name, key]) => {
        try {
          const data = wx.getStorageInfoSync(key)
          stats[name] = {
            keySize: key.length,
            dataExists: data !== '',
            estimatedSize: data ? JSON.stringify(data).length : 0
          }
        } catch (error) {
          stats[name] = {
            keySize: key.length,
            dataExists: false,
            estimatedSize: 0,
            error: error.message
          }
        }
      })
      return stats
    } catch (error) {
      console.error('❌ 获取存储统计失败:', error)
      return {}
    }
  }

  /**
   * 清理过期数据
   * @returns {boolean} 是否成功
   */
  cleanupExpiredData() {
    try {
      // 清理音频缓存
      this.remove(this.keys.audioCache)

      // 可以添加其他清理逻辑
      return true
    } catch (error) {
      console.error('❌ 清理过期数据失败:', error)
      return false
    }
  }

  /**
   * 调试存储信息
   */
  debug() {
    console.group('💾 StorageManager Debug Info')
    console.log('Storage Stats:', this.getStorageStats())
    console.log('User Data:', this.getUserData())
    console.log('User Progress:', this.getUserProgress())
    console.log('Game Data:', this.getGameData())
    console.log('Settings:', this.getSettings())
    console.groupEnd()
  }
}

// 创建全局单例
const storageManager = new StorageManager()

module.exports = storageManager