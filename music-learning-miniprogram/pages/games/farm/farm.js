const audioManager = require('../../../utils/audio.js')

const app = getApp()

Page({
  data: {
    plots: [],
    score: 100, // 初始金币
    seeds: [
      { id: 'c4', name: 'Do', note: 'C4', iconPath: '/assets/images/farm/note.svg', color: '#FF6B6B', price: 10, reward: 20, duration: 5000 },
      { id: 'd4', name: 'Re', note: 'D4', iconPath: '/assets/images/farm/note.svg', color: '#FFA500', price: 20, reward: 35, duration: 8000 },
      { id: 'e4', name: 'Mi', note: 'E4', iconPath: '/assets/images/farm/note.svg', color: '#4ECDC4', price: 30, reward: 50, duration: 10000 },
      { id: 'f4', name: 'Fa', note: 'F4', iconPath: '/assets/images/farm/note.svg', color: '#45B7D1', price: 45, reward: 75, duration: 12000 },
      { id: 'g4', name: 'Sol', note: 'G4', iconPath: '/assets/images/farm/note.svg', color: '#96CEB4', price: 60, reward: 100, duration: 15000 },
      { id: 'a4', name: 'La', note: 'A4', iconPath: '/assets/images/farm/note.svg', color: '#FFEEAD', price: 80, reward: 140, duration: 20000 },
      { id: 'b4', name: 'Si', note: 'B4', iconPath: '/assets/images/farm/note.svg', color: '#D4A5A5', price: 100, reward: 180, duration: 25000 },
      { id: 'c5', name: 'Do+', note: 'C5', iconPath: '/assets/images/farm/note.svg', color: '#9B59B6', price: 150, reward: 300, duration: 30000 }
    ],
    showSeedPanel: false,
    showDetailPanel: false, // New
    targetPlotIndex: -1,
    audioManager: null,
    lastInteractionTime: 0, // 防冲突/防作弊时间戳

    // New Features Data
    rainPrayer: {
      count: 0,
      lastDate: '',
      maxDaily: 3
    },
    inspection: {
      active: false,
      progress: 0,
      duration: 30, // seconds
      timer: null
    },
    isRaining: false // visual effect state
  },

  onLoad() {
    this.audioManager = audioManager
    // 强制初始化 seeds 数据，防止被缓存覆盖或丢失
    this.setData({
      seeds: this.data.seeds
    })
    this.loadData()
    // 启动生长计时器
    this.growthTimer = setInterval(() => {
      this.updateGrowth()
      this.trySpawnWeeds()
      this.updateInspection()
    }, 1000)
  },

  onShow() {
    this.updateGrowth() // 每次显示页面时更新一次状态
  },

  onUnload() {
    if (this.growthTimer) clearInterval(this.growthTimer)
    this.saveData()
  },

  onHide() {
    this.saveData()
  },

  loadData() {
    try {
      const data = wx.getStorageSync('farmData')
      const today = new Date().toDateString()

      if (data) {
        // 迁移旧数据结构 (plantedAt -> accumulatedTime)
        let plots = data.plots
        if (plots && plots.length > 0 && typeof plots[0].accumulatedTime === 'undefined') {
          const now = Date.now()
          plots = plots.map(p => ({
            ...p,
            accumulatedTime: p.plantedAt ? (now - p.plantedAt) : 0,
            lastUpdateTime: now,
            hasWeeds: false
          }))
        }

        // 恢复 Rain Prayer 数据
        let rainData = data.rainPrayer || { count: 0, lastDate: today, maxDaily: 3 }
        if (rainData.lastDate !== today) {
          rainData = { count: 0, lastDate: today, maxDaily: 3 }
        }

        // 确保 plots 数据有效
        if (!plots || !Array.isArray(plots) || plots.length !== 9) {
          plots = this.initPlots()
        }

        this.setData({
          plots: plots,
          score: typeof data.score === 'number' ? data.score : 100,
          rainPrayer: rainData
        })
      } else {
        this.setData({
          plots: this.initPlots(),
          score: 100,
          rainPrayer: { count: 0, lastDate: today, maxDaily: 3 }
        })
      }
    } catch (e) {
      console.error('读取存档失败', e)
      this.setData({ plots: this.initPlots(), score: 100 })
    }
  },

  saveData() {
    try {
      wx.setStorageSync('farmData', {
        plots: this.data.plots,
        score: this.data.score,
        rainPrayer: this.data.rainPrayer
      })
      wx.setStorageSync('farmLastSaveTime', Date.now())
    } catch (e) {
      console.error('保存存档失败', e)
    }
  },

  initPlots() {
    // 初始化 9 块土地
    return Array(9).fill(null).map((_, index) => ({
      id: index,
      status: 'empty', // empty, growing, ready
      plant: null,
      accumulatedTime: 0, // 已生长毫秒数
      lastUpdateTime: Date.now(),
      duration: 0,
      growthProgress: 0,
      hasWeeds: false
    }))
  },

  updateGrowth() {
    const now = Date.now()
    let hasChanges = false

    const plots = this.data.plots.map(plot => {
      if (plot.status === 'growing') {
        const timeDelta = now - plot.lastUpdateTime

        // 生长速度因子：杂草会减慢生长 (0.5x)
        const speedFactor = plot.hasWeeds ? 0.5 : 1.0

        // 累加生长时间
        const newAccumulated = plot.accumulatedTime + (timeDelta * speedFactor)

        let progress = Math.min(100, Math.floor((newAccumulated / plot.duration) * 100))

        // 状态变更检测
        if (progress >= 100 && plot.growthProgress < 100) {
          hasChanges = true
          return {
            ...plot,
            status: 'ready',
            growthProgress: 100,
            accumulatedTime: newAccumulated,
            lastUpdateTime: now
          }
        } else {
          // 即使进度显示没变，也要更新内部时间
          return {
            ...plot,
            growthProgress: progress,
            accumulatedTime: newAccumulated,
            lastUpdateTime: now
          }
        }
      } else {
        // 非生长状态也要更新 lastUpdateTime 防止时间跳变
        return { ...plot, lastUpdateTime: now }
      }
    })

    // 只有在视觉进度变化或状态变化时才 setData，但这里为了逻辑简单每次都更新 plots
    // 实际优化可以 diff
    this.setData({ plots })
  },

  // --- 防作弊/防冲突检查 ---
  checkInteraction() {
    const now = Date.now()
    if (now - this.data.lastInteractionTime < 2000) {
      wx.showToast({ title: '操作太频繁了', icon: 'none' })
      return false
    }
    // 简单的时间校验：如果当前时间小于上次更新时间，可能是修改了系统时间
    const lastSaveTime = wx.getStorageSync('farmLastSaveTime') || 0
    if (now < lastSaveTime) {
       console.warn('检测到时间异常，自动修正', now, lastSaveTime)
       // 不再锁死，而是重置时间
       wx.setStorageSync('farmLastSaveTime', now)
    }

    this.setData({ lastInteractionTime: now })
    return true
  },

  // --- 杂草逻辑 ---
  trySpawnWeeds() {
    // 每秒 5% 概率生成杂草，仅限正在生长且没有杂草的土地
    if (Math.random() > 0.05) return

    const growingPlots = this.data.plots
      .map((p, i) => ({ ...p, index: i }))
      .filter(p => p.status === 'growing' && !p.hasWeeds)

    if (growingPlots.length > 0) {
      const target = growingPlots[Math.floor(Math.random() * growingPlots.length)]
      const plots = this.data.plots
      plots[target.index].hasWeeds = true
      this.setData({ plots })
      // 可以在这里播放一个提示音效
    }
  },

  removeWeeds(e) {
    if (!this.checkInteraction()) return
    const { index } = e.currentTarget.dataset
    const plot = this.data.plots[index]

    if (plot.hasWeeds) {
      const plots = this.data.plots
      plots[index].hasWeeds = false
      this.setData({ plots })
      wx.showToast({ title: '除草成功', icon: 'success' })
      this.audioManager.playNote('C6', 100) // 高音提示
    }
  },

  // --- 施肥逻辑 ---
  onFertilize() {
    const index = this.data.targetPlotIndex
    if (index === -1) return

    const plot = this.data.plots[index]

    if (plot.status !== 'growing') return

    if (!this.checkInteraction()) return

    const cost = 50
    if (this.data.score < cost) {
      wx.showToast({ title: '金币不足 (需50)', icon: 'none' })
      return
    }

    wx.showModal({
      title: '施肥',
      content: '花费 50 金币加速 20% 生长？',
      success: (res) => {
        if (res.confirm) {
          const plots = this.data.plots
          // 增加 20% 的持续时间的毫秒数
          const boost = plot.duration * 0.2
          plots[index].accumulatedTime += boost

          this.setData({
            plots,
            score: this.data.score - cost,
            showDetailPanel: false,
            targetPlotIndex: -1
          })

          wx.showToast({ title: '施肥成功', icon: 'success' })
          this.audioManager.playNote('E5', 300)
        }
      }
    })
  },

  // --- 求雨逻辑 ---
  prayForRain() {
    if (!this.checkInteraction()) return
    const { count, maxDaily } = this.data.rainPrayer
    if (count >= maxDaily) {
      wx.showToast({ title: '今天求雨次数已用完', icon: 'none' })
      return
    }

    // 播放动画效果
    this.setData({ isRaining: true })
    this.audioManager.playChord(['C4', 'E4', 'G4', 'C5'], 2000) // 神圣的和弦

    setTimeout(() => {
      this.setData({ isRaining: false })

      // 50% 成功率
      const success = Math.random() > 0.5

      if (success) {
        const reward = Math.floor(Math.random() * 50) + 50 // 50-100 金币
        this.setData({
          score: this.data.score + reward,
          rainPrayer: { ...this.data.rainPrayer, count: count + 1 }
        })
        wx.showToast({ title: `求雨成功! +${reward}金币`, icon: 'success' })
      } else {
        this.setData({
          rainPrayer: { ...this.data.rainPrayer, count: count + 1 }
        })
        wx.showToast({ title: '求雨失败，再接再厉', icon: 'none' })
      }
      this.saveData()
    }, 2000)
  },

  // --- 巡查逻辑 ---
  startInspection() {
    if (!this.checkInteraction()) return
    if (this.data.inspection.active) return

    this.setData({
      inspection: {
        active: true,
        progress: 0,
        duration: 30
      }
    })

    wx.showToast({ title: '开始巡查农场...', icon: 'loading', duration: 1000 })
  },

  updateInspection() {
    if (!this.data.inspection.active) return

    const { progress, duration } = this.data.inspection
    if (progress >= duration) {
      // 完成巡查
      const reward = 30 // 固定奖励
      this.setData({
        score: this.data.score + reward,
        inspection: {
          active: false,
          progress: 0,
          duration: 30
        }
      })
      wx.showToast({ title: `巡查结束 +${reward}金币`, icon: 'success' })
      this.audioManager.playNote('C5', 500)
    } else {
      this.setData({
        ['inspection.progress']: progress + 1
      })
    }
  },

  // --- 基础交互 ---
  onPlotTap(e) {
    const { index } = e.currentTarget.dataset
    const plot = this.data.plots[index]

    if (plot.hasWeeds) {
      this.removeWeeds(e)
      return
    }

    if (plot.status === 'empty') {
      this.setData({
        showSeedPanel: true,
        targetPlotIndex: index
      })
    } else if (plot.status === 'ready') {
      this.harvest(index)
    } else {
      // 生长中，显示详情面板
      this.setData({
        showDetailPanel: true,
        targetPlotIndex: index
      })
    }
  },

  onClosePanel() {
    this.setData({
      showSeedPanel: false,
      showDetailPanel: false,
      targetPlotIndex: -1
    })
  },

  onSelectSeed(e) {
    if (!this.checkInteraction()) return
    const { seed } = e.currentTarget.dataset
    const index = this.data.targetPlotIndex

    if (this.data.score < seed.price) {
      wx.showToast({ title: '金币不足', icon: 'none' })
      return
    }

    if (index !== -1) {
      // 扣除金币
      const newScore = this.data.score - seed.price

      // 种植
      const plots = this.data.plots
      plots[index] = {
        ...plots[index],
        status: 'growing',
        plant: seed,
        accumulatedTime: 0,
        lastUpdateTime: Date.now(),
        duration: seed.duration,
        growthProgress: 0,
        hasWeeds: false
      }

      this.setData({
        score: newScore,
        plots,
        showSeedPanel: false,
        targetPlotIndex: -1
      })

      // 播放种植音效 (短促音)
      this.audioManager.playNote(seed.note, 200)

      // 立即保存
      this.saveData()
    }
  },

  harvest(index) {
    if (!this.checkInteraction()) return
    const plot = this.data.plots[index]
    if (plot.status !== 'ready') return

    const reward = plot.plant.reward
    const newScore = this.data.score + reward

    // 播放收获音效 (完整音符)
    this.audioManager.playNote(plot.plant.note, 1000)

    // 重置土地
    const plots = this.data.plots
    plots[index] = {
      id: index,
      status: 'empty',
      plant: null,
      accumulatedTime: 0,
      lastUpdateTime: Date.now(),
      duration: 0,
      growthProgress: 0,
      hasWeeds: false
    }

    this.setData({
      score: newScore,
      plots
    })

    wx.showToast({ title: `收获 +${reward}`, icon: 'success' })
    this.saveData()
  }
})
