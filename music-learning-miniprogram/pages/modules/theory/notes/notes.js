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
      timeSpent: 0
    },

    // 学习步骤
    steps: [
      {
        title: '认识音符',
        description: '学习基础音符符号',
        icon: '🎵'
      },
      {
        title: '音高概念',
        description: '理解音的高低关系',
        icon: '📊'
      },
      {
        title: '互动问答',
        description: '测试你的学习成果',
        icon: '❓'
      },
      {
        title: '完成测试',
        description: '总结学习内容',
        icon: '🎉'
      }
    ],

    // 当前页面状态
    pageType: 'introduction', // introduction, learning, quiz, result

    // 音符数据
    notes: [
      { name: 'C', symbol: '𝅘', frequency: 261.63, color: '#FF6B6B', description: '中央C' },
      { name: 'D', symbol: '𝅘𝅥', frequency: 293.66, color: '#FFA500', description: 'D音' },
      { name: 'E', symbol: '𝅘𝅥𝅥', frequency: 329.63, color: '#FFD700', description: 'E音' },
      { name: 'F', symbol: '𝅘𝅥𝅥𝅥', frequency: 349.23, color: '#4ECDC4', description: 'F音' },
      { name: 'G', symbol: '𝅘𝅥𝅥𝅥𝅥', frequency: 392.00, color: '#45B7D1', description: 'G音' },
      { name: 'A', symbol: '𝅘𝅥𝅥𝅥𝅥𝅥', frequency: 440.00, color: '#9B59B6', description: 'A音' },
      { name: 'B', symbol: '𝅘𝅥𝅥𝅥𝅥𝅥𝅥', frequency: 493.88, color: '#2ECC71', description: 'B音' }
    ],

    // 音高数据
    octaves: [
      { name: '低音', range: [1, 3], color: '#87CEEB' },
      { name: '中音', range: [4, 5], color: '#98D8C8' },
      { name: '高音', range: [6, 8], color: '#F7DC6F' }
    ],

    // 当前选中的音符
    selectedNote: null,
    selectedOctave: 4,
    playingNote: null,

    // 问答系统
    currentQuestionIndex: 0,
    questions: [
      {
        question: '在音乐中，"C" 音在钢琴上的位置是？',
        options: ['中央C', '高音C', '低音C', '最高C'],
        correct: 0,
        explanation: '中央C是钢琴键盘中央的C音，是音乐学习的基准音。',
        audioHint: 'notes/c.mp3'
      },
      {
        question: '下列哪个音名在C大调音阶中排第三？',
        options: ['D', 'E', 'F', 'G'],
        correct: 1,
        explanation: 'C大调音阶为：C, D, E, F, G, A, B, C。E是第三个音。',
        audioHint: 'notes/e.mp3'
      },
      {
        question: '一个八度包含多少个半音？',
        options: ['8', '10', '12', '14'],
        correct: 2,
        explanation: '一个八度包含12个半音，包括7个白键和5个黑键。',
        audioHint: null
      },
      {
        question: '音符的时值表示什么？',
        options: ['音的高低', '音的长短', '音的强弱', '音的音色'],
        correct: 1,
        explanation: '音符的时值表示音的长短，如全音符、二分音符、四分音符等。',
        audioHint: null
      },
      {
        question: '标准的音高参考音是？',
        options: ['中央A (A4)', '中央C (C4)', '高音C (C5)', '低音A (A3)'],
        correct: 0,
        explanation: '标准音高参考音是A4，频率为440Hz，常用于乐器调音。',
        audioHint: 'notes/a.mp3'
      }
    ],

    currentQuestion: null,
    selectedAnswer: -1,
    showExplanation: false,
    correctAnswers: 0,
    quizStartTime: 0,
    answerTimes: [],

    // 学习内容
    learningContent: {
      noteSymbols: [
        { symbol: '𝅝', name: '全音符', duration: '4拍' },
        { symbol: '𝅗𝅥', name: '二分音符', duration: '2拍' },
        { symbol: '♩', name: '四分音符', duration: '1拍' },
        { symbol: '♪', name: '八分音符', duration: '半拍' },
        { symbol: '𝅮', name: '十六分音符', duration: '1/4拍' }
      ],
      clefTypes: [
        { name: '高音谱号', symbol: '𝄞', description: '用于记录高音' },
        { name: '低音谱号', symbol: '𝄢', description: '用于记录低音' }
      ]
    },

    // 测试结果
    testResult: {
      score: 0,
      correct: 0,
      total: 0,
      accuracy: 0,
      timeSpent: 0,
      grade: ''
    }
  },

  onLoad() {
    console.log('🎵 音符与音高模块加载')

    // 响应式适配
    this.adaptPage()

    // 初始化模块
    this.initModule()

    // 记录开始时间
    this.startTime = Date.now()
  },

  onShow() {
    // 刷新进度
    this.loadProgress()
  },

  onUnload() {
    // 保存进度和时间
    this.saveProgress()
  },

  /**
   * 响应式适配
   */
  adaptPage() {
    const adaptedData = responsiveManager.adaptPageData({})
    this.setData({
      deviceClass: adaptedData.deviceClass,
      isTablet: adaptedData.isTablet
    })
  },

  /**
   * 初始化模块
   */
  initModule() {
    // 加载保存的进度
    this.loadProgress()

    // 设置第一题
    this.setData({
      currentQuestion: this.data.questions[0],
      pageType: 'introduction'
    })
  },

  /**
   * 加载进度
   */
  loadProgress() {
    try {
      const progress = storageManager.getModuleProgress('notes')
      this.setData({
        moduleProgress: progress
      })
    } catch (error) {
      console.error('❌ 加载进度失败:', error)
    }
  },

  /**
   * 保存进度
   */
  saveProgress() {
    try {
      const timeSpent = Math.floor((Date.now() - this.startTime) / 1000)
      const updatedProgress = {
        ...this.data.moduleProgress,
        timeSpent: this.data.moduleProgress.timeSpent + timeSpent
      }

      storageManager.setModuleProgress('notes', updatedProgress)
    } catch (error) {
      console.error('❌ 保存进度失败:', error)
    }
  },

  /**
   * 进入下一步
   */
  onNextStep() {
    const nextStep = this.data.currentStep + 1

    if (nextStep >= this.data.totalSteps) {
      // 完成模块
      this.completeModule()
    } else {
      this.setData({
        currentStep: nextStep,
        pageType: this.getPageTypeByStep(nextStep)
      })
    }
  },

  /**
   * 根据步骤获取页面类型
   */
  getPageTypeByStep(step) {
    const pageTypes = ['introduction', 'learning', 'quiz', 'result']
    return pageTypes[step] || 'introduction'
  },

  /**
   * 上一步
   */
  onPrevStep() {
    const prevStep = Math.max(0, this.data.currentStep - 1)
    this.setData({
      currentStep: prevStep,
      pageType: this.getPageTypeByStep(prevStep)
    })
  },

  /**
   * 开始学习
   */
  onStartLearning() {
    this.setData({
      currentStep: 1,
      pageType: 'learning'
    })
  },

  /**
   * 选择音符
   */
  onSelectNote(e) {
    const { note } = e.currentTarget.dataset

    // 震动反馈
    wx.vibrateShort({
      type: 'light'
    })

    this.setData({
      selectedNote: note
    })

    // 播放音符
    this.playNote(note.name, note.frequency)
  },

  /**
   * 选择八度
   */
  onSelectOctave(e) {
    const { octave } = e.currentTarget.dataset
    this.setData({
      selectedOctave: parseInt(octave)
    })
  },

  /**
   * 播放音符
   */
  playNote(noteName, frequency = null) {
    try {
      const app = getApp()
      if (app.audioManager && app.audioManager.isEnabled()) {
        this.setData({ playingNote: noteName })

        // 播放音符音频
        app.audioManager.playNote(noteName, 1000).then(() => {
          this.setData({ playingNote: null })
        }).catch((error) => {
          console.warn('音符播放失败:', error)
          this.setData({ playingNote: null })
        })
      }
    } catch (error) {
      console.error('播放音符失败:', error)
    }
  },

  /**
   * 播放音高序列
   */
  playNoteSequence() {
    const sequence = this.data.notes.slice(0, 7)
    let index = 0

    const playNext = () => {
      if (index < sequence.length) {
        const note = sequence[index]
        this.playNote(note.name, note.frequency)
        index++
        setTimeout(playNext, 600)
      }
    }

    playNext()
  },

  /**
   * 播放八度音阶
   */
  playOctaveScale() {
    const notes = ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C']
    const octave = this.data.selectedOctave
    let index = 0

    const playNext = () => {
      if (index < notes.length) {
        this.playNote(notes[index])
        index++
        setTimeout(playNext, 500)
      }
    }

    playNext()
  },

  /**
   * 开始测验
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

  /**
   * 加载问题
   */
  loadQuestion() {
    const index = this.data.currentQuestionIndex
    if (index < this.data.questions.length) {
      this.setData({
        currentQuestion: this.data.questions[index],
        selectedAnswer: -1,
        showExplanation: false
      })

      // 播放提示音频
      if (this.data.currentQuestion.audioHint) {
        setTimeout(() => {
          this.playNote(this.data.currentQuestion.audioHint.replace('notes/', '').replace('.mp3', ''))
        }, 500)
      }
    } else {
      // 测完成
      this.finishQuiz()
    }
  },

  /**
   * 选择答案
   */
  onSelectAnswer(e) {
    const { answerIndex } = e.currentTarget.dataset
    const { currentQuestion } = this.data
    const answerTime = Date.now()

    // 震动反馈
    wx.vibrateShort({
      type: 'light'
    })

    this.setData({
      selectedAnswer: answerIndex,
      answerTimes: [...this.data.answerTimes, answerTime - this.data.quizStartTime]
    })

    // 检查答案
    const isCorrect = answerIndex === currentQuestion.correct

    if (isCorrect) {
      this.setData({
        correctAnswers: this.data.correctAnswers + 1
      })

      // 更新分数
      const app = getApp()
      app.updateScore(10, 'notes')

      // 成功反馈
      wx.showToast({
        title: '回答正确！🎉',
        icon: 'success',
        duration: 1500
      })
    } else {
      // 错误反馈
      wx.showToast({
        title: '回答错误',
        icon: 'error',
        duration: 1500
      })
    }

    // 显示解释
    this.setData({
      showExplanation: true
    })
  },

  /**
   * 下一题
   */
  onNextQuestion() {
    const nextIndex = this.data.currentQuestionIndex + 1
    this.setData({
      currentQuestionIndex: nextIndex
    })

    if (nextIndex < this.data.questions.length) {
      setTimeout(() => {
        this.loadQuestion()
      }, 300)
    } else {
      this.finishQuiz()
    }
  },

  /**
   * 完成测验
   */
  finishQuiz() {
    const correct = this.data.correctAnswers
    const total = this.data.questions.length
    const accuracy = Math.round((correct / total) * 100)
    const score = correct * 10
    const timeSpent = Math.floor((Date.now() - this.data.quizStartTime) / 1000)

    // 计算等级
    let grade = ''
    if (accuracy >= 90) grade = '优秀'
    else if (accuracy >= 80) grade = '良好'
    else if (accuracy >= 70) grade = '中等'
    else if (accuracy >= 60) grade = '及格'
    else grade = '需要努力'

    const result = {
      score,
      correct,
      total,
      accuracy,
      timeSpent,
      grade
    }

    // 更新进度
    const app = getApp()
    const newScore = this.data.moduleProgress.score + score
    const newAccuracy = Math.round((newScore / 100) * 100) // 假设满分100分

    app.setModuleProgress('notes', {
      score: newScore,
      accuracy: newAccuracy,
      completed: accuracy >= 60
    })

    this.setData({
      testResult: result,
      currentStep: 3,
      pageType: 'result'
    })
  },

  /**
   * 完成模块
   */
  completeModule() {
    // 标记模块完成
    const app = getApp()
    app.setModuleProgress('notes', {
      completed: true,
      score: Math.max(this.data.moduleProgress.score, 50),
      accuracy: 100
    })

    wx.showToast({
      title: '🎉 模块完成！',
      icon: 'success',
      duration: 2000
    })

    // 返回首页
    setTimeout(() => {
      wx.navigateBack()
    }, 2000)
  },

  /**
   * 重置测验
   */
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

  /**
   * 分享功能
   */
  onShareAppMessage() {
    return {
      title: '🎵 我正在学习音符与音高',
      path: '/pages/modules/theory/notes/notes',
      imageUrl: '/assets/images/share-notes.png'
    }
  }
})