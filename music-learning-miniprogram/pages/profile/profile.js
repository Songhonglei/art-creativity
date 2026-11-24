const storageManager = require('../../utils/storage.js')

Page({
  data: {
    userInfo: {
      nickName: '音乐爱好者',
      avatarUrl: '/assets/icons/profile.svg',
      level: '初级学徒'
    },
    stats: [
      { label: '学习天数', value: 0 },
      { label: '获得金币', value: 0 },
      { label: '连续打卡', value: 0 }
    ],
    menuItems: [
      { title: '我的成就', icon: 'medal-o', url: '/pages/profile/achievements/achievements' },
      { title: '学习记录', icon: 'records', url: '/pages/profile/history/history' },
      { title: '设置', icon: 'setting-o', url: '/pages/profile/settings/settings' },
      { title: '关于我们', icon: 'info-o', url: '/pages/profile/about/about', value: 'v1.0.0' }
    ]
  },

  onLoad() {
    this.loadUserData()
  },

  onShow() {
    this.loadUserData()
  },

  loadUserData() {
    const userData = storageManager.getUserData()
    const gameData = storageManager.getGameData()

    // Calculate total score from farm if not synced
    const farmScore = gameData.farm ? (gameData.farm.totalHarvests * 10) : 0
    // Or use userData.totalScore if it aggregates everything
    const totalScore = userData.totalScore || 0
    const userInfo = userData.userInfo || {}

    this.setData({
      'userInfo.nickName': userInfo.nickName || '音乐爱好者',
      'userInfo.avatarUrl': userInfo.avatarUrl || '/assets/icons/profile.svg',
      'stats[0].value': userData.studyDays || 0,
      'stats[1].value': totalScore,
      'stats[2].value': userData.currentStreak || 0
    })
  },

  onMenuTap(e) {
    const { url } = e.currentTarget.dataset
    if (url) {
      wx.navigateTo({
        url,
        fail: () => {
          wx.showToast({
            title: '功能开发中',
            icon: 'none'
          })
        }
      })
    }
  }
})