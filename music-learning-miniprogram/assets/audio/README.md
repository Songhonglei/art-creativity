# 🎵 音频资源说明

## 📂 音频文件结构

本项目使用 **MP3** 格式的音频文件，由脚本自动合成生成，确保无版权问题且体积可控。

### 📝 基础音符 (notes/)
用于理论学习和农场游戏的标准音高。

```
notes/
├── c.mp3          # C4
├── d.mp3          # D4
├── e.mp3          # E4
├── f.mp3          # F4
├── g.mp3          # G4
├── a.mp3          # A4
├── b.mp3          # B4
├── c-sharp.mp3    # C#4
├── d-sharp.mp3    # D#4
...
```

### 🎹 乐器音频 (instruments/)

#### Piano (instruments/piano/)
覆盖 C3 到 C5 的完整半音阶，采用 ADSR 包络合成。
```
instruments/piano/
├── c3.mp3 ... b3.mp3
├── c4.mp3 ... b4.mp3
└── c5.mp3
```

#### Guitar (instruments/guitar/)
6根空弦音，模拟拨弦衰减。
```
instruments/guitar/
├── e2.mp3 (6弦)
├── a2.mp3 (5弦)
├── d3.mp3 (4弦)
├── g3.mp3 (3弦)
├── b3.mp3 (2弦)
├── e4.mp3 (1弦)
```

#### Drums (instruments/drums/)
合成打击乐音色。
```
instruments/drums/
├── kick.mp3   # 底鼓
├── snare.mp3  # 军鼓
├── hihat.mp3  # 踩镲
├── crash.mp3  # 吊镲
├── ride.mp3   # 叮叮镲
├── tom1.mp3   # 嗵鼓1
├── tom2.mp3   # 嗵鼓2
└── floor.mp3  # 落地嗵鼓
```

### ✨ 音效 (effects/)
UI 交互反馈音效。
```
effects/
├── success.mp3    # 成功/正确
├── error.mp3      # 失败/错误
└── click.mp3      # 点击反馈
```

## 🛠️ 音频管理器 (AudioManager)

音频功能由 `utils/audio.js` 统一管理。

### 主要 API

- `playNote(note)`: 播放基础音符 (e.g., 'C', 'D#')
- `playInstrument(instrument, note)`: 播放特定乐器音色
  - `instrument`: 'piano', 'guitar'
  - `note`: 具体音名 (e.g., 'C4', 'E2')
- `playDrum(drumId)`: 播放鼓组 (e.g., 'kick', 'snare')
- `playEffect(type)`: 播放音效 (e.g., 'success')

### 自动映射与降级

- **文件名映射**: 代码会自动处理特殊字符，例如 `C#` 会被映射为 `c-sharp.mp3` 或 `cs3.mp3`。
- **降级策略**: 如果音频文件加载失败或未开启音频，系统会自动降级为使用 `wx.vibrateShort` 提供触觉反馈。

## � 音频规格

- **格式**: MP3（48 kbps）
- **采样率**: 44.1 kHz
- **声道**: 单声道 (Mono)
