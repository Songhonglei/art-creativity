import './globals.css'

export const metadata = {
  title: '音乐理论学习 - 互动学习平台',
  description: '面向成人的趣味音乐理论学习应用',
  keywords: ['音乐理论', '音乐学习', '五线谱', '钢琴', '和弦'],
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="zh-CN">
      <body>
        <div id="root">
          {children}
        </div>
      </body>
    </html>
  )
}