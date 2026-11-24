const responsiveManager = require('../../utils/responsive.js')
const storageManager = require('../../utils/storage.js')

Page({
  data: {
    // 响应式数据
    deviceClass: '',
    isTablet: false,
    columns: 1,

    // 学习模块数据
    modules: [
      {
        id: 'notes',
        title: '音符与音高',
        subtitle: '认识基础音符和音高系统',
        iconName: 'music-o',
        category: 'theory',
        progress: 0,
        completed: false,
        color: '#FF6B6B',
        bgGradient: 'linear-gradient(135deg, #FFF0F0 0%, #FFE5E5 100%)'
      },
      {
        id: 'interval',
        title: '音程识别',
        subtitle: '听辨不同音程的距离和性质',
        iconName: 'audio',
        category: 'theory',
        progress: 0,
        completed: false,
        color: '#FFA500',
        bgGradient: 'linear-gradient(135deg, #FFF8E7 0%, #FFE8CC 100%)'
      },
      {
        id: 'rhythm',
        title: '节奏训练',
        subtitle: '练习识别和打拍节奏模式',
        iconName: 'bar-chart-o',
        category: 'theory',
        progress: 0,
        completed: false,
        color: '#4ECDC4',
        bgGradient: 'linear-gradient(135deg, #E6F9F7 0%, #D1F2EF 100%)'
      },
      {
        id: 'chord',
        title: '和弦基础',
        subtitle: '学习和弦的构成和识别',
        iconName: 'apps-o',
        category: 'theory',
        progress: 0,
        completed: false,
        color: '#45B7D1',
        bgGradient: 'linear-gradient(135deg, #E6F6FA 0%, #D1EBF2 100%)'
      },
      {
        id: 'piano',
        title: '钢琴演奏',
        subtitle: '模拟真实钢琴键盘演奏',
        iconName: 'play-circle-o',
        category: 'keyboard',
        progress: 0,
        completed: false,
        color: '#9B59B6',
        bgGradient: 'linear-gradient(135deg, #F5EAF9 0%, #ECD8F3 100%)'
      },
      {
        id: 'guitar',
        title: '吉他基础',
        subtitle: '学习吉他六线谱与和弦',
        iconName: 'star-o',
        category: 'strings',
        progress: 0,
        completed: false,
        color: '#E74C3C',
        bgGradient: 'linear-gradient(135deg, #FDECEB 0%, #FAD9D7 100%)'
      },
      {
        id: 'ukulele',
        title: '尤克里里',
        subtitle: '夏威夷小吉他快速入门',
        iconName: 'flower-o',
        category: 'strings',
        progress: 0,
        completed: false,
        color: '#F39C12',
        bgGradient: 'linear-gradient(135deg, #FEF5E7 0%, #FDEBD0 100%)'
      },
      {
        id: 'drums',
        title: '架子鼓',
        subtitle: '基础打击乐节奏练习',
        iconName: 'volume-o',
        category: 'percussion',
        progress: 0,
        completed: false,
        color: '#16A085',
        bgGradient: 'linear-gradient(135deg, #E8F6F3 0%, #D1EBE7 100%)'
      },
      {
        id: 'harmonica',
        title: '口琴演奏',
        subtitle: '便携式口琴吹奏技巧',
        iconName: 'smile-o',
        category: 'wind',
        progress: 0,
        completed: false,
        color: '#3498DB',
        bgGradient: 'linear-gradient(135deg, #EBF5FB 0%, #D6EAF8 100%)'
      },
      {
        id: 'guqin',
        title: '古琴赏析',
        subtitle: '中国传统古琴艺术',
        iconName: 'label-o',
        category: 'strings',
        progress: 0,
        completed: false,
        color: '#8E44AD',
        bgGradient: 'linear-gradient(135deg, #F4ECF7 0%, #E8DAEF 100%)'
      }
    ],

    // 用户统计数据
    totalScore: 0,
    studyDays: 0,
    currentStreak: 0,
    completedModules: 0,
    overallProgress: 0,

    // 欢迎信息
    welcomeMessage: '',
    studyTip: ''
  },

  onLoad() {
    console.log('🏠 首页加载')

    // 响应式适配
    this.adaptPage()

    // 加载用户数据
    this.loadUserData()

    // 设置欢迎信息
    this.setWelcomeMessage()

    // 加载学习进度
    this.loadProgress()
  },

  onShow() {
    // 刷新数据
    this.loadUserData()
    this.loadProgress()
  },

  onPullDownRefresh() {
    this.loadUserData()
    this.loadProgress()
    wx.stopPullDownRefresh()
  },

  /**
   * 响应式适配
   */
  adaptPage() {
    const adaptedData = responsiveManager.adaptPageData({
      modules: this.data.modules
    })

    this.setData({
      deviceClass: adaptedData.deviceClass,
      isTablet: adaptedData.isTablet,
      columns: adaptedData.columns,
      modules: adaptedData.modules.map(module => ({
        ...module,
        responsiveData: adaptedData.responsiveData
      }))
    })
  },

  /**
   * 加载用户数据
   */
  loadUserData() {
    try {
      const userData = storageManager.getUserData()
      this.setData({
        totalScore: userData.totalScore || 0,
        studyDays: userData.studyDays || 0,
        currentStreak: userData.currentStreak || 0
      })
    } catch (error) {
      console.error('❌ 加载用户数据失败:', error)
    }
  },

  /**
   * 加载学习进度
   */
  loadProgress() {
    try {
      const progress = storageManager.getUserProgress()
      const updatedModules = this.data.modules.map(module => {
        const moduleProgress = progress[module.id] || {}
        return {
          ...module,
          progress: moduleProgress.score || 0,
          completed: moduleProgress.completed || false
        }
      })

      // 计算统计信息
      const completedModules = updatedModules.filter(m => m.completed && m.id !== 'more').length
      const totalModules = updatedModules.filter(m => m.id !== 'more').length
      const overallProgress = Math.round((completedModules / totalModules) * 100)

      this.setData({
        modules: updatedModules,
        completedModules,
        overallProgress
      })
    } catch (error) {
      console.error('❌ 加载学习进度失败:', error)
    }
  },

  /**
   * 设置欢迎信息
   */
  setWelcomeMessage() {
    const hour = new Date().getHours()
    let greeting = '早上好'

    if (hour >= 6 && hour < 12) {
      greeting = '早上好'
    } else if (hour >= 12 && hour < 18) {
      greeting = '下午好'
    } else if (hour >= 18 && hour < 22) {
      greeting = '晚上好'
    } else {
      greeting = '夜深了'
    }

    const tips = [
      '坚持每天练习，进步看得见！',
      '音乐让生活更美好！',
      '今天想学点什么新知识呢？',
      '你的坚持就是最好的天赋！',
      '音乐之路，从这里开始！'
    ]

    const randomTip = tips[Math.floor(Math.random() * tips.length)]

    this.setData({
      welcomeMessage: `${greeting}，音乐爱好者！`,
      studyTip: randomTip
    })
  },

  /**
   * 点击学习模块
   */
  onModuleTap(e) {
    const { module } = e.currentTarget.dataset

    // 震动反馈
    wx.vibrateShort({
      type: 'light'
    })

    // 导航到对应模块页面
    const path = this.getModulePath(module)

    if (path) {
      wx.navigateTo({
        url: path,
        success: () => {
          console.log(`🎯 导航到模块: ${module.title}`)
        },
        fail: (error) => {
          console.error('❌ 页面导航失败:', error)
          wx.showToast({
            title: '页面跳转失败',
            icon: 'error'
          })
        }
      })
    } else {
      wx.showToast({
        title: '模块开发中',
        icon: 'none'
      })
    }
  },

  /**
   * 获取模块页面路径
   */
  getModulePath(module) {
    const pathMap = {
      'notes': '/pages/modules/theory/notes/notes',
      'interval': '/pages/modules/theory/interval/interval',
      'rhythm': '/pages/modules/theory/rhythm/rhythm',
      'chord': '/pages/modules/theory/chord/chord',
      'piano': '/pages/modules/keyboard/piano/piano',
      'guitar': '/pages/modules/strings/guitar/guitar',
      'ukulele': '/pages/modules/strings/ukulele/ukulele',
      'drums': '/pages/modules/percussion/drums/drums',
      'harmonica': '/pages/modules/wind/harmonica/harmonica',
      'guqin': '/pages/modules/strings/guqin/guqin',
      'more': '/pages/modules/more/more'
    }

    return pathMap[module.id]
  },

  /**
   * 点击学习统计
   */
  onStatsTap() {
    wx.navigateTo({
      url: '/pages/profile/profile'
    })
  },

  /**
   * 分享功能
   */
  onShareAppMessage() {
    return {
      title: '🎵 音乐理论学习 - 快乐学习音乐基础知识',
      path: '/pages/index/index',
      imageUrl: '/assets/images/share-cover.png'
    }
  },

  /**
   * 分享到朋友圈
   */
  onShareTimeline() {
    return {
      title: '🎵 我在学习音乐理论基础，一起来吧！',
      imageUrl: '/assets/images/share-cover.png'
    }
  }
})