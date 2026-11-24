'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Link from 'next/link'
import Button from '@/components/ui/Button'
import { audioEngine, noteFrequencies } from '@/lib/audio/audio-engine'
import { Note, Chord } from '@/types/audio.types'

export default function ChordsPage() {
  const [isInitialized, setIsInitialized] = useState(false)
  const [selectedChord, setSelectedChord] = useState<Chord | null>(null)

  useEffect(() => {
    // 初始化音频引擎
    const initAudio = async () => {
      try {
        await audioEngine.initialize()
        setIsInitialized(true)
      } catch (error) {
        console.error('Failed to initialize audio:', error)
      }
    }

    // 用户交互后初始化音频
    const handleUserInteraction = async () => {
      if (!isInitialized) {
        await initAudio()
        // 移除事件监听器
        document.removeEventListener('click', handleUserInteraction)
        document.removeEventListener('keydown', handleUserInteraction)
      }
    }

    // 添加用户交互监听器
    document.addEventListener('click', handleUserInteraction, { once: true })
    document.addEventListener('keydown', handleUserInteraction, { once: true })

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
      document.removeEventListener('click', handleUserInteraction)
      document.removeEventListener('keydown', handleUserInteraction)
      handlePageUnload()
    }
  }, [])

  const chords: Chord[] = [
    {
      name: 'C大调',
      type: 'major',
      notes: [
        { name: 'C', octave: 4, frequency: noteFrequencies['C4'] || 261.63, color: '#ef4444' },
        { name: 'E', octave: 4, frequency: noteFrequencies['E4'] || 329.63, color: '#84cc16' },
        { name: 'G', octave: 4, frequency: noteFrequencies['G4'] || 392.00, color: '#3b82f6' }
      ]
    },
    {
      name: 'G大调',
      type: 'major',
      notes: [
        { name: 'G', octave: 4, frequency: noteFrequencies['G4'] || 392.00, color: '#3b82f6' },
        { name: 'B', octave: 4, frequency: noteFrequencies['B4'] || 493.88, color: '#a855f7' },
        { name: 'D', octave: 5, frequency: noteFrequencies['D5'] || 587.33, color: '#f59e0b' }
      ]
    },
    {
      name: 'A小调',
      type: 'minor',
      notes: [
        { name: 'A', octave: 4, frequency: noteFrequencies['A4'] || 440.00, color: '#6366f1' },
        { name: 'C', octave: 5, frequency: noteFrequencies['C5'] || 523.25, color: '#ef4444' },
        { name: 'E', octave: 5, frequency: noteFrequencies['E5'] || 659.25, color: '#84cc16' }
      ]
    },
    {
      name: 'F大调',
      type: 'major',
      notes: [
        { name: 'F', octave: 4, frequency: noteFrequencies['F4'] || 349.23, color: '#10b981' },
        { name: 'A', octave: 4, frequency: noteFrequencies['A4'] || 440.00, color: '#6366f1' },
        { name: 'C', octave: 5, frequency: noteFrequencies['C5'] || 523.25, color: '#ef4444' }
      ]
    },
    {
      name: 'C七和弦',
      type: 'seventh',
      notes: [
        { name: 'C', octave: 4, frequency: noteFrequencies['C4'] || 261.63, color: '#ef4444' },
        { name: 'E', octave: 4, frequency: noteFrequencies['E4'] || 329.63, color: '#84cc16' },
        { name: 'G', octave: 4, frequency: noteFrequencies['G4'] || 392.00, color: '#3b82f6' },
        { name: 'Bb', octave: 4, frequency: 349.23, color: '#64748b' } // 降B
      ]
    }
  ]

  const playChord = (chord: Chord) => {
    if (!isInitialized) return

    setSelectedChord(chord)
    audioEngine.playChord(chord, 2)

    // 3秒后清除选中状态
    setTimeout(() => setSelectedChord(null), 3000)
  }

  const getChordTypeColor = (type: Chord['type']) => {
    switch (type) {
      case 'major': return 'bg-music-green'
      case 'minor': return 'bg-music-blue'
      case 'seventh': return 'bg-music-purple'
      default: return 'bg-gray-500'
    }
  }

  const getChordTypeName = (type: Chord['type']) => {
    switch (type) {
      case 'major': return '大三和弦'
      case 'minor': return '小三和弦'
      case 'seventh': return '七和弦'
      default: return '和弦'
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 p-6">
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
          <h1 className="text-4xl font-bold text-gray-800 mb-4">和弦学习</h1>
          <p className="text-lg text-gray-600">学习和弦构成，理解和声基础</p>
        </motion.div>

        {/* 和弦网格 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8"
        >
          {chords.map((chord, index) => (
            <motion.div
              key={chord.name}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: index * 0.1 }}
              onClick={() => playChord(chord)}
              className={`bg-white rounded-xl shadow-lg p-6 cursor-pointer transition-all relative ${
                selectedChord?.name === chord.name ? 'hover:shadow-xl' : 'hover:shadow-xl'
              }`}
              style={{
                boxShadow: selectedChord?.name === chord.name
                  ? '0 0 0 4px rgba(34, 197, 94, 0.3), 0 10px 25px rgba(0, 0, 0, 0.1)'
                  : '0 4px 6px rgba(0, 0, 0, 0.1)'
              }}
              whileHover={{
                scale: selectedChord?.name === chord.name ? 1 : 1.02,
                transition: { duration: 0.2 }
              }}
              whileTap={{ scale: 0.98 }}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-gray-800">{chord.name}</h3>
                <span className={`px-2 py-1 rounded-full text-xs text-white ${getChordTypeColor(chord.type)}`}>
                  {getChordTypeName(chord.type)}
                </span>
              </div>

              {/* 音符显示 */}
              <div className="flex gap-2 mb-4">
                {chord.notes.map((note, i) => (
                  <div
                    key={i}
                    className="flex-1 text-center p-3 rounded-lg"
                    style={{ backgroundColor: note.color + '20' }}
                  >
                    <div className="font-bold text-lg" style={{ color: note.color }}>
                      {note.name}{note.octave}
                    </div>
                  </div>
                ))}
              </div>

              {/* 音符圆点显示 */}
              <div className="flex gap-1 justify-center">
                {chord.notes.map((note, i) => (
                  <motion.div
                    key={i}
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: note.color }}
                    animate={selectedChord?.name === chord.name ? {
                      scale: [1, 1.5, 1],
                      opacity: [1, 0.7, 1]
                    } : {}}
                    transition={{ duration: 0.5, delay: i * 0.1 }}
                  />
                ))}
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* 当前选中的和弦详情 */}
        <AnimatePresence mode="wait">
          {selectedChord && (
            <motion.div
              key={selectedChord.name}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
              className="bg-white rounded-xl shadow-lg p-6 mb-8"
            >
              <h2 className="text-xl font-semibold mb-4">当前和弦: {selectedChord.name}</h2>
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <h3 className="font-medium mb-2">构成音符:</h3>
                  <div className="space-y-2">
                    {selectedChord.notes.map((note, index) => (
                      <div key={index} className="flex items-center gap-3">
                        <div
                          className="w-4 h-4 rounded-full"
                          style={{ backgroundColor: note.color }}
                        />
                        <span className="font-medium">{note.name}{note.octave}</span>
                        <span className="text-gray-500 text-sm">{note.frequency.toFixed(2)} Hz</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <h3 className="font-medium mb-2">和弦属性:</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span>类型:</span>
                      <span className="font-medium">{getChordTypeName(selectedChord.type)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>音符数:</span>
                      <span className="font-medium">{selectedChord.notes.length}</span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 理论说明 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-white rounded-xl shadow-lg p-6"
        >
          <h3 className="text-lg font-semibold mb-4">和弦基础理论</h3>
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-medium mb-2 text-music-green">大三和弦</h4>
              <p className="text-gray-600 text-sm">由根音、大三度、纯五度构成，听起来明亮欢快</p>
            </div>
            <div>
              <h4 className="font-medium mb-2 text-music-blue">小三和弦</h4>
              <p className="text-gray-600 text-sm">由根音、小三度、纯五度构成，听起来忧郁柔和</p>
            </div>
            <div>
              <h4 className="font-medium mb-2 text-music-purple">七和弦</h4>
              <p className="text-gray-600 text-sm">在基础三和弦上添加七度音，音色更丰富</p>
            </div>
            <div>
              <h4 className="font-medium mb-2 text-gray-700">转位</h4>
              <p className="text-gray-600 text-sm">和弦中音符的不同排列方式，改变低音位置</p>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}