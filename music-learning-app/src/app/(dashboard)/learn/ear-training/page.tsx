'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import Button from '@/components/ui/Button'
import { audioEngine, noteFrequencies } from '@/lib/audio/audio-engine'
import { Note } from '@/types/audio.types'

export default function EarTrainingPage() {
  useEffect(() => {
    // 页面卸载时渐进停止音乐播放
    const handlePageUnload = async () => {
      try {
        await audioEngine.fadeOut(500) // 0.5秒内渐进停止
      } catch (error) {
        console.error('Error fading out audio on page unload:', error)
      }
    }

    // 监听页面卸载事件
    window.addEventListener('beforeunload', handlePageUnload)

    return () => {
      window.removeEventListener('beforeunload', handlePageUnload)
      handlePageUnload()
    }
  }, [])
  const [isInitialized, setIsInitialized] = useState(false)
  const [currentExercise, setCurrentExercise] = useState<string>('')
  const [score, setScore] = useState(0)
  const [attempts, setAttempts] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [showResult, setShowResult] = useState(false)

  const exercises = [
    {
      id: 'interval',
      name: '音程识别',
      description: '听辨两个音符之间的距离',
      examples: [
        { name: '大二度', notes: ['C4', 'D4'] },
        { name: '大三度', notes: ['C4', 'E4'] },
        { name: '纯五度', notes: ['C4', 'G4'] },
        { name: '八度', notes: ['C4', 'C5'] }
      ]
    },
    {
      id: 'chord',
      name: '和弦识别',
      description: '听辨不同类型的和弦',
      examples: [
        { name: '大调和弦', notes: ['C4', 'E4', 'G4'] },
        { name: '小调和弦', notes: ['A3', 'C4', 'E4'] },
        { name: '大七和弦', notes: ['C4', 'E4', 'G4', 'B4'] },
        { name: '小七和弦', notes: ['A3', 'C4', 'E4', 'G4'] }
      ]
    },
    {
      id: 'melody',
      name: '旋律记忆',
      description: '记住并重现短旋律',
      examples: [
        { name: '3音旋律', notes: ['C4', 'E4', 'G4'] },
        { name: '5音旋律', notes: ['C4', 'D4', 'E4', 'F4', 'G4'] },
        { name: '音阶', notes: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'] }
      ]
    }
  ]

  const [selectedExercise, setSelectedExercise] = useState(exercises[0])
  const [currentExample, setCurrentExample] = useState<any>(null)

  useEffect(() => {
    const initAudio = async () => {
      try {
        await audioEngine.initialize()
        setIsInitialized(true)
      } catch (error) {
        console.error('Failed to initialize audio:', error)
      }
    }
    initAudio()
  }, [])

  const playExample = (example: any) => {
    if (!isInitialized || isPlaying) return

    setIsPlaying(true)
    setCurrentExample(example)
    setShowResult(false)

    // 播放音符序列
    const notes = example.notes.map((noteName: string) => ({
      name: noteName.replace(/[0-9]/g, ''),
      octave: parseInt(noteName.match(/[0-9]/)?.[0] || '4'),
      frequency: noteFrequencies[noteName] || 440,
      color: '#3b82f6',
      duration: 0.5
    }))

    const now = Date.now()
    notes.forEach((note: Note, index: number) => {
      setTimeout(() => {
        audioEngine.playNote(note, note.duration || 0.5)
      }, index * 600)
    })

    // 播放完成后显示答案
    const totalDuration = notes.length * 600 + 500
    setTimeout(() => {
      setIsPlaying(false)
      setShowResult(true)
    }, totalDuration)
  }

  const playRandomExample = () => {
    const randomExample = selectedExercise.examples[Math.floor(Math.random() * selectedExercise.examples.length)]
    playExample(randomExample)
  }

  const resetPractice = () => {
    setScore(0)
    setAttempts(0)
    setCurrentExample(null)
    setShowResult(false)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-50 p-6">
      <div className="max-w-6xl mx-auto">
        {/* 返回按钮 */}
        <Link href="/learn">
          <Button variant="ghost" icon="←" className="mb-6">
            返回学习中心
          </Button>
        </Link>

        {/* 页面标题 */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <h1 className="text-4xl font-bold text-gray-800 mb-4">听力训练</h1>
          <p className="text-lg text-gray-600">培养音高识别能力和音乐记忆力</p>
        </motion.div>

        {/* 练习类型选择 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="grid md:grid-cols-3 gap-6 mb-8"
        >
          {exercises.map((exercise, index) => (
            <motion.div
              key={exercise.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: index * 0.1 }}
              onClick={() => {
                setSelectedExercise(exercise)
                setCurrentExercise(exercise.name)
                resetPractice()
              }}
              className={`bg-white rounded-xl shadow-lg p-6 cursor-pointer hover:shadow-xl transition-all ${
                currentExercise === exercise.name ? 'ring-4 ring-music-purple' : ''
              }`}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <div className="text-3xl mb-4 text-center">
                {exercise.id === 'interval' && '🎵'}
                {exercise.id === 'chord' && '🎹'}
                {exercise.id === 'melody' && '🎼'}
              </div>
              <h3 className="text-xl font-bold mb-2 text-center">{exercise.name}</h3>
              <p className="text-gray-600 text-center text-sm">{exercise.description}</p>
            </motion.div>
          ))}
        </motion.div>

        {/* 练习区域 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-white rounded-xl shadow-lg p-6 mb-8"
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold">{selectedExercise.name}</h2>
            <div className="flex items-center gap-4">
              <div className="text-sm">
                得分: <span className="font-bold text-music-purple">{score}/{attempts}</span>
              </div>
              {attempts > 0 && (
                <Button onClick={resetPractice} variant="secondary" size="sm">
                  重置
                </Button>
              )}
            </div>
          </div>

          {/* 示例列表 */}
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {selectedExercise.examples.map((example, index) => (
              <motion.div
                key={example.name}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                onClick={() => playExample(example)}
                className={`p-4 rounded-lg border-2 transition-all cursor-pointer ${
                  currentExample?.name === example.name
                    ? 'border-music-purple bg-purple-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <div className="font-medium mb-2">{example.name}</div>
                <div className="flex gap-1 justify-center mb-2">
                  {example.notes.map((note: string, i: number) => (
                    <div
                      key={i}
                      className="w-2 h-2 rounded-full bg-music-purple"
                    />
                  ))}
                </div>
                <Button
                  size="sm"
                  disabled={isPlaying}
                  className="w-full"
                  onClick={(e) => {
                    e.stopPropagation()
                    playExample(example)
                  }}
                >
                  播放
                </Button>
              </motion.div>
            ))}
          </div>

          {/* 随机练习按钮 */}
          <div className="text-center mb-6">
            <Button
              onClick={playRandomExample}
              disabled={isPlaying}
              size="lg"
              className="bg-music-purple hover:bg-purple-700"
            >
              {isPlaying ? '播放中...' : '随机练习'}
            </Button>
          </div>

          {/* 当前播放结果 */}
          {showResult && currentExample && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-purple-50 rounded-lg p-4 text-center"
            >
              <h3 className="font-semibold mb-2">刚刚播放的是:</h3>
              <div className="text-lg font-bold text-music-purple mb-2">{currentExample.name}</div>
              <div className="flex gap-1 justify-center mb-2">
                {currentExample.notes.map((note: string, i: number) => (
                  <div key={i} className="text-sm bg-white px-2 py-1 rounded">
                    {note}
                  </div>
                ))}
              </div>
              <div className="flex gap-2 justify-center mt-4">
                <Button
                  size="sm"
                  onClick={() => {
                    setScore(score + 1)
                    setAttempts(attempts + 1)
                    setShowResult(false)
                  }}
                >
                  听对了
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setAttempts(attempts + 1)
                    setShowResult(false)
                    // 重新播放当前示例
                    setTimeout(() => {
                      playExample(currentExample)
                    }, 100)
                  }}
                >
                  再听一遍
                </Button>
              </div>
            </motion.div>
          )}
        </motion.div>

        {/* 训练建议 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-white rounded-xl shadow-lg p-6"
        >
          <h3 className="text-lg font-semibold mb-4">听力训练建议</h3>
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-medium mb-2">初学者建议</h4>
              <ul className="space-y-1 text-gray-600 text-sm">
                <li>• 从音程识别开始练习</li>
                <li>• 多听标准音高（A4=440Hz）</li>
                <li>• 跟随音高哼唱</li>
                <li>• 每天练习5-10分钟</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium mb-2">进阶技巧</h4>
              <ul className="space-y-1 text-gray-600 text-sm">
                <li>• 练习和弦转位识别</li>
                <li>• 记忆常见旋律模式</li>
                <li>• 训练绝对音高</li>
                <li>• 尝试听写练习</li>
              </ul>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}