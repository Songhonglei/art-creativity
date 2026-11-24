const app = getApp()

Page({
  data: {
    keys: [],
    startOctave: 3,
    octaveCount: 2,
    activeKeys: [], // 存储当前按下的音符 (fullNote)
    audioContext: null,
    showLabels: true,
    currentTab: 'practice', // practice, theory
    theoryContent: [
      { title: '认识琴键', content: '钢琴键盘由白键和黑键组成。白键代表全音，黑键代表半音。一组八度包含7个白键和5个黑键。\n\n白键：C D E F G A B\n黑键：C# D# F# G# A#' },
      { title: '音名与唱名', content: '音名是音符的字母名称，如 C、D、E。\n唱名是我们唱谱时用的名称，如 Do、Re、Mi。\n\n对应关系：\nC - Do\nD - Re\nE - Mi\nF - Fa\nG - Sol\nA - La\nB - Si' },
      { title: '基本指法', content: '钢琴指法用数字 1-5 表示：\n1: 拇指 (Thumb)\n2: 食指 (Index Finger)\n3: 中指 (Middle Finger)\n4: 无名指 (Ring Finger)\n5: 小指 (Little Finger)\n\n演奏时保持手型呈握球状，指尖触键。' },
      { title: '音阶练习', content: 'C大调音阶是最好的入门练习。\n\n右手：\nC(1) D(2) E(3) F(1) G(2) A(3) B(4) C(5)\n注意在 F 处穿指（拇指从3指下方穿过）。' }
    ]
  },

  onTabChange(e) {
    const tab = e.currentTarget.dataset.tab
    this.setData({ currentTab: tab })
  },

  onLoad() {
    this.initKeys()
  },

  initKeys() {
    const keys = []
    const notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

    for (let o = 0; o < this.data.octaveCount; o++) {
      const octave = this.data.startOctave + o
      notes.forEach((note, index) => {
        const isBlack = note.includes('#')
        keys.push({
          id: `${note}${octave}`,
          note: note,
          octave: octave,
          fullNote: `${note}${octave}`,
          type: isBlack ? 'black' : 'white',
          label: note,
          left: isBlack ? this.calculateBlackKeyLeft(keys) : 0
        })
      })
    }
    // 添加最后一个 C
    const lastOctave = this.data.startOctave + this.data.octaveCount
    keys.push({
      id: `C${lastOctave}`,
      note: 'C',
      octave: lastOctave,
      fullNote: `C${lastOctave}`,
      type: 'white',
      label: 'C'
    })

    this.setData({ keys })
  },

  calculateBlackKeyLeft(currentKeys) {
    // 简单的布局计算，实际在 CSS 中处理更灵活，这里仅作标识
    return 0
  },

  onKeyDown(e) {
    const { note } = e.currentTarget.dataset
    this.playNote(note)
    this.addActiveKey(note)
  },

  onKeyUp(e) {
    const { note } = e.currentTarget.dataset
    this.removeActiveKey(note)
  },

  playNote(noteName) {
    // 模拟播放，实际项目需要连接 AudioContext
    console.log(`🎵 Playing ${noteName}`)
    if (app.audioManager) {
      app.audioManager.playInstrument('piano', noteName)
    } else {
        // Fallback for development without audio files
        wx.vibrateShort({ type: 'light' })
    }
  },

  addActiveKey(noteId) {
    const activeKeys = [...this.data.activeKeys, noteId]
    this.setData({ activeKeys })
  },

  removeActiveKey(noteId) {
    const activeKeys = this.data.activeKeys.filter(k => k !== noteId)
    this.setData({ activeKeys })
  },

  toggleLabels() {
    this.setData({ showLabels: !this.data.showLabels })
  },

  changeOctave(e) {
    const { delta } = e.currentTarget.dataset
    let newStart = this.data.startOctave + delta
    if (newStart < 1) newStart = 1
    if (newStart > 6) newStart = 6

    this.setData({ startOctave: newStart }, () => {
      this.initKeys()
    })
  }
})
