const responsiveManager = require('../../../../utils/responsive.js')
const storageManager = require('../../../../utils/storage.js')

Page({
  data: {
    // 响应式数据
    deviceClass: '',
    isTablet: false,

    // 模块状态
    currentStep: 0,
    totalSteps: 4,
    moduleProgress: {
      completed: false,
      score: 0,
      accuracy: 0,
      attempts: 0,
      chordsMastered: []
    },

    // 学习步骤
    steps: [
      { title: '和弦概念', description: '学习和弦的基本知识', icon: '🎹' },
      { title: '和弦练习', description: '掌握不同和弦类型', icon: '🎵' },
      { title: '和弦问答', description: '测试和弦识别能力', icon: '❓' },
      { title: '完成测试', description: '总结学习成果', icon: '🎉' }
    ],

    // 当前页面状态
    pageType: 'introduction', // introduction, learning, quiz, result

    // 和弦数据结构
    chordTypes: [],
    sevenChords: [],
    chordProgressions: [],

    // 播放状态
    selectedChord: null,
    isPlaying: false,
    playMode: 'block', // block (柱式), arpeggio (琶音)
    currentRoot: 'C',

    // 问答系统
    currentQuestionIndex: 0,
    questions: [],
    currentQuestion: null,
    selectedAnswer: -1,
    showExplanation: false,
    correctAnswers: 0,
    quizStartTime: 0,
    answerTimes: [],

    // 学习内容
    learningContent: {},

    // 测试结果
    testResult: {
      score: 0,
      correct: 0,
      total: 0,
      accuracy: 0,
      timeSpent: 0,
      grade: '',
      skillsMastered: []
    }
  },

  onLoad() {
    console.log('🎹 和弦基础模块加载')
    this.adaptPage()
    this.initModule()
    this.startTime = Date.now()
  },

  onShow() {
    this.loadProgress()
  },

  onUnload() {
    this.saveProgress()
  },

  adaptPage() {
    const adaptedData = responsiveManager.adaptPageData({})
    this.setData({
      deviceClass: adaptedData.deviceClass,
      isTablet: adaptedData.isTablet
    })
  },

  initModule() {
    this.loadProgress()
    this.initChordData()
    this.initQuestions()
    this.initLearningContent()
  },

  /**
   * 初始化和弦数据
   */
  initChordData() {
    const chordTypes = [
      {
        name: '大三和弦',
        symbol: 'Major',
        abbr: 'M',
        intervals: [0, 4, 7], // 根音、大三度、纯五度
        color: '#FF6B6B',
        mood: '明亮、欢快',
        description: '由根音、大三度和纯五度构成',
        examples: ['C', 'G', 'F', 'D']
      },
      {
        name: '小三和弦',
        symbol: 'minor',
        abbr: 'm',
        intervals: [0, 3, 7], // 根音、小三度、纯五度
        color: '#4ECDC4',
        mood: '柔和、忧郁',
        description: '由根音、小三度和纯五度构成',
        examples: ['Am', 'Em', 'Dm', 'Bm']
      },
      {
        name: '增三和弦',
        symbol: 'Augmented',
        abbr: 'aug',
        intervals: [0, 4, 8], // 根音、大三度、增五度
        color: '#9B59B6',
        mood: '紧张、悬浮',
        description: '由根音、大三度和增五度构成',
        examples: ['Caug', 'Gaug']
      },
      {
        name: '减三和弦',
        symbol: 'Diminished',
        abbr: 'dim',
        intervals: [0, 3, 6], // 根音、小三度、减五度
        color: '#E67E22',
        mood: '不稳定、紧张',
        description: '由根音、小三度和减五度构成',
        examples: ['Cdim', 'Bdim']
      }
    ]

    const sevenChords = [
      {
        name: '大七和弦',
        symbol: 'Major 7th',
        abbr: 'maj7',
        intervals: [0, 4, 7, 11], // 根音、大三度、纯五度、大七度
        color: '#3498DB',
        mood: '梦幻、温暖',
        description: '大三和弦加大七度',
        examples: ['Cmaj7', 'Gmaj7']
      },
      {
        name: '小七和弦',
        symbol: 'minor 7th',
        abbr: 'm7',
        intervals: [0, 3, 7, 10], // 根音、小三度、纯五度、小七度
        color: '#2ECC71',
        mood: '柔和、爵士',
        description: '小三和弦加小七度',
        examples: ['Am7', 'Dm7']
      },
      {
        name: '属七和弦',
        symbol: 'Dominant 7th',
        abbr: '7',
        intervals: [0, 4, 7, 10], // 根音、大三度、纯五度、小七度
        color: '#F39C12',
        mood: '紧张、需要解决',
        description: '大三和弦加小七度',
        examples: ['G7', 'D7', 'A7']
      },
      {
        name: '半减七和弦',
        symbol: 'Half-diminished',
        abbr: 'm7♭5',
        intervals: [0, 3, 6, 10], // 根音、小三度、减五度、小七度
        color: '#95A5A6',
        mood: '暗淡、不稳定',
        description: '减三和弦加小七度',
        examples: ['Bm7♭5', 'Em7♭5']
      }
    ]

    const chordProgressions = [
      {
        name: '经典流行进行',
        progression: ['C', 'Am', 'F', 'G'],
        description: 'I-vi-IV-V，最常见的流行歌曲和弦进行',
        songs: ['让我们荡起双桨', '小星星']
      },
      {
        name: '卡农进行',
        progression: ['C', 'G', 'Am', 'Em', 'F', 'C', 'F', 'G'],
        description: 'I-V-vi-iii-IV-I-IV-V，经典的卡农和弦进行',
        songs: ['卡农', '遇见']
      },
      {
        name: '布鲁斯进行',
        progression: ['C7', 'F7', 'C7', 'G7'],
        description: '12小节布鲁斯，使用属七和弦',
        songs: ['布鲁斯音乐']
      },
      {
        name: '爵士251进行',
        progression: ['Dm7', 'G7', 'Cmaj7'],
        description: 'ii-V-I，爵士乐最常用的和弦进行',
        songs: ['爵士标准曲']
      }
    ]

    this.setData({
      chordTypes,
      sevenChords,
      chordProgressions
    })
  },

  /**
   * 初始化问题
   */
  initQuestions() {
    const questions = [
      {
        question: '听和弦：这是哪种三和弦？',
        type: 'listening',
        chord: { root: 'C', type: 'Major', intervals: [0, 4, 7] },
        options: ['大三和弦', '小三和弦', '增三和弦', '减三和弦'],
        correct: 0,
        explanation: 'C大三和弦由C-E-G三个音组成，听起来明亮欢快。'
      },
      {
        question: '听和弦：这个和弦的情绪是？',
        type: 'listening',
        chord: { root: 'A', type: 'minor', intervals: [0, 3, 7] },
        options: ['明亮欢快', '柔和忧郁', '紧张悬浮', '不稳定'],
        correct: 1,
        explanation: 'A小三和弦由A-C-E组成，小三度音程使其听起来柔和忧郁。'
      },
      {
        question: '和弦理论：大三和弦由哪些音程构成？',
        type: 'theory',
        options: ['根音+大三度+纯五度', '根音+小三度+纯五度', '根音+大三度+增五度', '根音+小三度+减五度'],
        correct: 0,
        explanation: '大三和弦 = 根音 + 大三度(4个半音) + 纯五度(7个半音)。'
      },
      {
        question: '和弦构建：C大三和弦包含哪些音？',
        type: 'construction',
        options: ['C-E-G', 'C-E♭-G', 'C-E-G#', 'C-E♭-G♭'],
        correct: 0,
        explanation: 'C大三和弦 = C(根音) + E(大三度) + G(纯五度)。'
      },
      {
        question: '听和弦：这是三和弦还是七和弦？',
        type: 'listening',
        chord: { root: 'C', type: 'Major7', intervals: [0, 4, 7, 11] },
        options: ['三和弦', '七和弦', '九和弦', '挂留和弦'],
        correct: 1,
        explanation: '这是Cmaj7和弦，包含4个音：C-E-G-B，是七和弦。'
      },
      {
        question: '和弦功能：在C大调中，G7和弦的功能是？',
        type: 'theory',
        options: ['主和弦', '下属和弦', '属和弦', '副属和弦'],
        correct: 2,
        explanation: 'G7是C大调的属七和弦(V7)，具有强烈的解决到主和弦的倾向。'
      }
    ]

    this.setData({
      questions,
      currentQuestion: questions[0]
    })
  },

  /**
   * 初始化学习内容
   */
  initLearningContent() {
    const learningContent = {
      chordConcepts: [
        {
          concept: '和弦',
          description: '三个或三个以上不同音高的音同时发声',
          icon: '🎹',
          example: 'C-E-G同时弹奏'
        },
        {
          concept: '三和弦',
          description: '由三个音按三度关系叠置而成',
          icon: '3️⃣',
          example: '根音+三音+五音'
        },
        {
          concept: '七和弦',
          description: '在三和弦基础上再叠加一个三度音',
          icon: '7️⃣',
          example: '根音+三音+五音+七音'
        },
        {
          concept: '和弦进行',
          description: '和弦按一定规律连续进行',
          icon: '➡️',
          example: 'C-Am-F-G'
        }
      ],
      chordFunctions: [
        {
          function: '主和弦 (I)',
          description: '调式的中心，最稳定',
          chords: ['C', 'Cmaj7'],
          feeling: '稳定、结束感'
        },
        {
          function: '下属和弦 (IV)',
          description: '离开主和弦，制造变化',
          chords: ['F', 'Fmaj7'],
          feeling: '离开、准备'
        },
        {
          function: '属和弦 (V)',
          description: '强烈倾向回到主和弦',
          chords: ['G', 'G7'],
          feeling: '紧张、需要解决'
        },
        {
          function: '副属和弦 (vi)',
          description: '代替主和弦，柔和色彩',
          chords: ['Am', 'Am7'],
          feeling: '柔和、替代'
        }
      ],
      practiceTips: [
        {
          title: '听辨色彩',
          description: '大三和弦明亮，小三和弦柔和',
          icon: '👂'
        },
        {
          title: '构建练习',
          description: '从根音开始，按音程关系叠加',
          icon: '🏗️'
        },
        {
          title: '进行感受',
          description: '弹奏常见和弦进行，感受和声流动',
          icon: '🌊'
        },
        {
          title: '歌曲应用',
          description: '分析喜欢的歌曲使用了哪些和弦',
          icon: '🎵'
        }
      ]
    }

    this.setData({ learningContent })
  },

  loadProgress() {
    try {
      const progress = storageManager.getModuleProgress('chord')
      this.setData({ moduleProgress: progress })
    } catch (error) {
      console.error('❌ 加载进度失败:', error)
    }
  },

  saveProgress() {
    try {
      const timeSpent = Math.floor((Date.now() - this.startTime) / 1000)
      const updatedProgress = {
        ...this.data.moduleProgress,
        timeSpent: this.data.moduleProgress.timeSpent + timeSpent
      }
      storageManager.setModuleProgress('chord', updatedProgress)
    } catch (error) {
      console.error('❌ 保存进度失败:', error)
    }
  },

  /**
   * 导航方法
   */
  onNextStep() {
    const nextStep = this.data.currentStep + 1
    if (nextStep >= this.data.totalSteps) {
      this.completeModule()
    } else {
      this.setData({
        currentStep: nextStep,
        pageType: this.getPageTypeByStep(nextStep)
      })
    }
  },

  onPrevStep() {
    const prevStep = Math.max(0, this.data.currentStep - 1)
    this.setData({
      currentStep: prevStep,
      pageType: this.getPageTypeByStep(prevStep)
    })
  },

  getPageTypeByStep(step) {
    const pageTypes = ['introduction', 'learning', 'quiz', 'result']
    return pageTypes[step] || 'introduction'
  },

  onStartLearning() {
    this.setData({
      currentStep: 1,
      pageType: 'learning'
    })
  },

  /**
   * 和弦选择
   */
  onSelectChord(e) {
    const { chord } = e.currentTarget.dataset
    wx.vibrateShort({ type: 'light' })
    this.setData({ selectedChord: chord })
  },

  /**
   * 切换播放模式
   */
  onTogglePlayMode() {
    const newMode = this.data.playMode === 'block' ? 'arpeggio' : 'block'
    this.setData({ playMode: newMode })
  },

  /**
   * 选择根音
   */
  onSelectRoot(e) {
    const { root } = e.currentTarget.dataset
    this.setData({ currentRoot: root })
  },

  /**
   * 播放和弦
   */
  async playChord() {
    if (!this.data.selectedChord) {
      wx.showToast({ title: '请先选择和弦', icon: 'none' })
      return
    }

    if (this.data.isPlaying) {
      this.setData({ isPlaying: false })
      return
    }

    this.setData({ isPlaying: true })

    try {
      const notes = this.buildChordNotes(this.data.currentRoot, this.data.selectedChord.intervals)

      if (this.data.playMode === 'block') {
        await this.playBlockChord(notes)
      } else {
        await this.playArpeggioChord(notes)
      }
    } catch (error) {
      console.error('播放和弦失败:', error)
    } finally {
      this.setData({ isPlaying: false })
    }
  },

  /**
   * 构建和弦音符
   */
  buildChordNotes(root, intervals) {
    const notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
    const rootIndex = notes.indexOf(root)

    return intervals.map(interval => {
      const noteIndex = (rootIndex + interval) % 12
      return notes[noteIndex]
    })
  },

  /**
   * 播放柱式和弦
   */
  async playBlockChord(notes) {
    const app = getApp()
    if (app.audioManager && app.audioManager.isEnabled()) {
      await app.audioManager.playChord(notes, 2000)
    }
  },

  /**
   * 播放琶音
   */
  async playArpeggioChord(notes) {
    const app = getApp()
    if (app.audioManager && app.audioManager.isEnabled()) {
      for (let note of notes) {
        await app.audioManager.playNote(note, 500)
        await this.sleep(400)
      }
    }
  },

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms))
  },

  /**
   * 播放和弦进行
   */
  async playProgression(e) {
    const { progression } = e.currentTarget.dataset

    if (this.data.isPlaying) {
      this.setData({ isPlaying: false })
      return
    }

    this.setData({ isPlaying: true })

    try {
      for (let chordName of progression.progression) {
        const chordInfo = this.parseChordName(chordName)
        const notes = this.buildChordNotes(chordInfo.root, chordInfo.intervals)
        await this.playBlockChord(notes)
        await this.sleep(500)
      }
    } catch (error) {
      console.error('播放和弦进行失败:', error)
    } finally {
      this.setData({ isPlaying: false })
    }
  },

  /**
   * 解析和弦名称
   */
  parseChordName(chordName) {
    let root = chordName[0]
    let type = chordName.substring(1)

    if (chordName[1] === '#' || chordName[1] === 'b') {
      root = chordName.substring(0, 2)
      type = chordName.substring(2)
    }

    let intervals = [0, 4, 7] // 默认大三和弦

    if (type === 'm' || type.startsWith('m')) {
      intervals = [0, 3, 7] // 小三和弦
    }
    if (type.includes('7') && !type.includes('maj7')) {
      intervals = [0, 4, 7, 10] // 属七和弦
    }
    if (type.includes('maj7')) {
      intervals = [0, 4, 7, 11] // 大七和弦
    }
    if (type.includes('m7') && !type.includes('♭5')) {
      intervals = [0, 3, 7, 10] // 小七和弦
    }
    if (type.includes('m7♭5')) {
      intervals = [0, 3, 6, 10] // 半减七和弦
    }
    if (type.includes('aug')) {
      intervals = [0, 4, 8] // 增三和弦
    }
    if (type.includes('dim')) {
      intervals = [0, 3, 6] // 减三和弦
    }

    return { root, intervals }
  },

  /**
   * 测验系统
   */
  onStartQuiz() {
    this.setData({
      currentStep: 2,
      pageType: 'quiz',
      currentQuestionIndex: 0,
      correctAnswers: 0,
      showExplanation: false,
      selectedAnswer: -1,
      answerTimes: [],
      quizStartTime: Date.now()
    })
    this.loadQuestion()
  },

  loadQuestion() {
    const index = this.data.currentQuestionIndex
    if (index < this.data.questions.length) {
      this.setData({
        currentQuestion: this.data.questions[index],
        selectedAnswer: -1,
        showExplanation: false
      })

      if (this.data.currentQuestion.type === 'listening') {
        setTimeout(() => {
          this.playQuizChord()
        }, 500)
      }
    } else {
      this.finishQuiz()
    }
  },

  async playQuizChord() {
    const { chord } = this.data.currentQuestion
    try {
      const notes = this.buildChordNotes(chord.root, chord.intervals)
      await this.playBlockChord(notes)
    } catch (error) {
      console.error('播放测验和弦失败:', error)
    }
  },

  onSelectAnswer(e) {
    const { answerIndex } = e.currentTarget.dataset
    const { currentQuestion } = this.data
    const answerTime = Date.now()

    wx.vibrateShort({ type: 'light' })

    this.setData({
      selectedAnswer: answerIndex,
      answerTimes: [...this.data.answerTimes, answerTime - this.data.quizStartTime]
    })

    const isCorrect = answerIndex === currentQuestion.correct

    if (isCorrect) {
      this.setData({ correctAnswers: this.data.correctAnswers + 1 })
      const app = getApp()
      app.updateScore(10, 'chord')
      wx.showToast({ title: '回答正确！🎉', icon: 'success', duration: 1500 })
    } else {
      wx.showToast({ title: '回答错误', icon: 'error', duration: 1500 })
    }

    this.setData({ showExplanation: true })
  },

  onNextQuestion() {
    const nextIndex = this.data.currentQuestionIndex + 1
    this.setData({ currentQuestionIndex: nextIndex })

    if (nextIndex < this.data.questions.length) {
      setTimeout(() => {
        this.loadQuestion()
      }, 300)
    } else {
      this.finishQuiz()
    }
  },

  finishQuiz() {
    const correct = this.data.correctAnswers
    const total = this.data.questions.length
    const accuracy = Math.round((correct / total) * 100)
    const score = correct * 10
    const timeSpent = Math.floor((Date.now() - this.data.quizStartTime) / 1000)

    let grade = ''
    if (accuracy >= 90) grade = '优秀'
    else if (accuracy >= 80) grade = '良好'
    else if (accuracy >= 70) grade = '中等'
    else if (accuracy >= 60) grade = '及格'
    else grade = '需要努力'

    const skillsMastered = this.calculateMasteredSkills()

    const result = {
      score,
      correct,
      total,
      accuracy,
      timeSpent,
      grade,
      skillsMastered
    }

    const app = getApp()
    const newScore = this.data.moduleProgress.score + score
    const newAccuracy = Math.round((newScore / 100) * 100)

    app.setModuleProgress('chord', {
      score: newScore,
      accuracy: newAccuracy,
      completed: accuracy >= 60,
      attempts: this.data.moduleProgress.attempts + 1,
      chordsMastered: skillsMastered
    })

    this.setData({
      testResult: result,
      currentStep: 3,
      pageType: 'result'
    })
  },

  calculateMasteredSkills() {
    const mastered = []
    const correctListening = this.data.questions
      .filter(q => q.type === 'listening')
      .map((q, index) => this.data.answerTimes[index] > 0)
      .filter(Boolean).length

    if (correctListening >= 2) mastered.push('和弦听辨能力')
    if (this.data.correctAnswers >= 4) mastered.push('和弦理论知识')
    if (this.data.correctAnswers >= 5) mastered.push('和弦构建能力')

    return mastered
  },

  completeModule() {
    const app = getApp()
    app.setModuleProgress('chord', {
      completed: true,
      score: Math.max(this.data.moduleProgress.score, 50),
      accuracy: 100,
      attempts: this.data.moduleProgress.attempts + 1
    })

    wx.showToast({
      title: '🎉 模块完成！',
      icon: 'success',
      duration: 2000
    })

    setTimeout(() => {
      wx.navigateBack()
    }, 2000)
  },

  onResetQuiz() {
    this.setData({
      currentStep: 2,
      pageType: 'quiz',
      currentQuestionIndex: 0,
      correctAnswers: 0,
      selectedAnswer: -1,
      showExplanation: false
    })
    this.loadQuestion()
  },

  onShareAppMessage() {
    return {
      title: '🎹 我正在学习和弦基础',
      path: '/pages/modules/theory/chord/chord',
      imageUrl: '/assets/images/share-chord.png'
    }
  }
})