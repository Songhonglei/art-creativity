'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import Button from '@/components/ui/Button'

export default function LearnPage() {
  const learningModules = [
    {
      title: '音符学习',
      description: '学习基础音符认知和五线谱',
      icon: '🎵',
      href: '/learn/notes',
      color: 'from-purple-500 to-purple-700'
    },
    {
      title: '节奏训练',
      description: '培养节奏感和拍感',
      icon: '🥁',
      href: '/learn/rhythm',
      color: 'from-blue-500 to-blue-700'
    },
    {
      title: '和弦学习',
      description: '理解和构建各种和弦',
      icon: '🎸',
      href: '/learn/chords',
      color: 'from-green-500 to-green-700'
    },
    {
      title: '听力训练',
      description: '发展音高和音程识别能力',
      icon: '🎧',
      href: '/learn/ear-training',
      color: 'from-yellow-500 to-yellow-700'
    }
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50">
      <div className="container mx-auto px-4 py-8">
        {/* 返回按钮 */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="mb-6"
        >
          <Link href="/">
            <Button variant="ghost" icon="←">
              返回首页
            </Button>
          </Link>
        </motion.div>

        {/* 页面标题 */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <h1 className="text-4xl font-bold text-gray-800 mb-4">
            音乐学习中心
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            通过互动式学习模块，循序渐进地掌握音乐理论和实践技能
          </p>
        </motion.div>

        {/* 学习模块网格 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto"
        >
          {learningModules.map((module, index) => (
            <Link key={module.title} href={module.href}>
              <motion.div
                className={`bg-gradient-to-br ${module.color} rounded-xl shadow-lg p-6 text-white hover:shadow-xl transition-all cursor-pointer h-full`}
                whileHover={{ scale: 1.02, y: -4 }}
                whileTap={{ scale: 0.98 }}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <div className="text-6xl mb-4 text-center">{module.icon}</div>
                <h3 className="text-2xl font-bold mb-3 text-center">{module.title}</h3>
                <p className="text-white/90 text-center leading-relaxed">
                  {module.description}
                </p>
                <div className="mt-4 text-center">
                  <span className="bg-white/20 px-3 py-1 rounded-full text-sm">
                    开始学习
                  </span>
                </div>
              </motion.div>
            </Link>
          ))}
        </motion.div>

        {/* 学习进度 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="mt-12 text-center"
        >
          <div className="bg-white rounded-xl shadow-lg p-6 max-w-md mx-auto">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">学习进度</h3>
            <div className="w-full bg-gray-200 rounded-full h-3 mb-2">
              <div className="bg-gradient-to-r from-purple-500 to-blue-500 h-3 rounded-full" style={{ width: '25%' }}></div>
            </div>
            <p className="text-gray-600 text-sm">你已完成 1/4 个学习模块</p>
          </div>
        </motion.div>
      </div>
    </div>
  )
}