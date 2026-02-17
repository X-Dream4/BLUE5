// 文件: js/toolbox-actions.js
// 描述: 此文件已更新，修复了弹窗层级问题。

// --- 统一弹窗系统 ---
function showPromptModal({ title, type, fields, placeholder, onConfirm, onCancel, customHTML, confirmText = '确认', cancelText = '取消' }) {
    // 【BUG修复】在显示弹窗前，先关闭所有可能打开的面板
    document.querySelector('.chat-bottom-container').classList.remove('toolbox-visible');
    document.getElementById('sticker-panel').classList.remove('show');
    
    const modal = document.getElementById('prompt-modal');
    const overlay = document.getElementById('prompt-modal-overlay');
    const form = modal.querySelector('form');
    
    modal.querySelector('.modal-title').textContent = title;
    form.innerHTML = ''; // 清空之前的内容

    if (customHTML) {
        form.innerHTML = customHTML;
    } else {
        fields.forEach(field => {
            let fieldHTML = '';
            const inputId = `prompt-input-${field.name}`;
            const commonAttrs = `id="${inputId}" name="${field.name}" class="themed-input" placeholder="${field.placeholder || ''}" ${field.required ? 'required' : ''}`;

            if (field.type === 'textarea') {
                fieldHTML = `<textarea ${commonAttrs}>${field.value || ''}</textarea>`;
            } else if (field.type === 'number') {
                fieldHTML = `<input type="number" step="0.01" ${commonAttrs} value="${field.value || ''}">`;
            } else {
                fieldHTML = `<input type="text" ${commonAttrs} value="${field.value || ''}">`;
            }
            form.innerHTML += `<div class="form-group"><label for="${inputId}">${field.label}</label>${fieldHTML}</div>`;
        });
    }

    const confirmBtn = document.getElementById('prompt-confirm-btn');
    const cancelBtn = document.getElementById('prompt-cancel-btn');
    confirmBtn.textContent = confirmText;
    cancelBtn.textContent = cancelText;

    const confirmHandler = (e) => {
        e.preventDefault();
        const formData = new FormData(form);
        const data = {};
        for (let [key, value] of formData.entries()) {
            data[key] = value.trim();
        }
        if (onConfirm(data)) {
            hidePromptModal();
        }
    };

    const cancelHandler = () => {
        if (onCancel) onCancel();
        hidePromptModal();
    };

    form.onsubmit = confirmHandler;
    confirmBtn.onclick = () => form.dispatchEvent(new Event('submit', { cancelable: true }));
    cancelBtn.onclick = cancelHandler;
    overlay.onclick = cancelHandler;

    overlay.classList.remove('hidden');
    modal.classList.remove('hidden');
    setTimeout(() => {
        overlay.classList.add('show');
        modal.classList.add('show');
        const firstInput = modal.querySelector('input, textarea');
        if (firstInput) firstInput.focus();
    }, 10);
}

function hidePromptModal() {
    const modal = document.getElementById('prompt-modal');
    const overlay = document.getElementById('prompt-modal-overlay');
    
    overlay.classList.remove('show');
    modal.classList.remove('show');
    setTimeout(() => {
        overlay.classList.add('hidden');
        modal.classList.add('hidden');
        // 清理事件监听器
        const form = modal.querySelector('form');
        form.onsubmit = null;
        document.getElementById('prompt-confirm-btn').onclick = null;
        document.getElementById('prompt-cancel-btn').onclick = null;
        overlay.onclick = null;
    }, 200);
}

// --- 工具箱功能实现 ---

