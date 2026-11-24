/**
 * LyricsUI.js
 * 歌词UI控制器
 * 负责歌词显示、滚动、编辑、搜索等交互
 */

import { eventBus } from '../core/EventBus.js';
import { $, showToast } from '../utils/domUtils.js';

export class LyricsUI {
    constructor(lyricsService) {
        this.lyricsService = lyricsService;

        // DOM 元素
        this.panel = $('#lyricsPanel');
        this.displayEl = $('#lyricsDisplay');
        this.toggleBtn = $('#lyricsToggle');
        this.closeBtn = $('#closeLyrics');
        this.searchBtn = $('#lyricsSearchBtn');
        this.uploadBtn = $('#lyricsUploadBtn');
        this.editBtn = $('#lyricsEditBtn');
        this.downloadBtn = $('#lyricsDownloadBtn');
        this.fileInput = $('#lrcFileInput');

        // 状态
        this.lyrics = [];
        this.currentLine = -1;
        this.currentTrack = null;
        this.isEditing = false;

        this.init();
    }

    init() {
        this._bindEvents();
    }

    /**
     * 绑定事件
     * @private
     */
    _bindEvents() {
        // 打开/关闭面板
        this.toggleBtn?.addEventListener('click', () => {
            this._togglePanel();
        });

        this.closeBtn?.addEventListener('click', () => {
            this._closePanel();
        });

        // 搜索在线歌词
        this.searchBtn?.addEventListener('click', () => {
            this._searchOnline();
        });

        // 上传LRC文件
        this.uploadBtn?.addEventListener('click', () => {
            this.fileInput?.click();
        });

        this.fileInput?.addEventListener('change', (e) => {
            this._handleFileUpload(e.target.files[0]);
            e.target.value = '';
        });

        // 编辑歌词
        this.editBtn?.addEventListener('click', () => {
            this._enableEdit();
        });

        // 下载歌词
        this.downloadBtn?.addEventListener('click', () => {
            this._downloadLyrics();
        });

        // EventBus 事件
        eventBus.on('player:loadTrack', ({ track }) => {
            this.currentTrack = track;
            this._loadLyrics(track);
        });

        this.audioEngine?.on('timeUpdate', ({ currentTime }) => {
            this._updateHighlight(currentTime);
        });
    }

    /**
     * 加载歌词
     * @private
     */
    async _loadLyrics(track) {
        this.lyrics = [];
        this.currentLine = -1;

        // 1. 检查嵌入歌词
        if (track.lyrics) {
            this._parseLyrics(track.lyrics);
            this._render();
            return;
        }

        // 2. 尝试在线搜索
        if (track.title && track.artist) {
            try {
                const result = await this.lyricsService.searchOnline({
                    title: track.title,
                    artist: track.artist,
                    album: track.album
                });

                if (result && result.syncedLyrics) {
                    this._parseLyrics(result.syncedLyrics);
                    this._render();
                    showToast('已加载同步歌词', 'success');
                    return;
                }

                if (result && result.plainLyrics) {
                    // 转换为LRC格式
                    const lrc = this.lyricsService.plainToLRC(result.plainLyrics);
                    this._parseLyrics(lrc);
                    this._render();
                    showToast('已加载普通歌词', 'info');
                    return;
                }
            } catch (error) {
                console.warn('在线歌词搜索失败:', error);
            }
        }

        // 3. 无歌词
        this._showNoLyrics();
    }

    /**
     * 解析歌词
     * @private
     */
    _parseLyrics(lrcText) {
        this.lyrics = this.lyricsService.parseLRC(lrcText);
    }

    /**
     * 渲染歌词
     * @private
     */
    _render() {
        if (!this.displayEl) return;

        if (this.lyrics.length === 0) {
            this._showNoLyrics();
            return;
        }

        this.displayEl.innerHTML = '';

        this.lyrics.forEach((line, index) => {
            const div = document.createElement('div');
            div.className = 'lyrics-line';
            div.textContent = line.text;
            div.dataset.time = line.time;
            div.dataset.index = index;

            // 点击跳转
            div.addEventListener('click', () => {
                if (this.audioEngine) {
                    this.audioEngine.seek(line.time);
                }
            });

            this.displayEl.appendChild(div);
        });
    }

    /**
     * 更新高亮行
     * @private
     */
    _updateHighlight(currentTime) {
        if (this.lyrics.length === 0) return;

        // 找到当前应该高亮的行
        let newLine = -1;
        for (let i = this.lyrics.length - 1; i >= 0; i--) {
            if (currentTime >= this.lyrics[i].time) {
                newLine = i;
                break;
            }
        }

        if (newLine === this.currentLine) return;

        // 更新高亮
        const lines = this.displayEl?.querySelectorAll('.lyrics-line');
        if (lines) {
            lines.forEach((line, index) => {
                if (index === newLine) {
                    line.classList.add('active');
                    // 滚动到可视区域
                    line.scrollIntoView({ behavior: 'smooth', block: 'center' });
                } else {
                    line.classList.remove('active');
                }
            });
        }

        this.currentLine = newLine;
    }

