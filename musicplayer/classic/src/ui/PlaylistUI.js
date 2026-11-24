/**
 * PlaylistUI.js
 * 播放列表UI控制器
 * 负责列表渲染、拖拽排序、添加/删除歌曲等交互
 */

import { eventBus } from '../core/EventBus.js';
import { formatTime } from '../utils/formatters.js';
import { $, $$, createElement, showToast } from '../utils/domUtils.js';

export class PlaylistUI {
    constructor(playlistStore, metadataService) {
        this.playlistStore = playlistStore;
        this.metadataService = metadataService;

        // DOM 元素
        this.panel = $('#playlistPanel');
        this.listEl = $('#playlistList');
        this.fileInput = $('#fileInput');
        this.addFileBtn = $('#addFileBtn');
        this.addUrlBtn = $('#addUrlBtn');
        this.toggleBtn = $('#playlistToggle');
        this.closeBtn = $('#closePlaylist');

        // URL输入模态窗口
        this.modalOverlay = $('#modalOverlay');
        this.urlInput = $('#urlInput');
        this.loadURLBtn = $('#loadURLBtn');
        this.closeModal = $('#closeModal');

        // 拖拽状态
        this.draggedIndex = null;

        this.init();
    }

    init() {
        this._bindEvents();
        this._render();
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

        // 添加本地音乐
        this.addFileBtn?.addEventListener('click', () => {
            this.fileInput?.click();
        });

        // 添加URL
        this.addUrlBtn?.addEventListener('click', () => {
            this._showUrlModal();
        });

        // URL模态窗口事件
        this.loadURLBtn?.addEventListener('click', () => {
            this._handleUrlLoad();
        });

        this.closeModal?.addEventListener('click', () => {
            this._hideUrlModal();
        });

        this.modalOverlay?.addEventListener('click', (e) => {
            if (e.target === this.modalOverlay) {
                this._hideUrlModal();
            }
        });

        // 按Enter键加载
        this.urlInput?.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this._handleUrlLoad();
            }
        });

        this.fileInput?.addEventListener('change', (e) => {
            this._handleFileSelect(e.target.files);
            e.target.value = ''; // 清空以允许重复选择
        });

        // 拖拽上传
        document.body.addEventListener('dragover', (e) => {
            e.preventDefault();
        });

        document.body.addEventListener('drop', async (e) => {
            e.preventDefault();
            const files = Array.from(e.dataTransfer.files).filter(f =>
                f.type.startsWith('audio/')
            );
            if (files.length > 0) {
                await this._handleFileSelect(files);
            }
        });

        // EventBus 事件
        eventBus.on('playlist:changed', () => {
            this._render();
        });

        eventBus.on('playlist:indexChanged', () => {
            this._updateActiveItem();
        });
    }

    /**
     * 处理文件选择
     * @private
     */
    async _handleFileSelect(files) {
        if (!files || files.length === 0) return;

        showToast(`正在添加 ${files.length} 首歌曲...`, 'info');

        try {
            const tracks = [];

            for (const file of files) {
                // 提取元数据
                const metadata = await this.metadataService.extractFromFile(file);

                // 创建 Blob URL
                const url = URL.createObjectURL(file);

                tracks.push({
                    url,
                    title: metadata.title,
                    artist: metadata.artist,
                    album: metadata.album,
                    cover: metadata.cover,
                    duration: 0, // 稍后从音频元素获取
                    file
                });
            }

            // 批量添加
            this.playlistStore.addTracks(tracks);

            showToast(`成功添加 ${files.length} 首歌曲`, 'success');

            // 如果是第一首歌曲，自动播放
            if (this.playlistStore.getLength() === tracks.length) {
                eventBus.emit('player:playFirst');
            }
        } catch (error) {
            console.error('添加歌曲失败:', error);
            showToast('添加歌曲失败', 'error');
        }
    }

    /**
     * 渲染播放列表
     * @private
     */
    _render() {
        if (!this.listEl) return;

        const tracks = this.playlistStore.getTracks();

        if (tracks.length === 0) {
            this.listEl.innerHTML = `
        <div class="empty-playlist">
          <p>播放列表为空</p>
          <p>拖拽音乐文件到这里或点击"添加音乐"</p>
        </div>
      `;
            return;
        }

        // 清空
        this.listEl.innerHTML = '';

        // 渲染每一项
        tracks.forEach((track, index) => {
            const item = this._createListItem(track, index);
            this.listEl.appendChild(item);
        });

        this._updateActiveItem();
    }

    /**
     * 创建列表项
     * @private
     */
    _createListItem(track, index) {
        const li = document.createElement('li');
        li.className = 'playlist-item';
        li.draggable = true;
        li.dataset.index = index;

        // 封面
        const albumArt = createElement('div', { class: 'album-art' });
        if (track.cover) {
            const img = createElement('img', { src: track.cover, alt: 'Cover' });
            albumArt.appendChild(img);
        } else {
            albumArt.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/></svg>';
        }

        // 歌曲信息
        const songInfo = createElement('div', { class: 'song-info' });

        const title = createElement('div', { class: 'song-title' }, track.title);
        const artist = createElement('div', { class: 'song-artist' }, track.artist);
        const duration = createElement('div', { class: 'song-duration' },
            track.duration ? formatTime(track.duration) : '--:--'
        );

        songInfo.appendChild(title);
        songInfo.appendChild(artist);

        // 删除按钮
        const removeBtn = createElement('button', {
            class: 'remove-track',
            title: '删除'
        }, '×');

        // 组装
        li.appendChild(albumArt);
        li.appendChild(songInfo);
        li.appendChild(duration);
        li.appendChild(removeBtn);

        // 事件监听
        this._bindItemEvents(li, index);

        return li;
    }

    /**
     * 绑定列表项事件
     * @private
     */
    _bindItemEvents(li, index) {
        // 点击播放
        li.addEventListener('click', (e) => {
            // 如果点击的是删除按钮，不触发播放
            if (e.target.classList.contains('remove-track')) {
                return;
            }

            this.playlistStore.setCurrentIndex(index);
            const track = this.playlistStore.getCurrentTrack();
            eventBus.emit('player:loadTrack', { track });
        });

        // 删除
        const removeBtn = li.querySelector('.remove-track');
        removeBtn?.addEventListener('click', (e) => {
            e.stopPropagation();
            this.playlistStore.removeTrack(index);
            showToast('已删除', 'info');
        });

        // 拖拽排序
        li.addEventListener('dragstart', (e) => {
            this.draggedIndex = index;
            li.classList.add('dragging');
        });

        li.addEventListener('dragend', () => {
            li.classList.remove('dragging');
            this.draggedIndex = null;
        });

        li.addEventListener('dragover', (e) => {
            e.preventDefault();
            if (this.draggedIndex === null || this.draggedIndex === index) return;

            li.classList.add('drag-over');
        });

        li.addEventListener('dragleave', () => {
            li.classList.remove('drag-over');
        });

        li.addEventListener('drop', (e) => {
            e.preventDefault();
            li.classList.remove('drag-over');

            if (this.draggedIndex !== null && this.draggedIndex !== index) {
                this.playlistStore.moveTrack(this.draggedIndex, index);
            }
        });
    }

    /**
     * 更新高亮项
     * @private
     */
    _updateActiveItem() {
        if (!this.listEl) return;

        const items = this.listEl.querySelectorAll('.playlist-item');
        const currentIndex = this.playlistStore.currentIndex;

        items.forEach((item, index) => {
            if (index === currentIndex) {
                item.classList.add('active');
            } else {
                item.classList.remove('active');
            }
        });
    }

    /**
     * 切换面板显示
     * @private
     */
    _togglePanel() {
        this.panel?.classList.toggle('open');
    }

    /**
     * 显示URL模态窗口
     * @private
     */
    _showUrlModal() {
        if (this.modalOverlay) {
            this.modalOverlay.style.display = 'flex';
        }
        if (this.urlInput) {
            this.urlInput.value = '';
            this.urlInput.focus();
        }
    }

    /**
     * 隐藏URL模态窗口
     * @private
     */
    _hideUrlModal() {
        if (this.modalOverlay) {
            this.modalOverlay.style.display = 'none';
        }
    }

    /**
     * 处理URL加载
     * @private
     */
    async _handleUrlLoad() {
        const url = this.urlInput?.value.trim();
        if (!url) {
            showToast('请输入URL', 'warning');
            return;
        }

        this._hideUrlModal();
        showToast('正在加载音频...', 'info');

        try {
            // 从 URL 提取文件名
            const filename = url.split('/').pop().split('?')[0] || 'Unknown';
            const title = filename.replace(/\.[^/.]+$/, ''); // 去掉扩展名

            // 添加到播放列表
            const track = {
                url,
                title,
                artist: '网络音频',
                album: '',
                cover: null,
                duration: 0
            };

            this.playlistStore.addTrack(track);
            showToast('添加成功', 'success');

            // 如果是第一首歌曲，自动播放
            if (this.playlistStore.getLength() === 1) {
                eventBus.emit('player:playFirst');
            }
        } catch (error) {
            console.error('加载URL失败:', error);
            showToast('加载URL失败', 'error');
        }
    }

    /**
     * 关闭面板
     * @private
     */
    _closePanel() {
        this.panel?.classList.remove('open');
    }

    /**
     * 确认清空列表
     * @private
     */
    _confirmClear() {
        if (this.playlistStore.getLength() === 0) {
            showToast('播放列表已经是空的', 'info');
            return;
        }

        if (confirm('确定要清空播放列表吗？')) {
            this.playlistStore.clear();
            showToast('已清空播放列表', 'success');
        }
    }
}
