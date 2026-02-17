// 文件: js/offline-beautification.js (全新重构)
// 描述: 管理离线聊天美化设置气泡的显示、隐藏和内容渲染。

/**
 * 切换离线聊天设置气泡的显示状态
 */
function toggleOfflineSettingsPopover() {
    const popover = document.getElementById('offline-settings-popover');
    if (!popover) return;

    const isVisible = popover.classList.contains('show');
    if (isVisible) {
        hideOfflineSettingsPopover();
    } else {
        renderOfflineBeautificationPopover(); // 先渲染内容
        popover.classList.remove('hidden');
        setTimeout(() => popover.classList.add('show'), 10); // 再播放动画
    }
}

/**
 * 隐藏离线聊天设置气泡
 * @param {boolean} immediate - 如果为 true, 立即隐藏，不带动画
 */
function hideOfflineSettingsPopover(immediate = false) {
    const popover = document.getElementById('offline-settings-popover');
    if (!popover) return;

    if (immediate) {
        popover.classList.add('hidden');
        popover.classList.remove('show');
    } else {
        popover.classList.remove('show');
        setTimeout(() => popover.classList.add('hidden'), 200); // 等待动画结束
    }
}

/**
 * 渲染离线聊天美化设置的内容到气泡中
 */
function renderOfflineBeautificationPopover() {
    const char = characters.find(c => c.id === activeOfflineCharacterId);
    if (!char) return;

    const s = char.offlineSettings.beautification;
    const container = document.getElementById('offline-settings-popover-content');

    const createSlider = (role, key, label, min, max, step = 1, unit = 'px') => `
        <div class="form-group slider-group">
            <label>${label} <span id="val-${role}-${key}">${s[role][key]}</span>${unit}</label>
            <input type="range" data-role="${role}" data-key="${key}" min="${min}" max="${max}" step="${step}" value="${s[role][key]}">
        </div>`;
    
    const createColorPicker = (role, key, label) => `
        <div class="form-group color-picker-group">
            <label>${label}</label>
            <input type="color" data-role="${role}" data-key="${key}" value="${s[role][key]}">
        </div>`;

    container.innerHTML = `
        <div class="setting-section">
            <h3>预览</h3>
            <div id="offline-style-preview-container">
                 <div class="message assistant preview-message">
                    <img class="avatar" src="${char.avatar || 'https://placehold.co/100x100/ffffff/89b0d6?text=?'}" alt="avatar">
                    <div class="bubble">这是角色气泡...</div>
                </div>
                <div class="message user preview-message">
                    <img class="avatar" src="${(char.userPersonaForChar && char.userPersonaForChar.avatar) || 'https://placehold.co/40x40/a2b9d1/3c4f61?text=Me'}" alt="avatar">
                    <div class="bubble">这是你的气泡...</div>
                </div>
            </div>
        </div>
        <div class="setting-section">
            <h3>一键换肤</h3>
            <div class="preset-buttons-container">
                <button class="preset-btn" data-preset="light">${WECHAT_PRESETS.light.name}</button>
                <button class="preset-btn" data-preset="dark">${WECHAT_PRESETS.dark.name}</button>
            </div>
        </div>
        <div class="setting-section">
            <h3>全局设置</h3>
            <div class="form-group"><label for="ctrl-bg-color">背景颜色</label><input type="color" id="ctrl-bg-color" value="${s.backgroundColor}"></div>
            <div class="form-group"><label for="ctrl-bg-url">背景图片 URL</label><input type="text" id="ctrl-bg-url" class="themed-input" placeholder="粘贴图片链接..." value="${s.background}"></div>
            <div class="form-group slider-group"><label>消息间距 <span id="val-messageGap">${s.messageGap}</span>px</label><input type="range" id="ctrl-messageGap" min="5" max="50" value="${s.messageGap}"></div>
            <div class="form-group slider-group"><label>头像大小 <span id="val-avatarSize">${s.avatarSize}</span>px</label><input type="range" id="ctrl-avatarSize" min="20" max="60" value="${s.avatarSize}"></div>
        </div>
        <div class="setting-section">
            <h3>你的气泡</h3>
            ${createColorPicker('user', 'bubbleColor', '气泡颜色')}
            ${createColorPicker('user', 'textColor', '文字颜色')}
            ${createSlider('user', 'padding', '上下高度', 5, 30)}
            ${createSlider('user', 'fontSize', '字体大小', 12, 22)}
            ${createSlider('user', 'radius', '气泡圆角', 0, 30)}
            ${createSlider('user', 'pointRadius', '尖角圆润度', 0, 20)}
            ${createSlider('user', 'opacity', '不透明度', 10, 100, 1, '%')}
            ${createSlider('user', 'shadow', '立体感', 0, 10)}
        </div>
        <div class="setting-section">
            <h3>角色气泡</h3>
            ${createColorPicker('char', 'bubbleColor', '气泡颜色')}
            ${createColorPicker('char', 'textColor', '文字颜色')}
            ${createSlider('char', 'padding', '上下高度', 5, 30)}
            ${createSlider('char', 'fontSize', '字体大小', 12, 22)}
            ${createSlider('char', 'radius', '气泡圆角', 0, 30)}
            ${createSlider('char', 'pointRadius', '尖角圆润度', 0, 20)}
            ${createSlider('char', 'opacity', '不透明度', 10, 100, 1, '%')}
            ${createSlider('char', 'shadow', '立体感', 0, 10)}
        </div>
        <div class="setting-section">
            <h3>高级</h3>
            <div class="form-group">
                <label for="ctrl-custom-css">自定义 CSS</label>
                <textarea id="ctrl-custom-css" class="themed-input" rows="4" placeholder="#offline-chat-screen .message { ... }">${s.customCSS}</textarea>
            </div>
        </div>
        <div class="editor-actions">
            <button id="save-offline-beautification-btn" class="btn btn-save">保存并关闭</button>
            <button id="reset-offline-beautification-btn" class="btn btn-danger">重置为默认</button>
        </div>
    `;
    bindOfflineBeautificationEvents();
}

