'use client'

import { useEffect } from 'react'
import { motion } from 'framer-motion'

export default function HomePage() {
  useEffect(() => {
    // 初始化音频上下文
    if (typeof window !== 'undefined') {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext
      // 预加载音频上下文
      const audioContext = new AudioContext()
      audioContext.resume()
    }
  }, [])

  return (
    <main className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50">
      <div className="container mx-auto px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center mb-12"
        >
          <h1 className="text-6xl font-bold text-gray-800 mb-4">
            音乐理论学习
          </h1>
          <p className="text-xl text-gray-600 mb-8">
            趣味互动，轻松掌握音乐基础知识
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto"
        >
          <div className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow">
            <div className="text-4xl mb-4">🎵</div>
            <h3 className="text-xl font-semibold mb-2">音符学习</h3>
            <p className="text-gray-600">掌握五线谱和基础音符</p>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow">
            <div className="text-4xl mb-4">🎹</div>
            <h3 className="text-xl font-semibold mb-2">钢琴练习</h3>
            <p className="text-gray-600">虚拟钢琴弹奏训练</p>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow">
            <div className="text-4xl mb-4">🎸</div>
            <h3 className="text-xl font-semibold mb-2">和弦学习</h3>
            <p className="text-gray-600">理解和构建各种和弦</p>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow">
            <div className="text-4xl mb-4">🥁</div>
            <h3 className="text-xl font-semibold mb-2">节奏训练</h3>
            <p className="text-gray-600">培养节奏感和拍感</p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="text-center mt-12"
        >
          <a
            href="/learn"
            className="bg-blue-500 hover:bg-blue-600 text-white font-bold py-3 px-8 rounded-full text-lg transition-colors inline-block"
          >
            开始学习之旅
          </a>
        </motion.div>
      </div>
    </main>
  )
}