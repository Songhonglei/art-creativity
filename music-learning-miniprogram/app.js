// 音乐理论学习小程序入口文件
const deviceManager = require('./utils/device.js')
const audioManager = require('./utils/audio.js')

App({
  onLaunch() {
    console.log('🎵 音乐理论学习小程序启动')

    // 初始化设备管理器（使用导出的单例）
    this.deviceManager = deviceManager
    this.globalData.deviceConfig = this.deviceManager.getConfig()

    // 检查更新
    this.checkForUpdate()

    // 初始化用户数据（必须在音频管理器之前）
    this.initUserData()

    // 初始化音频管理器（使用导出的单例）
    this.audioManager = audioManager
    this.audioManager.init()

    console.log('📱 设备类型:', this.globalData.deviceConfig.type)
    console.log('🎵 音频系统初始化完成')
  },

  onShow() {
    // 更新最后活跃时间
    this.updateLastActive()
  },

  onHide() {
    // 保存用户数据
    this.saveUserData()
  },

  // 全局数据
  globalData: {
    userInfo: null,
    deviceConfig: {},
    userProgress: {},
    totalScore: 0,
    studyDays: 0,
    currentStreak: 0
  },

  // 检查小程序更新
  checkForUpdate() {
    if (wx.canIUse('getUpdateManager')) {
      const updateManager = wx.getUpdateManager()

      updateManager.onCheckForUpdate((res) => {
        if (res.hasUpdate) {
          console.log('🔄 发现新版本')
        }
      })

      updateManager.onUpdateReady(() => {
        wx.showModal({
          title: '更新提示',
          content: '新版本已经准备好，是否重启应用？',
          success: (res) => {
            if (res.confirm) {
              updateManager.applyUpdate()
            }
          }
        })
      })

      updateManager.onUpdateFailed(() => {
        console.error('❌ 新版本下载失败')
      })
    }
  },

  // 初始化用户数据
  initUserData() {
    try {
      const userData = wx.getStorageSync('userData')
      if (userData) {
        this.globalData = { ...this.globalData, ...userData }
      } else {
        // 首次使用，创建默认数据
        this.createDefaultUserData()
      }
    } catch (error) {
      console.error('❌ 用户数据初始化失败:', error)
      this.createDefaultUserData()
    }
  },

  // 创建默认用户数据
  createDefaultUserData() {
    const defaultData = {
      userInfo: {
        nickName: '音乐学习者',
        avatarUrl: '/assets/images/default-avatar.png'
      },
      userProgress: {
        notes: { completed: false, score: 0, accuracy: 0 },
        interval: { completed: false, score: 0, accuracy: 0 },
        rhythm: { completed: false, score: 0, accuracy: 0 },
        chord: { completed: false, score: 0, accuracy: 0 },
        piano: { completed: false, score: 0, accuracy: 0 },
        guitar: { completed: false, score: 0, accuracy: 0 },
        ukulele: { completed: false, score: 0, accuracy: 0 },
        drums: { completed: false, score: 0, accuracy: 0 },
        harmonica: { completed: false, score: 0, accuracy: 0 },
        guqin: { completed: false, score: 0, accuracy: 0 }
      },
      games: {
        farm: { level: 1, plants: [], stickers: [] },
        rhythmGame: { highScore: 0, level: 1, combo: 0 }
      },
      settings: {
        soundEnabled: true,
        musicEnabled: true,
        vibrationEnabled: true,
        darkMode: false,
        autoPlay: true,
        showHints: true
      },
      totalScore: 0,
      studyDays: 0,
      currentStreak: 0,
      joinDate: new Date().toISOString(),
      lastLoginDate: new Date().toISOString()
    }

    this.globalData = { ...this.globalData, ...defaultData }
    this.saveUserData()
  },

  // 保存用户数据
  saveUserData() {
    try {
      const dataToSave = {
        userInfo: this.globalData.userInfo,
        userProgress: this.globalData.userProgress,
        games: this.globalData.games,
        settings: this.globalData.settings,
        totalScore: this.globalData.totalScore,
        studyDays: this.globalData.studyDays,
        currentStreak: this.globalData.currentStreak,
        joinDate: this.globalData.joinDate,
        lastLoginDate: this.globalData.lastLoginDate
      }
      wx.setStorageSync('userData', dataToSave)
    } catch (error) {
      console.error('❌ 用户数据保存失败:', error)
    }
  },

  // 更新最后活跃时间
  updateLastActive() {
    const now = new Date()
    const lastLogin = new Date(this.globalData.lastLoginDate)

    // 检查是否是新的一天
    if (now.toDateString() !== lastLogin.toDateString()) {
      this.globalData.studyDays += 1
      this.globalData.currentStreak += 1
    }

    this.globalData.lastLoginDate = now.toISOString()
    this.saveUserData()
  },

  // 更新用户分数
  updateScore(points, module = null) {
    this.globalData.totalScore += points

    if (module && this.globalData.userProgress[module]) {
      this.globalData.userProgress[module].score += points
    }

    this.saveUserData()

    // 触发震动反馈
    if (this.globalData.settings.vibrationEnabled) {
      wx.vibrateShort({
        type: points > 0 ? 'medium' : 'light'
      })
    }
  },

  // 获取模块进度
  getModuleProgress(moduleName) {
    return this.globalData.userProgress[moduleName] || { completed: false, score: 0, accuracy: 0 }
  },

  // 设置模块进度
  setModuleProgress(moduleName, progress) {
    if (this.globalData.userProgress[moduleName]) {
      this.globalData.userProgress[moduleName] = {
        ...this.globalData.userProgress[moduleName],
        ...progress
      }
      this.saveUserData()
    }
  }
})