/**
 * 为气泡内的控件绑定事件
 */
function bindOfflineBeautificationEvents() {
    const popover = document.getElementById('offline-settings-popover');
    if (!popover) return;
    
    // 使用事件委托，提高性能
    popover.oninput = (event) => {
        const target = event.target;
        if (target.type === 'range' || target.type === 'color' || target.type === 'text' || target.tagName === 'TEXTAREA') {
            updateLivePreview();
        }
    };
    
    popover.onclick = (event) => {
        const target = event.target;
        const char = characters.find(c => c.id === activeOfflineCharacterId);
        if (!char) return;

        // 按钮点击
        if (target.closest('.preset-btn')) {
            const presetKey = target.closest('.preset-btn').dataset.preset;
            char.offlineSettings.beautification = JSON.parse(JSON.stringify(WECHAT_PRESETS[presetKey].settings));
            renderOfflineBeautificationPopover();
            updateLivePreview(); // 立即更新预览
        }
        if (target.id === 'save-offline-beautification-btn') {
            char.offlineSettings.beautification = getSettingsFromUI();
            saveCharacters();
            applyOfflineStyles(char.offlineSettings.beautification);
            alert('美化设置已保存！');
            hideOfflineSettingsPopover();
        }
        if (target.id === 'reset-offline-beautification-btn') {
            if (confirm('确定要重置此角色的离线聊天美化设置吗？')) {
                delete char.offlineSettings.beautification;
                initializeDataDefaults(char); // 重新应用默认值
                saveCharacters();
                renderOfflineBeautificationPopover();
                updateLivePreview(); // 立即更新预览
            }
        }
    };
    
    updateLivePreview(); // 首次渲染后立即更新一次预览
}

/**
 * 实时更新设置面板中的预览样式
 */
function updateLivePreview() {
    const popover = document.getElementById('offline-settings-popover');
    if (!popover) return;

    const tempSettings = getSettingsFromUI();
    const previewContainer = popover.querySelector('#offline-style-preview-container');
    previewContainer.style.setProperty('--offline-bg-color', tempSettings.backgroundColor);
    previewContainer.style.setProperty('--offline-bg-image', tempSettings.background ? `url('${tempSettings.background}')` : 'none');
    previewContainer.style.setProperty('--offline-message-gap', `${tempSettings.messageGap}px`);
    previewContainer.style.setProperty('--offline-avatar-size', `${tempSettings.avatarSize}px`);
    ['user', 'char'].forEach(role => {
        const s = tempSettings[role];
        for (const key in s) {
            let value = s[key];
            const unit = (key === 'fontSize' || key === 'padding' || key === 'radius' || key === 'pointRadius') ? 'px' : (key === 'opacity' ? '' : '');
            if (key === 'opacity') value /= 100;
            if (key === 'shadow') value = `0 ${value}px ${value * 2}px rgba(0,0,0,0.08)`;
            const propKey = key.replace(/([A-Z])/g, '-$1').toLowerCase();
            previewContainer.style.setProperty(`--offline-${role}-${propKey}`, `${value}${unit}`);
        }
    });
    // 更新滑块旁边的数值显示
    popover.querySelectorAll('input[type="range"]').forEach(input => {
        const role = input.dataset.role; const key = input.dataset.key; const id = input.id.replace('ctrl-', '');
        const spanId = role ? `val-${role}-${key}` : `val-${id}`;
        const span = popover.querySelector(`#${spanId}`);
        if (span) span.textContent = input.value;
    });
}

/**
 * 从UI控件中获取所有设置值
 * @returns {object} - 包含所有美化设置的对象
 */
function getSettingsFromUI() {
    const popover = document.getElementById('offline-settings-popover');
    const settings = { user: {}, char: {} };
    popover.querySelectorAll('input[type="range"], input[type="color"], input[type="text"], textarea').forEach(input => {
        const role = input.dataset.role; const key = input.dataset.key;
        const id = input.id.replace('ctrl-', '');
        let value = input.value;
        if (input.type === 'range') value = parseFloat(value);
        
        if (role && key) {
            settings[role][key] = value;
        } else if (id === 'bg-color' || id === 'bg-url' || id === 'custom-css') {
            const propMap = {'bg-color': 'backgroundColor', 'bg-url': 'background', 'custom-css': 'customCSS'};
            settings[propMap[id]] = value;
        } else {
             settings[id] = value;
        }
    });
    return settings;
}