const toolboxActions = {
    '表情包': () => {
        const panel = document.getElementById('sticker-panel');
        panel.classList.toggle('show');
    },
    '语音': () => {
        showPromptModal({
            title: '发送语音',
            fields: [{ name: 'text', label: '语音文字', type: 'textarea', placeholder: '请输入你想说的话...', required: true }],
            onConfirm: (data) => {
                if (!data.text) return false;
                const duration = Math.max(1, Math.round(data.text.length / 4)); // 简单计算时长
                sendMessage({ type: 'voice', payload: { text: data.text, duration: duration } });
                return true;
            }
        });
    },
    '转账': () => {
        showPromptModal({
            title: '转账',
            fields: [
                { name: 'amount', label: '转账金额 (元)', type: 'number', placeholder: '0.00', required: true },
                { name: 'remark', label: '备注', type: 'text', placeholder: '(选填)' }
            ],
            onConfirm: (data) => {
                const amount = parseFloat(data.amount);
                if (isNaN(amount) || amount <= 0) {
                    alert('请输入有效的转账金额！');
                    return false;
                }
                sendMessage({ type: 'transfer', payload: { amount: amount.toFixed(2), remark: data.remark, status: 'pending' } });
                return true;
            }
        });
    },
    '拍摄': () => {
        showPromptModal({
            title: '发送图片',
            fields: [{ name: 'description', label: '图片描述', type: 'textarea', placeholder: '描述一下这张照片...', required: true }],
            onConfirm: (data) => {
                if (!data.description) return false;
                sendMessage({ type: 'image', payload: { description: data.description } });
                return true;
            }
        });
    },
    '礼物': () => {
        showPromptModal({
            title: '发送礼物',
            fields: [{ name: 'name', label: '礼物名称', type: 'text', placeholder: '例如：一束玫瑰花', required: true }],
            onConfirm: (data) => {
                if (!data.name) return false;
                sendMessage({ type: 'gift', payload: { name: data.name, status: 'pending' } });
                return true;
            }
        });
    },
    '名片': () => {
        showPromptModal({
            title: '发送名片',
            fields: [
                { name: 'name', label: '姓名', type: 'text', placeholder: '名片上的姓名', required: true },
                { name: 'source', label: '来源/身份', type: 'text', placeholder: '例如：来自共同好友的推荐', required: true }
            ],
            onConfirm: (data) => {
                if (!data.name || !data.source) return false;
                sendMessage({ type: 'card', payload: { name: data.name, source: data.source, avatar: `https://placehold.co/100x100/a2b9d1/3c4f61?text=${data.name[0]}` } });
                return true;
            }
        });
    },
    '链接': () => {
        showPromptModal({
            title: '分享链接',
            fields: [
                { name: 'title', label: '标题', type: 'text', placeholder: '链接的标题', required: true },
                { name: 'description', label: '描述', type: 'textarea', placeholder: '简单描述一下链接内容' },
                { name: 'imageUrl', label: '封面图URL(选填)', type: 'text', placeholder: 'https://...' }
            ],
            onConfirm: (data) => {
                if (!data.title) return false;
                sendMessage({ type: 'link', payload: { title: data.title, description: data.description, imageUrl: data.imageUrl } });
                return true;
            }
        });
    },
    '过往': () => {
        showPromptModal({
            title: '补充今日信息',
            fields: [{ name: 'context', label: '发生了什么？', type: 'textarea', placeholder: '告诉角色今天发生的、需要他知道的事...', required: true }],
            onConfirm: (data) => {
                if (!data.context) return false;
                sendMessage({ type: 'context', payload: { text: data.context } });
                return true;
            }
        });
    },
    '位置': () => {
        showPromptModal({
            title: '发送位置',
            fields: [{ name: 'location', label: '你在哪里？', type: 'text', placeholder: '例如：在市中心的咖啡馆', required: true }],
            onConfirm: (data) => {
                if (!data.location) return false;
                sendMessage({ type: 'location', payload: { name: data.location } });
                return true;
            }
        });
    },
    '外卖': () => {
        const char = characters.find(c => c.id === activeCharacterId);
        showPromptModal({
            title: '点外卖',
            fields: [
                { name: 'item', label: '外卖商品', type: 'text', placeholder: '例如：一杯珍珠奶茶', required: true },
                { name: 'price', label: '价格 (元)', type: 'number', placeholder: '0.00', required: true }
            ],
            customHTML: `
                <form>
                    <div class="form-group">
                        <label for="prompt-input-item">外卖商品</label>
                        <input type="text" id="prompt-input-item" name="item" class="themed-input" placeholder="例如：一杯珍珠奶茶" required>
                    </div>
                    <div class="form-group">
                        <label for="prompt-input-price">价格 (元)</label>
                        <input type="number" step="0.01" id="prompt-input-price" name="price" class="themed-input" placeholder="0.00" required>
                    </div>
                    <div class="form-group">
                        <label>谁来支付？</label>
                        <div class="order-payer-options">
                            <label><input type="radio" name="payer" value="user" checked> 我自己</label>
                            <label><input type="radio" name="payer" value="character"> 让 ${char.name} 支付</label>
                        </div>
                    </div>
                </form>
            `,
            onConfirm: (data) => {
                const price = parseFloat(data.price);
                if (!data.item || isNaN(price) || price <= 0) {
                    alert('请输入有效的商品和价格！');
                    return false;
                }
                sendMessage({ 
                    type: 'order', 
                    payload: { 
                        item: data.item, 
                        price: price.toFixed(2), 
                        payer: data.payer,
                        status: data.payer === 'user' ? 'paid' : 'pending'
                    } 
                });
                return true;
            }
        });
    },
    '编辑': () => {
        alert('请长按您想编辑的消息，然后选择“编辑”。');
    },
    '重回': async () => {
        if (!confirm('确定要让角色重新回复吗？当前角色的最后一条或多条回复将被删除。')) return;

        const char = characters.find(c => c.id === activeCharacterId);
        if (!char) return;

        let lastUserMessageIndex = -1;
        for (let i = char.chatHistory.length - 1; i >= 0; i--) {
            if (char.chatHistory[i].role === 'user') {
                lastUserMessageIndex = i;
                break;
            }
        }
        
        if (lastUserMessageIndex < char.chatHistory.length - 1) {
            char.chatHistory.splice(lastUserMessageIndex + 1);
            saveCharacters();
            renderChatInterface();
            await getAiReply();
        } else {
            await getAiReply();
        }
    }
};

