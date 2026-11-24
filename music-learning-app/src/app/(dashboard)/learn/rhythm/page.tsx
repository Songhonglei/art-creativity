'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import Button from '@/components/ui/Button'
import { audioEngine } from '@/lib/audio/audio-engine'

export default function RhythmPage() {
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTempo, setCurrentTempo] = useState(120)
  const [beatCount, setBeatCount] = useState(0)

  const rhythmPatterns = [
    {
      name: '四分音符',
      pattern: [1, 0, 0, 0],
      description: '每拍一个音符'
    },
    {
      name: '八分音符',
      pattern: [1, 1, 0, 0],
      description: '每拍两个音符'
    },
    {
      name: '三连音',
      pattern: [1, 0, 1, 0, 1, 0],
      description: '三连音节奏'
    },
    {
      name: '十六分音符',
      pattern: [1, 1, 1, 1],
      description: '每拍四个音符'
    }
  ]

  const [selectedPattern, setSelectedPattern] = useState(rhythmPatterns[0])

  useEffect(() => {
    const initAudio = async () => {
      try {
        await audioEngine.initialize()
      } catch (error) {
        console.error('Failed to initialize audio:', error)
      }
    }
    initAudio()
  }, [])

  const playMetronome = () => {
    if (isPlaying) return

    setIsPlaying(true)
    const beatInterval = (60 / currentTempo) * 1000 // 毫秒
    let beat = 0

    const playBeat = () => {
      if (selectedPattern.pattern[beat % selectedPattern.pattern.length]) {
        // 播放节拍声音
        const note = {
          name: 'C',
          octave: 4,
          frequency: 261.63,
          color: '#ef4444',
          duration: 0.1
        }
        audioEngine.playNote(note, 0.1)
      }

      setBeatCount(beat + 1)
      beat++
    }

    // 立即播放第一拍
    playBeat()

    const interval = setInterval(playBeat, beatInterval)

    setTimeout(() => {
      clearInterval(interval)
      setIsPlaying(false)
      setBeatCount(0)
    }, beatInterval * 16) // 播放16拍后停止
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 p-6">
      <div className="max-w-4xl mx-auto">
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
          <h1 className="text-4xl font-bold text-gray-800 mb-4">节奏训练</h1>
          <p className="text-lg text-gray-600">学习不同的节奏模式，培养节奏感</p>
        </motion.div>

        {/* 节奏模式选择 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-xl shadow-lg p-6 mb-6"
        >
          <h2 className="text-xl font-semibold mb-4">选择节奏模式</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {rhythmPatterns.map((pattern, index) => (
              <button
                key={pattern.name}
                onClick={() => setSelectedPattern(pattern)}
                className={`p-4 rounded-lg border-2 transition-all ${
                  selectedPattern.name === pattern.name
                    ? 'border-music-blue bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="font-medium mb-1">{pattern.name}</div>
                <div className="text-xs text-gray-600">{pattern.description}</div>
                <div className="mt-2 flex gap-1 justify-center">
                  {pattern.pattern.map((beat, i) => (
                    <div
                      key={i}
                      className={`w-2 h-2 rounded-full ${
                        beat ? 'bg-music-blue' : 'bg-gray-300'
                      }`}
                    />
                  ))}
                </div>
              </button>
            ))}
          </div>
        </motion.div>

        {/* 节拍器控制 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-white rounded-xl shadow-lg p-6"
        >
          <h2 className="text-xl font-semibold mb-4">节拍器控制</h2>

          <div className="space-y-4">
            {/* 速度控制 */}
            <div>
              <label className="block text-sm font-medium mb-2">
                速度: {currentTempo} BPM
              </label>
              <input
                type="range"
                min="60"
                max="180"
                value={currentTempo}
                onChange={(e) => setCurrentTempo(Number(e.target.value))}
                className="w-full"
              />
            </div>

            {/* 播放按钮 */}
            <div className="text-center">
              <Button
                onClick={playMetronome}
                disabled={isPlaying}
                size="lg"
                className="bg-music-blue hover:bg-blue-700"
              >
                {isPlaying ? '播放中...' : '开始练习'}
              </Button>
            </div>

            {/* 节拍显示 */}
            {beatCount > 0 && (
              <div className="text-center">
                <div className="text-3xl font-bold text-music-blue mb-2">
                  第 {beatCount} 拍
                </div>
                <div className="flex gap-2 justify-center">
                  {selectedPattern.pattern.map((beat, i) => (
                    <motion.div
                      key={i}
                      className={`w-4 h-4 rounded-full ${
                        beat ? 'bg-music-blue' : 'bg-gray-300'
                      }`}
                      animate={Math.floor(beatCount / selectedPattern.pattern.length) % selectedPattern.pattern.length === i ?
                        { scale: [1, 1.5, 1] } : {}}
                      transition={{ duration: 0.2 }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </motion.div>

        {/* 练习提示 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="mt-6 bg-white rounded-xl shadow-lg p-6"
        >
          <h3 className="text-lg font-semibold mb-3">练习建议</h3>
          <ul className="space-y-2 text-gray-600">
            <li>• 从较慢的速度开始，逐步提升</li>
            <li>• 用脚或手打拍子，感受节奏</li>
            <li>• 先练习简单的节奏，再尝试复杂的</li>
            <li>• 注意保持稳定的速度</li>
          </ul>
        </motion.div>
      </div>
    </div>
  )
}