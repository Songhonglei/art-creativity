const app = getApp()

// 游戏配置
const GAME_CONFIG = {
  speed: 5, // 像素/帧
  spawnRate: 1000, // 生成间隔 ms
  laneCount: 4,
  hitLineY: 500, // 判定线位置 (px)
  perfectZone: 30, // 判定区间 (px)
  goodZone: 60
}

Page({
  data: {
    isPlaying: false,
    score: 0,
    combo: 0,
    notes: [], // { id, lane, y, active }
    lanes: ['D', 'F', 'J', 'K'], // 轨道名称
    feedback: '', // Perfect, Good, Miss
    feedbackClass: '',
    finalScore: 0,
    showResult: false
  },

  onLoad() {
    // 获取屏幕高度以适配判定线
    const windowInfo = wx.getWindowInfo()
    this.screenHeight = windowInfo.windowHeight
    this.hitLineY = this.screenHeight * 0.8

    this.setData({
      hitLineY: this.hitLineY
    })
  },

  onUnload() {
    this.stopGame()
  },

  startGame() {
    this.setData({
      isPlaying: true,
      score: 0,
      combo: 0,
      notes: [],
      showResult: false
    })

    this.lastTime = Date.now()
    this.spawnTimer = setInterval(() => this.spawnNote(), GAME_CONFIG.spawnRate)
    this.gameLoop = setInterval(() => this.update(), 1000 / 60) // 60 FPS
  },

  stopGame() {
    clearInterval(this.spawnTimer)
    clearInterval(this.gameLoop)
    this.setData({ isPlaying: false })
  },

  spawnNote() {
    const lane = Math.floor(Math.random() * GAME_CONFIG.laneCount)
    const newNote = {
      id: Date.now(),
      lane: lane,
      y: -50, // 从屏幕上方开始
      active: true
    }

    this.setData({
      notes: [...this.data.notes, newNote]
    })
  },

  update() {
    const notes = this.data.notes.map(note => ({
      ...note,
      y: note.y + GAME_CONFIG.speed
    })).filter(note => {
      // 移除超出屏幕的音符
      if (note.y > this.screenHeight) {
        if (note.active) {
          this.handleMiss()
        }
        return false
      }
      return true
    })

    this.setData({ notes })
  },

  onLaneTap(e) {
    if (!this.data.isPlaying) return

    const { lane } = e.currentTarget.dataset
    this.checkHit(lane)

    // 简单的按键反馈效果
    // 实际可以通过 active 状态绑定 class 实现
  },

  checkHit(laneIndex) {
    // 查找该轨道上最接近判定线的音符
    const noteIndex = this.data.notes.findIndex(
      n => n.lane === laneIndex && n.active && Math.abs(n.y - this.hitLineY) < 100
    )

    if (noteIndex !== -1) {
      const note = this.data.notes[noteIndex]
      const diff = Math.abs(note.y - this.hitLineY)

      let scoreAdd = 0
      let feedback = ''

      if (diff < GAME_CONFIG.perfectZone) {
        scoreAdd = 100
        feedback = 'Perfect!!'
        this.showFeedback('perfect')
      } else if (diff < GAME_CONFIG.goodZone) {
        scoreAdd = 50
        feedback = 'Good!'
        this.showFeedback('good')
      } else {
        scoreAdd = 10
        feedback = 'Bad'
        this.showFeedback('miss')
      }

      // 标记音符为非活动（已击打），稍后会被移除或隐藏
      const notes = this.data.notes
      notes[noteIndex].active = false

      this.setData({
        score: this.data.score + scoreAdd,
        combo: this.data.combo + 1,
        notes
      })

      // 播放击打音效 (可选)
      // wx.vibrateShort({ type: 'light' })

    } else {
      // 空击
      this.setData({ combo: 0 })
    }
  },

  handleMiss() {
    this.setData({
      combo: 0
    })
    this.showFeedback('miss')
  },

  showFeedback(type) {
    this.setData({
      feedback: type.toUpperCase(),
      feedbackClass: type
    })

    // 自动清除反馈
    clearTimeout(this.feedbackTimer)
    this.feedbackTimer = setTimeout(() => {
      this.setData({ feedback: '', feedbackClass: '' })
    }, 500)
  },

  onEndGame() {
      this.stopGame()
      this.setData({
          showResult: true,
          finalScore: this.data.score
      })
  }
})
