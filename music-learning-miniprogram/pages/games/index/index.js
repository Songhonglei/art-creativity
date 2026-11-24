Page({
  data: {
    games: [
      {
        id: 'farm',
        title: '音乐农场',
        subtitle: '种植音符，收获旋律',
        iconName: 'flower-o', // Placeholder, should be SVG later
        color: '#07C160',
        bgGradient: 'linear-gradient(135deg, #e8f5e9 0%, #c8e6c9 100%)',
        path: '/pages/games/farm/farm',
        isNew: true
      },
      {
        id: 'rhythm',
        title: '节奏大师',
        subtitle: '跟随节拍，挑战极限',
        iconName: 'music-o',
        color: '#FF9800',
        bgGradient: 'linear-gradient(135deg, #fff3e0 0%, #ffe0b2 100%)',
        path: '/pages/games/rhythm-game/rhythm-game',
        isNew: true
      }
    ]
  },

  onGameTap(e) {
    const { game } = e.currentTarget.dataset
    if (game.path) {
      wx.navigateTo({
        url: game.path
      })
    } else {
      wx.showToast({
        title: '敬请期待',
        icon: 'none'
      })
    }
  }
})