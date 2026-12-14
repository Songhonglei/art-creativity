# 沪上游侠

改动限定在 `shanghai-ranger/`。以下路径与命令均以该目录为基准。首次运行见 [README](README.md)，接续任务或核对历史验收时查[当前记录](CURRENT-STATUS.md)。以当前源码、锁文件和实测结果为准。

## 模块边界

- `src/App.tsx` 管理页面状态、设置和引擎生命周期，`src/components/` 负责 HUD、菜单、地图和预览。
- `src/game/engine.ts` 连接输入、镜头、渲染与模拟。规则放在 `src/game/simulation.ts` 及对应领域模块，场景与动态街区由 `world.ts` 和 `streaming.ts` 管理。
- 存档变更一起核对 `src/game/` 下的 `persistence.ts`、`storage.ts`、`saveRepository.ts` 和 `latestWriter.ts`。保留 v1 双槽与旧档原文，避免旧写入覆盖新进度。坏档或写入失败时保留恢复入口，不自动清空存档。
- 渲染和交互改动关注移动端帧时间、画质自适应和场景切换后的资源释放。沿用 `src/game/performance.ts` 的采样与冷却机制。

## 开发与验证

使用 Node.js 22.16 或更高版本。首次运行或锁文件变化后执行 `npm ci`。`npm run dev` 启动开发服务。

| 改动 | 验证 |
|---|---|
| 规则、说明 | 核对目录、文档链接和命令，保留原始验收记录 |
| 玩法、存档、性能 | 先跑相关用例。存档覆盖旧档导入、异常恢复和异步写入，性能覆盖自适应画质 |
| 界面或输入 | 检查桌面和手机视口、触摸操作、暂停及恢复 |
| 素材、字体、许可 | 运行 `npm run assets:check`，核对 [CREDITS.md](CREDITS.md) 和 `public/project-license.json` |
| 集成与发布 | 运行 `npm test`、`npm run build`。离线交付另运行 `bash scripts/build-tool.sh "$(pwd)/output/shanghai-ranger.zip"`，检查包内资源和许可文件 |

保留 CI 的完整检查。标明实际验证的浏览器与设备，模拟结果不能代替原生宿主或真机验收。自有内容遵守 [PolyForm Noncommercial](LICENSE) 与 [NOTICE](NOTICE)，第三方素材沿用各自授权。不要提交个人存档、测试账户或临时构建产物。
