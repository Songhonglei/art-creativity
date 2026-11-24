'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { audioEngine, noteColors } from '@/lib/audio/audio-engine'
import { Note } from '@/types/audio.types'
import Button from '@/components/ui/Button'
import MarqueeText from '@/components/ui/MarqueeText'

interface NoteCard {
  note: string
  name: string
  octave: number
  frequency: number
  color: string
  description: string
}

const NoteCards: React.FC = () => {
  const [flippedCard, setFlippedCard] = useState<string | null>(null)
  const [completedNotes, setCompletedNotes] = useState<Set<string>>(new Set())
  const [isInitialized, setIsInitialized] = useState(false)
  const [initError, setInitError] = useState<string | null>(null)
  const [currentPlayingNote, setCurrentPlayingNote] = useState<string | null>(null)
  const [showCompletionToast, setShowCompletionToast] = useState(false)

  const notesData: NoteCard[] = [
    {
      note: 'C4',
      name: 'Do',
      octave: 4,
      frequency: 261.63,
      color: noteColors['C'],
      description: '中央C，钢琴键盘中央位置的Do音'
    },
    {
      note: 'D4',
      name: 'Re',
      octave: 4,
      frequency: 293.66,
      color: noteColors['D'],
      description: 'Do之后的第二个音，比Do高一个全音'
    },
    {
      note: 'E4',
      name: 'Mi',
      octave: 4,
      frequency: 329.63,
      color: noteColors['E'],
      description: 'Do之后的第三个音，比Re高一个全音'
    },
    {
      note: 'F4',
      name: 'Fa',
      octave: 4,
      frequency: 349.23,
      color: noteColors['F'],
      description: 'Do之后的第四个音，比Mi高一个半音'
    },
    {
      note: 'G4',
      name: 'Sol',
      octave: 4,
      frequency: 392.00,
      color: noteColors['G'],
      description: 'Do之后的第五个音，比Fa高一个全音'
    },
    {
      note: 'A4',
      name: 'La',
      octave: 4,
      frequency: 440.00,
      color: noteColors['A'],
      description: '标准音高A4，国际标准音高基准'
    },
    {
      note: 'B4',
      name: 'Si',
      octave: 4,
      frequency: 493.88,
      color: noteColors['B'],
      description: 'C大调音阶中的第七个音，比La高一个全音'
    }
  ]

  useEffect(() => {
    const initAudio = async () => {
      // 用户交互后才能初始化音频
      const handleUserInteraction = async () => {
        if (!isInitialized && !initError) {
          try {
            await audioEngine.initialize()
            setIsInitialized(true)
            setInitError(null)
            // 移除事件监听器
            document.removeEventListener('click', handleUserInteraction)
            document.removeEventListener('keydown', handleUserInteraction)
          } catch (error) {
            console.error('Failed to initialize audio:', error)
            setInitError('音频初始化失败，请刷新页面重试')
          }
        }
      }

      // 添加用户交互监听器
      document.addEventListener('click', handleUserInteraction, { once: true })
      document.addEventListener('keydown', handleUserInteraction, { once: true })

      return () => {
        document.removeEventListener('click', handleUserInteraction)
        document.removeEventListener('keydown', handleUserInteraction)
      }
    }

    initAudio()
  }, [isInitialized, initError])

  const playNote = async (noteCard: NoteCard) => {
    if (!isInitialized) return

    const note: Note = {
      name: noteCard.note.replace(/[0-9]/g, ''),
      octave: noteCard.octave,
      frequency: noteCard.frequency,
      color: noteCard.color,
      duration: 1
    }

    audioEngine.playNote(note, 1)
    setCurrentPlayingNote(noteCard.note)

    // 标记为已完成
    setCompletedNotes(prev => {
      const newSet = new Set(prev).add(noteCard.note)

      // 检查是否全部完成
      if (newSet.size === notesData.length) {
        setShowCompletionToast(true)
        // 2秒后自动关闭提示
        setTimeout(() => {
          setShowCompletionToast(false)
        }, 2000)
      }

      return newSet
    })

    // 优雅的翻转逻辑：重点是新点击卡片的翻转动画
    if (flippedCard === noteCard.note) {
      // 如果点击的是已翻转的卡片，直接翻回正面
      setFlippedCard(null)
    } else if (flippedCard !== null) {
      // 有其他卡片已翻转，0.25秒快速复位前一张，1秒后翻转新卡片（重点是新卡片的翻转动画）
      setFlippedCard(null)
      setTimeout(() => {
        setFlippedCard(noteCard.note)
      }, 1000)
    } else {
      // 没有翻转的卡片，直接翻转当前卡片（延迟1秒）
      setTimeout(() => {
        setFlippedCard(noteCard.note)
      }, 1000)
    }

    // 清除当前播放状态
    setTimeout(() => {
      setCurrentPlayingNote(null)
    }, 1000)
  }

  const resetProgress = () => {
    setCompletedNotes(new Set())
    setFlippedCard(null)
  }

  const progress = (completedNotes.size / notesData.length) * 100

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 p-4">
      {/* 标题和进度 - 跑马灯效果 */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-2"
      >
        <h1 className="text-2xl font-bold text-gray-800 mb-1">
          <MarqueeText
            texts={['音符学习', '基础音符训练', '音乐入门']}
            speed={4000}
          />
        </h1>
        <div className="h-6 mb-2">
          <MarqueeText
            texts={[
              '点击卡片听取音符，了解音乐基础',
              '通过互动卡片学习音乐理论知识',
              '掌握音符识别，培养音乐听力'
            ]}
            speed={4000}
            className="text-gray-600 text-sm"
          />
        </div>

        {/* 进度条 */}
        <div className="flex items-center justify-center gap-2 mb-4 relative">
          <span className="text-xs text-gray-600">进度:</span>
          <span className="text-xs font-semibold text-music-purple">{completedNotes.size}/{notesData.length}</span>
          <div className="w-24 bg-gray-200 rounded-full h-1.5">
            <motion.div
              className="bg-music-purple h-1.5 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.5 }}
            />
          </div>
          {completedNotes.size > 0 && (
            <Button onClick={resetProgress} variant="secondary" size="sm" className="text-xs px-2 py-1">
              重置
            </Button>
          )}

          {/* 完成提示 */}
          <AnimatePresence>
            {showCompletionToast && (
              <motion.div
                initial={{ opacity: 0, scale: 0.8, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.8, y: 10 }}
                transition={{ duration: 0.3 }}
                className="absolute left-1/2 transform -translate-x-1/2 top-full mt-2 bg-green-500 text-white px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap z-10"
              >
                🎉 恭喜完成所有基础音符！
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* 音符卡片网格 - 主体内容 */}
      <div className="max-w-7xl mx-auto">
        {/* 音符卡片网格 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {notesData.map((noteCard, index) => (
            <motion.div
              key={noteCard.note}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="relative h-64 sm:h-56 lg:h-60"
            >
              <AnimatePresence mode="wait">
                {flippedCard === noteCard.note ? (
                  // 卡片背面
                  <motion.div
                    className="absolute inset-0 bg-gradient-to-br from-music-purple to-music-blue text-white p-6 rounded-xl shadow-xl"
                    style={{ backfaceVisibility: 'hidden' }}
                    initial={{ rotateY: -90, opacity: 0 }}
                    animate={{ rotateY: 0, opacity: 1 }}
                    exit={{ rotateY: 90, opacity: 0 }}
                    transition={{ duration: 0.6, ease: 'easeInOut' }}
                    key="back"
                  >
                    <div className="text-center flex flex-col h-full justify-between py-2">
                      <div>
                        <div className="text-3xl font-bold mb-3">{noteCard.note}</div>
                        <div className="text-xl mb-3">{noteCard.name} 音</div>
                        <div className="text-sm opacity-90 leading-relaxed">
                          {noteCard.description}
                        </div>
                        <div className="text-xs mt-4 opacity-75">
                          频率: {noteCard.frequency.toFixed(2)} Hz
                        </div>
                      </div>
                      <Button
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation()
                          const note: Note = {
                            name: noteCard.note.replace(/[0-9]/g, ''),
                            octave: noteCard.octave,
                            frequency: noteCard.frequency,
                            color: noteCard.color,
                            duration: 1
                          }
                          audioEngine.playNote(note, 1)
                          setCurrentPlayingNote(noteCard.note)
                          setTimeout(() => setCurrentPlayingNote(null), 1000)
                        }}
                        disabled={currentPlayingNote === noteCard.note}
                        className="w-full mt-4"
                        variant="secondary"
                      >
                        {currentPlayingNote === noteCard.note ? '播放中...' : '重听'}
                      </Button>
                    </div>
                  </motion.div>
                ) : (
                  // 卡片正面
                  <motion.div
                    className={`absolute inset-0 bg-white rounded-xl shadow-lg p-6 cursor-pointer hover:shadow-xl transition-all ${
                      completedNotes.has(noteCard.note) ? 'ring-2 ring-music-green' : ''
                    } flex flex-col justify-center`}
                    onClick={() => playNote(noteCard)}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    style={{ backfaceVisibility: 'hidden' }}
                    initial={{ rotateY: 90, opacity: 0 }}
                    animate={{ rotateY: 0, opacity: 1 }}
                    exit={{ rotateY: -90, opacity: 0 }}
                    transition={{ duration: 0.6, ease: 'easeInOut' }}
                    key="front"
                  >
                    {/* 右上角完成角标 */}
                    {completedNotes.has(noteCard.note) && (
                      <motion.div
                        className="absolute top-2 right-2 w-8 h-8 bg-music-green rounded-full flex items-center justify-center text-white text-sm font-bold shadow-lg"
                        initial={{ scale: 0, rotate: -180 }}
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{ type: 'spring', delay: 0.2 }}
                      >
                        ✓
                      </motion.div>
                    )}

                    {/* 音符颜色指示器 */}
                    <div
                      className="w-full h-2 rounded-full mb-4"
                      style={{ backgroundColor: noteCard.color }}
                    />

                    <div className="text-center flex-grow flex flex-col justify-center">
                      <div className="text-6xl font-bold mb-2 text-gray-800">
                        {noteCard.note}
                      </div>
                      <div className="text-xl text-gray-600 mb-4">
                        {noteCard.name}
                      </div>

                      {/* 音符符号 */}
                      <div className="text-4xl mb-4">
                        {noteCard.note === 'C4' && '🎵'}
                        {noteCard.note === 'D4' && '🎶'}
                        {noteCard.note === 'E4' && '🎼'}
                        {noteCard.note === 'F4' && '🎹'}
                        {noteCard.note === 'G4' && '🎸'}
                        {noteCard.note === 'A4' && '🎺'}
                        {noteCard.note === 'B4' && '🎷'}
                      </div>

                      <div className="text-sm text-gray-500">
                        点击播放音符
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </div>

        {/* 初始化提示 */}
        {!isInitialized && (
          <div className="text-center p-4 bg-yellow-100 rounded-lg mt-8">
            <p className="text-yellow-800">正在初始化音频引擎...</p>
          </div>
        )}

        </div>
    </div>
  )
}

export default NoteCards