    /**
     * 显示无歌词提示
     * @private
     */
    _showNoLyrics() {
        if (!this.displayEl) return;

        this.displayEl.innerHTML = `
      <div class="no-lyrics">
        <svg class="no-lyrics-icon" viewBox="0 0 24 24">
          <path fill="currentColor" d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/>
        </svg>
        <p>暂无歌词</p>
        <p>点击"搜索歌词"或"上传LRC"</p>
      </div>
    `;
    }

    /**
     * 在线搜索歌词
     * @private
     */
    async _searchOnline() {
        if (!this.currentTrack) {
            showToast('请先播放歌曲', 'warning');
            return;
        }

        if (!this.currentTrack.title || !this.currentTrack.artist) {
            showToast('歌曲信息不完整，无法搜索', 'warning');
            return;
        }

        showToast('正在搜索歌词...', 'info');

        try {
            const result = await this.lyricsService.searchOnline({
                title: this.currentTrack.title,
                artist: this.currentTrack.artist,
                album: this.currentTrack.album
            });

            if (result && result.syncedLyrics) {
                this._parseLyrics(result.syncedLyrics);
                this._render();
                showToast('找到同步歌词！', 'success');
            } else if (result && result.plainLyrics) {
                const lrc = this.lyricsService.plainToLRC(result.plainLyrics);
                this._parseLyrics(lrc);
                this._render();
                showToast('找到普通歌词', 'info');
            } else {
                showToast('未找到歌词', 'error');
            }
        } catch (error) {
            console.error('搜索歌词失败:', error);
            showToast('搜索失败', 'error');
        }
    }

    /**
     * 处理LRC文件上传
     * @private
     */
    _handleFileUpload(file) {
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            const lrcText = e.target.result;
            this._parseLyrics(lrcText);
            this._render();
            showToast('歌词已加载', 'success');
        };
        reader.readAsText(file);
    }

    /**
     * 启用编辑模式
     * @private
     */
    _enableEdit() {
        if (this.isEditing) return;

        const currentText = this.lyrics.map(l => `[${this._formatTime(l.time)}]${l.text}`).join('\n');

        this.displayEl.innerHTML = `
      <textarea class="lyrics-editor" placeholder="输入LRC格式歌词...">${currentText}</textarea>
      <div class="editor-actions">
        <button class="save-lyrics-btn">保存</button>
        <button class="cancel-edit-btn">取消</button>
      </div>
    `;

        const editor = this.displayEl.querySelector('.lyrics-editor');
        const saveBtn = this.displayEl.querySelector('.save-lyrics-btn');
        const cancelBtn = this.displayEl.querySelector('.cancel-edit-btn');

        saveBtn?.addEventListener('click', () => {
            const lrcText = editor.value;
            this._parseLyrics(lrcText);
            this._render();
            this.isEditing = false;
            showToast('歌词已更新', 'success');
        });

        cancelBtn?.addEventListener('click', () => {
            this._render();
            this.isEditing = false;
        });

        this.isEditing = true;
    }

    /**
     * 下载歌词
     * @private
     */
    _downloadLyrics() {
        if (this.lyrics.length === 0) {
            showToast('没有可下载的歌词', 'warning');
            return;
        }

        const lrcText = this.lyrics.map(l => `[${this._formatTime(l.time)}]${l.text}`).join('\n');
        const filename = this.currentTrack ? `${this.currentTrack.title}.lrc` : 'lyrics.lrc';

        this.lyricsService.downloadLRC(lrcText, filename);
        showToast('歌词已下载', 'success');
    }

    /**
     * 格式化时间为LRC格式 [mm:ss.xx]
     * @private
     */
    _formatTime(seconds) {
        const min = Math.floor(seconds / 60);
        const sec = Math.floor(seconds % 60);
        const ms = Math.floor((seconds % 1) * 100);
        return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}.${String(ms).padStart(2, '0')}`;
    }

    /**
     * 切换面板
     * @private
     */
    _togglePanel() {
        this.panel?.classList.toggle('open');
    }

    /**
     * 关闭面板
     * @private
     */
    _closePanel() {
        this.panel?.classList.remove('open');
    }

    /**
     * 设置AudioEngine引用（用于时间更新）
     */
    setAudioEngine(audioEngine) {
        this.audioEngine = audioEngine;
    }
}
