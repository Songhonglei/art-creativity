# 音乐播放器

| 版本 | 功能 | 入口 |
|---|---|---|
| 经典唱片机 | 均衡器、歌词、播放列表、音频标签 | [classic](classic/index.html) |
| 现代播放器 | 多文件播放列表、拖放、URL、快捷键 | [modern](modern/musicplayer.html) |
| 3D 黑胶 | 黑胶和唱臂动画、音频频谱、文件和 URL | [vinyl](vinyl/index.html) |

在本目录运行 `python3 -m http.server 8000 --bind 127.0.0.1`，用浏览器打开对应入口。经典版通过 Web 模块加载，需要 HTTP。网络音源必须允许浏览器访问。
