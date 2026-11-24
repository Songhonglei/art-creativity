const app = getApp()

Page({
  data: {
    strings: [
      { name: '1', note: 'E4', thickness: 1 },
      { name: '2', note: 'B3', thickness: 1.2 },
      { name: '3', note: 'G3', thickness: 1.4 },
      { name: '4', note: 'D3', thickness: 1.6 },
      { name: '5', note: 'A2', thickness: 1.8 },
      { name: '6', note: 'E2', thickness: 2.0 }
    ],
    frets: [0, 1, 2, 3, 4], // 0 是空弦
    activeNote: null,
    currentTab: 'practice',
    theoryContent: [
      { title: '认识吉他', content: '吉他通常有6根弦，从粗到细分别是：E2, A2, D3, G3, B3, E4。\n\n标准调弦：\n6弦 (最粗) - E (Mi)\n5弦 - A (La)\n4弦 - D (Re)\n3弦 - G (Sol)\n2弦 - B (Si)\n1弦 (最细) - E (Mi)' },
      { title: '持琴姿势', content: '1. 坐姿：将琴凹处放在右腿上，琴身与身体平行。\n2. 站姿：使用背带，琴头约为45度上扬。\n\n左手：拇指抵在琴颈后方，手指按弦。\n右手：放在琴体宽处，手腕放松。' },
      { title: '六线谱 (TAB)', content: '六线谱由六条平行线组成，分别代表吉他的六根弦。\n线上数字代表左手需要按的品格数。\n\n0：空弦\n1：第1品\nX：不弹奏' },
      { title: '常用和弦', content: 'C大调常用和弦：\nC: x32010\nAm: x02210\nF: 133211\nG: 320003' }
    ]
  },

  onTabChange(e) {
    const tab = e.currentTarget.dataset.tab
    this.setData({ currentTab: tab })
  },

  onPlayNote(e) {
    const { stringIndex, fret } = e.currentTarget.dataset
    const string = this.data.strings[stringIndex]

    // 简单的音高计算逻辑 (仅作演示)
    // 实际应根据乐理计算频率或映射到音频文件
    const noteName = `${string.note} + ${fret}`

    console.log(`🎸 Strum: String ${string.name}, Fret ${fret}`)

    this.setData({ activeNote: `${stringIndex}-${fret}` })

    setTimeout(() => {
        this.setData({ activeNote: null })
    }, 200)

    if (app.audioManager) {
      // 传递偏移量给音频管理器
      app.audioManager.playGuitarNote(string.note, fret) // 播放空弦音
    } else {
       wx.vibrateShort({ type: 'light' })
    }
  }
})
