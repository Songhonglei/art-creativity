const app = getApp()

Page({
  data: {
    activeDrum: null,
    currentTab: 'practice',
    theoryContent: [
      { title: '认识架子鼓', content: '架子鼓（Drum Kit）由多个打击乐器组成，主要包括：\n\n底鼓 (Kick Drum)：用脚踏板演奏，声音低沉有力。\n军鼓 (Snare Drum)：最核心的鼓，声音清脆。\n嗵嗵鼓 (Tom-toms)：通常有1-3个，音高不同。\n落地鼓 (Floor Tom)：声音深沉。\n\n镲片 (Cymbals)：\n踩镲 (Hi-Hat)：两片镲片闭合。\n吊镲 (Crash)：声音响亮，用于重音。\n叮叮镲 (Ride)：声音清脆，用于保持节奏。' },
      { title: '基本节奏', content: '最基本的摇滚节奏 (4/4拍)：\n\n1: Kick + Hi-Hat\n2: Snare + Hi-Hat\n3: Kick + Hi-Hat\n4: Snare + Hi-Hat\n\n"动 次 打 次"' },
      { title: '握棒姿势', content: '1. 匹配式 (Matched Grip)：双手手心向下，动作对称。\n2. 传统式 (Traditional Grip)：左手虎口夹棒，掌心向上（多用于爵士乐）。' }
    ],
    drums: [
      { id: 'crash', name: 'Crash', type: 'cymbal', top: 50, left: 20, width: 80, height: 80, color: '#f1c40f' },
      { id: 'ride', name: 'Ride', type: 'cymbal', top: 50, left: 220, width: 90, height: 90, color: '#f1c40f' },
      { id: 'hihat', name: 'Hi-Hat', type: 'cymbal', top: 150, left: 10, width: 70, height: 70, color: '#f39c12' },
      { id: 'tom1', name: 'Tom 1', type: 'drum', top: 120, left: 100, width: 70, height: 70, color: '#ecf0f1' },
      { id: 'tom2', name: 'Tom 2', type: 'drum', top: 120, left: 180, width: 70, height: 70, color: '#ecf0f1' },
      { id: 'snare', name: 'Snare', type: 'drum', top: 200, left: 60, width: 80, height: 80, color: '#bdc3c7' },
      { id: 'floor', name: 'Floor', type: 'drum', top: 200, left: 210, width: 90, height: 90, color: '#bdc3c7' },
      { id: 'kick', name: 'Kick', type: 'kick', top: 300, left: 125, width: 100, height: 100, color: '#2c3e50' }
    ]
  },

  onTabChange(e) {
    const tab = e.currentTarget.dataset.tab
    this.setData({ currentTab: tab })
  },

  onHitDrum(e) {
    const { id } = e.currentTarget.dataset
    console.log(`🥁 Hit: ${id}`)

    this.setData({ activeDrum: id })

    setTimeout(() => {
        this.setData({ activeDrum: null })
    }, 100)

    if (app.audioManager) {
      app.audioManager.playDrum(id)
    } else {
      wx.vibrateShort({ type: 'heavy' })
    }
  }
})
