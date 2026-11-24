'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import { useEffect } from 'react'
import NoteCards from '@/components/learning/NoteCards'
import VirtualPiano from '@/components/audio/virtual-piano/VirtualPiano'
import Button from '@/components/ui/Button'
import { audioEngine } from '@/lib/audio/audio-engine'

export default function NotesPage() {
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

    // 监听路由变化（Next.js特有的方式）
    const handleRouteChange = () => {
      handlePageUnload()
    }

    return () => {
      window.removeEventListener('beforeunload', handlePageUnload)
      handleRouteChange()
    }
  }, [])

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 p-4">
      {/* 返回按钮 */}
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        className="mb-4"
      >
        <Link href="/learn">
          <Button variant="ghost" icon="←">
            返回学习中心
          </Button>
        </Link>
      </motion.div>

      {/* 音符卡片主体内容 */}
      <NoteCards />

      {/* 虚拟钢琴练习 */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
        className="mt-12 bg-white rounded-xl p-8 shadow-lg"
      >
        <div className="text-center mb-6">
          <h2 className="text-2xl font-semibold text-gray-800 mb-2">
            🎹 虚拟钢琴
          </h2>
          <p className="text-gray-600">
            使用鼠标或键盘演奏钢琴，练习音符识别
          </p>
        </div>
        <VirtualPiano />
      </motion.section>
    </div>
  )
}