// --- 表情包面板逻辑 ---
function initializeStickerPanel() {
    const panel = document.getElementById('sticker-panel');
    panel.addEventListener('click', e => e.stopPropagation());

    document.getElementById('sticker-add-local-btn').onclick = () => {
        alert('本地添加功能开发中...');
    };
    
    document.getElementById('sticker-add-url-btn').onclick = () => {
        showPromptModal({
            title: 'URL批量添加表情包',
            fields: [{ name: 'urls', label: '表情包列表', type: 'textarea', placeholder: '一行一个，格式：\n名称:URL\n名称 URL\n名称：URL', required: true }],
            onConfirm: (data) => {
                if (!data.urls) return false;
                const char = characters.find(c => c.id === activeCharacterId);
                const lines = data.urls.split('\n');
                let newStickersCount = 0;
                lines.forEach(line => {
                    line = line.trim();
                    if (!line) return;
                    
                    let name, url;
                    const match = line.match(/^([^:：\s]+)[:：\s]+(.+)$/);
                    if (match) {
                        name = match[1].trim();
                        url = match[2].trim();
                        if (url.startsWith('http')) {
                            char.stickers.push({ name, url });
                            newStickersCount++;
                        }
                    }
                });
                if (newStickersCount > 0) {
                    saveCharacters();
                    renderStickerPanel();
                    alert(`成功添加了 ${newStickersCount} 个表情包！`);
                } else {
                    alert('未找到有效格式的表情包信息。');
                }
                return true;
            }
        });
    };

    const searchInput = document.getElementById('sticker-search-input');
    searchInput.addEventListener('input', () => renderStickerPanel());
}

function renderStickerPanel() {
    const char = characters.find(c => c.id === activeCharacterId);
    if (!char) return;

    const container = document.getElementById('sticker-grid');
    const searchInput = document.getElementById('sticker-search-input');
    const searchTerm = searchInput.value.toLowerCase();
    
    container.innerHTML = '';
    
    const filteredStickers = char.stickers.filter(s => s.name.toLowerCase().includes(searchTerm));

    if (filteredStickers.length === 0) {
        container.innerHTML = `<p class="sticker-empty-msg">没有找到表情包。尝试添加一些吧！</p>`;
        return;
    }

    filteredStickers.forEach(sticker => {
        const stickerEl = document.createElement('div');
        stickerEl.className = 'sticker-item';
        stickerEl.innerHTML = `<img src="${sticker.url}" alt="${sticker.name}" title="${sticker.name}">`;
        stickerEl.onclick = () => {
            sendMessage({ type: 'sticker', payload: { name: sticker.name, url: sticker.url } });
            document.getElementById('sticker-panel').classList.remove('show');
        };
        container.appendChild(stickerEl);
    });
}
