'use client'

import { useEffect, useMemo, useRef, useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import { audioEngine, noteFrequencies, noteColors } from '@/lib/audio/audio-engine'
import { Note } from '@/types/audio.types'

interface VirtualPianoProps {
  startOctave?: number
  endOctave?: number
  onNotePlay?: (note: Note) => void
  showLabels?: boolean
  className?: string
}

interface PianoKey {
  note: string
  frequency: number
  isBlack: boolean
  color: string
}

const VirtualPiano: React.FC<VirtualPianoProps> = ({
  startOctave = 3,
  endOctave = 4,
  onNotePlay,
  showLabels = true,
  className = ''
}) => {
  const [activeNotes, setActiveNotes] = useState<Set<string>>(new Set())
  const [isInitialized, setIsInitialized] = useState(false)

  // 生成钢琴键
  const keys = useMemo((): PianoKey[] => {
    const keys: PianoKey[] = []
    const naturalNotes = ['C', 'D', 'E', 'F', 'G', 'A', 'B']
    const sharpNotes = ['C#', 'D#', null, 'F#', 'G#', 'A#', null]

    for (let octave = startOctave; octave <= endOctave; octave++) {
      naturalNotes.forEach((note, index) => {
        // 白键
        const noteName = `${note}${octave}`
        keys.push({
          note: noteName,
          frequency: noteFrequencies[noteName] || 0,
          isBlack: false,
          color: noteColors[note]
        })

        // 黑键
        if (sharpNotes[index]) {
          const sharpNoteName = `${sharpNotes[index]}${octave}`
          keys.push({
            note: sharpNoteName,
            frequency: noteFrequencies[sharpNoteName] || 0,
            isBlack: true,
            color: noteColors[note]
          })
        }
      })
    }

    return keys
  }, [startOctave, endOctave])

  const release = useRef<number | null>(null)

  useEffect(() => () => {
    if (release.current !== null) window.clearTimeout(release.current)
  }, [])

  const handleKeyPress = useCallback(async (key: PianoKey) => {
    if (key.frequency === 0) return
    try {
      await audioEngine.initialize()
    } catch (error) {
      console.error('Audio initialization failed:', error)
      return
    }
    setIsInitialized(true)

    const note: Note = {
      name: key.note.slice(0, -1),
      octave: Number(key.note.slice(-1)),
      frequency: key.frequency,
      color: key.color,
      duration: 0.5
    }

    audioEngine.playNote(note)
    setActiveNotes(new Set([key.note]))
    if (release.current !== null) window.clearTimeout(release.current)
    release.current = window.setTimeout(() => setActiveNotes(new Set()), 200)
    onNotePlay?.(note)
  }, [onNotePlay])

  // 处理键盘事件
  useEffect(() => {
    const keyMap: Record<string, string> = {
      'a': 'C3', 'w': 'C#3', 's': 'D3', 'e': 'D#3', 'd': 'E3',
      'f': 'F3', 't': 'F#3', 'g': 'G3', 'y': 'G#3', 'h': 'A3',
      'u': 'A#3', 'j': 'B3', 'k': 'C4', 'o': 'C#4', 'l': 'D4',
      'p': 'D#4', ';': 'E4'
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && (e.target.matches('input, textarea') || e.target.isContentEditable)) return
      const noteName = keyMap[e.key.toLowerCase()]
      if (noteName && !e.repeat) {
        const key = keys.find(k => k.note === noteName)
        if (key) {
          handleKeyPress(key)
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [keys, handleKeyPress])

  const whiteKeys = keys.filter(key => !key.isBlack)
  const blackKeys = keys.filter(key => key.isBlack)

  return (
    <div className={`virtual-piano ${className}`}>
      {/* 初始化提示 */}
      {!isInitialized && (
        <div className="text-center p-4 bg-yellow-100 rounded-lg mb-4">
          <p className="text-yellow-800">按下琴键开始播放</p>
        </div>
      )}

      {/* 钢琴容器 */}
      <div className="relative bg-gray-900 p-6 rounded-lg shadow-2xl">
        {/* 黑键 */}
        <div className="absolute top-6 left-6 right-6 h-[120px] pointer-events-none">
          {blackKeys.map((key, index) => {
            // 计算黑键位置
            const whiteNote = key.note.replace('#', '')
            const left = (whiteKeys.findIndex(white => white.note === whiteNote) + 1) * 100 / whiteKeys.length
            const width = 60 / whiteKeys.length

            return (
              <motion.button
                key={key.note}
                className={`absolute pointer-events-auto piano-key black rounded-b-md transition-all ${
                  activeNotes.has(key.note)
                    ? 'bg-gray-700 scale-95'
                    : 'bg-gray-900 hover:bg-gray-800'
                }`}
                style={{
                  left: `${left - width / 2}%`,
                  width: `${width}%`,
                  height: '120px',
                  zIndex: 10
                }}
                type="button"
                aria-label={key.note}
                onPointerDown={() => void handleKeyPress(key)}
                onClick={event => { if (event.detail === 0) void handleKeyPress(key) }}
                whileTap={{ scale: 0.95 }}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                {showLabels && (
                  <span className="text-white text-xs font-bold block mt-auto mb-2">
                    {key.note}
                  </span>
                )}
              </motion.button>
            )
          })}
        </div>

        {/* 白键 */}
        <div className="flex justify-center">
          {whiteKeys.map((key, index) => (
            <motion.button
              key={key.note}
              className={`piano-key white relative min-w-0 flex-1 rounded-b-lg border-2 border-gray-300 transition-all ${
                activeNotes.has(key.note)
                  ? 'bg-gray-200 scale-95 border-gray-400'
                  : 'bg-white hover:bg-gray-50'
              }`}
              style={{
                height: '200px'
              }}
              type="button"
              aria-label={key.note}
              onPointerDown={() => void handleKeyPress(key)}
              onClick={event => { if (event.detail === 0) void handleKeyPress(key) }}
              whileTap={{ scale: 0.95 }}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              {/* 音符颜色指示器 */}
              <div
                className="absolute top-4 left-1/2 transform -translate-x-1/2 w-3 h-3 rounded-full"
                style={{ backgroundColor: key.color }}
              />

              {showLabels && (
                <span className="absolute bottom-4 left-1/2 transform -translate-x-1/2 text-gray-700 font-bold">
                  {key.note}
                </span>
              )}
            </motion.button>
          ))}
        </div>
      </div>

      {/* 键盘快捷键提示 */}
      {showLabels && (
        <div className="mt-4 text-center text-sm text-gray-600">
          <p>使用键盘演奏: A-L 对应白键，W-P 对应黑键</p>
        </div>
      )}
    </div>
  )
}

export default VirtualPiano
