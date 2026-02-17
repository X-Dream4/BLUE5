// 文件: js/ui-chat.js
// 描述: 此文件已修复转账和礼物的渲染与交互BUG。

function renderChatList() {
    loadCharacters(); 
    const container = document.getElementById('chat-list-container');
    container.innerHTML = '';
    if (characters.length === 0) {
        container.innerHTML = '<p style="text-align:center; opacity:0.7;">还没有角色，点击右上角 "+" 创建一个吧。</p>';
        return;
    }
    characters.forEach(char => {
        const charEl = document.createElement('div');
        charEl.className = 'chat-list-item';
        charEl.dataset.id = char.id;
        const displayName = char.nickname || char.name;
        charEl.innerHTML = `
            <img src="${char.avatar || 'https://placehold.co/100x100/ffffff/89b0d6?text=?'}" alt="${displayName}">
            <span class="name">${displayName}</span>
        `;
        charEl.addEventListener('click', () => {
            activeCharacterId = char.id;
            applyChatStyles(char.id); 
            renderChatInterface();
            renderStickerPanel(); // 进入聊天时渲染表情包面板
            showScreen('chatInterface');
        });
        container.appendChild(charEl);
    });
}

function renderChatInterface() {
    const char = characters.find(c => c.id === activeCharacterId);
    if (!char) {
        showScreen('chatList');
        return;
    };
    initializeDataDefaults(char);
    exitMultiSelectMode();

    document.getElementById('chat-character-name').textContent = char.nickname || char.name;
    document.getElementById('api-reply-btn').querySelector('img').src = char.chatSettings.apiReplyIcon;

    const messagesContainer = document.getElementById('messages-container');
    const oldScrollHeight = messagesContainer.scrollHeight;
    const oldScrollTop = messagesContainer.scrollTop;
    const isAtBottom = oldScrollHeight - messagesContainer.clientHeight <= oldScrollTop + 1;
    
    messagesContainer.innerHTML = '';
    
    const settings = char.chatSettings;
    let displayCount = settings.displayCount;
    const totalMessages = char.chatHistory.length;

    if (totalMessages > displayCount) {
        const loadMoreBtn = document.createElement('button');
        loadMoreBtn.className = 'load-more-btn';
        loadMoreBtn.textContent = '加载更早的消息';
        loadMoreBtn.onclick = () => {
            char.chatSettings.displayCount += 50;
            saveCharacters();
            renderChatInterface();
        };
        messagesContainer.appendChild(loadMoreBtn);
    }
    
    const messagesToRender = char.chatHistory.slice(-displayCount);

    let lastTimestamp = 0;
    messagesToRender.forEach((msg) => { 
        if (!msg.timestamp) return;

        if (msg.type === 'context') {
            const contextEl = document.createElement('div');
            contextEl.className = 'context-message';
            contextEl.innerHTML = `<strong>[今日信息]</strong> ${msg.payload.text}`;
            messagesContainer.appendChild(contextEl);
            lastTimestamp = 0;
            return;
        }

        const currentTimestamp = new Date(msg.timestamp).getTime();
        
        if (!lastTimestamp || currentTimestamp - lastTimestamp > 5 * 60 * 1000) {
            const timeLabel = document.createElement('div');
            timeLabel.className = 'message-time-label';
            timeLabel.textContent = formatTimestamp(currentTimestamp);
            messagesContainer.appendChild(timeLabel);
        }

        const msgEl = createMessageElement(msg, char);
        messagesContainer.appendChild(msgEl);
        
        lastTimestamp = currentTimestamp;
    });
    
    setTimeout(() => {
        const newScrollHeight = messagesContainer.scrollHeight;
        if (isAtBottom || oldScrollHeight === 0) { 
            messagesContainer.scrollTop = newScrollHeight;
        } else {
             messagesContainer.scrollTop = oldScrollTop + (newScrollHeight - oldScrollHeight);
        }
    }, 0);
}

function formatTimestamp(timestamp) {
    const date = new Date(timestamp);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const timeString = `${hours}:${minutes}`;

    if (date >= today) return timeString;
    if (date >= yesterday) return `昨天 ${timeString}`;
    
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}年${month}月${day}日 ${timeString}`;
}

/**
 * 【核心重构】创建消息元素的函数，支持所有新功能并修复UI bug
 * @param {object} msg - 消息对象
 * @param {object} char - 当前角色对象
 * @returns {HTMLElement} - 消息的DOM元素
 */
function createMessageElement(msg, char) {
    if (msg.recalled) {
        const recallEl = document.createElement('div');
        recallEl.className = 'recalled-message';
        const recaller = msg.role === 'user' ? '你' : char.name;
        recallEl.innerHTML = `<button data-message-id="${msg.id}">${recaller}撤回了一条消息</button>`;
        return recallEl;
    }
    
    const msgEl = document.createElement('div');
    msgEl.className = `message ${msg.role}`;
    msgEl.dataset.messageId = msg.id;

    const userAvatar = (char.userPersonaForChar && char.userPersonaForChar.avatar) ? char.userPersonaForChar.avatar : 'https://placehold.co/40x40/a2b9d1/3c4f61?text=Me';
    const charAvatar = char.avatar || 'https://placehold.co/100x100/ffffff/89b0d6?text=?';
    
    let quoteHTML = '';
    if (msg.quote) {
        const quotedAuthorName = msg.quote.role === 'user' ? (char.userPersonaForChar.name || '你') : char.name;
        quoteHTML = `<div class="quoted-content"><div class="author">${quotedAuthorName}</div><div class="content">${msg.quote.content}</div></div>`;
    }

    const editedTag = msg.edited ? '<span class="edited-tag">(已编辑)</span>' : '';
    const multiSelectCheckboxHTML = `<div class="multi-select-checkbox hidden" data-message-id="${msg.id}"></div>`;

    let contentHTML = '';
    let bubbleClass = 'bubble';
    const type = msg.type || 'text';
    const payload = msg.payload || {};

    switch (type) {
        case 'text':
            contentHTML = msg.content.replace(/\n/g, '<br>');
            break;
        case 'sticker':
            bubbleClass += ' sticker-bubble';
            contentHTML = `<img src="${payload.url}" alt="${payload.name}" title="${payload.name}">`;
            break;
        case 'voice':
            bubbleClass += ' voice-bubble';
            const voiceTextId = `voice-text-${msg.id}`;
            contentHTML = `
                <svg class="voice-icon" viewBox="0 0 24 24"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path><path d="M19 10v2a7 7 0 0 1-14 0v-2h2v2a5 5 0 0 0 10 0v-2z"></path></svg>
                <span class="voice-duration">${payload.duration}"</span>
            `;
            quoteHTML += `<div class="voice-text hidden" id="${voiceTextId}">${payload.text}</div>`;
            break;
        case 'transfer':
            // 【BUG修复】明确区分 pending 和 accepted 状态的渲染逻辑
            bubbleClass += ' transfer-bubble' + (payload.status === 'accepted' ? ' accepted' : '');
            if (payload.status === 'pending') {
                contentHTML = `
                    <div class="transfer-content">
                        <img class="transfer-icon" src="https://img.icons8.com/fluency/96/ffffff/initiate-money-transfer.png" alt="transfer">
                        <div class="transfer-details">
                            <div class="transfer-amount">￥${payload.amount}</div>
                            ${payload.remark ? `<div class="transfer-remark">${payload.remark}</div>` : `<div class="transfer-remark">转账给你</div>`}
                        </div>
                    </div>
                    <div class="transfer-footer">微信转账</div>`;
            } else { // 'accepted'
                 contentHTML = `
                    <div class="transfer-content">
                        <img class="transfer-icon" src="https://img.icons8.com/fluency/96/ffffff/initiate-money-transfer.png" alt="transfer">
                        <div class="transfer-details">
                            <div class="transfer-amount">已收款</div>
                            <div class="transfer-remark">￥${payload.amount}</div>
                        </div>
                    </div>
                    <div class="transfer-footer">微信转账</div>`;
            }
            break;
        case 'image':
            bubbleClass += ' image-bubble';
            msgEl.dataset.imageDescription = payload.description; 
            break;
        case 'gift':
            const isGiftAccepted = payload.status === 'accepted';
            bubbleClass += ' gift-bubble' + (isGiftAccepted ? ' accepted' : '');
            contentHTML = `<span class="gift-icon">🎁</span>
                         <div class="gift-details">
                            <div class="gift-name">${payload.name}</div>
                            <div class="gift-status">${isGiftAccepted ? '对方已收下' : '等待对方查收'}</div>
                         </div>`;
            break;
        case 'card':
            bubbleClass += ' card-bubble';
            contentHTML = `
                <div class="card-content">
                    <img src="${payload.avatar}" class="card-avatar" alt="avatar">
                    <div class="card-info"><div class="card-name">${payload.name}</div></div>
                </div>
                <div class="card-footer">个人名片</div>`;
            break;
        case 'link':
            bubbleClass += ' link-bubble';
            contentHTML = `
                <div class="link-details">
                    <div class="link-title">${payload.title}</div>
                    ${payload.description ? `<div class="link-description">${payload.description}</div>` : ''}
                </div>
                ${payload.imageUrl ? `<div class="link-image" style="background-image: url('${payload.imageUrl}')"></div>` : ''}`;
            break;
        case 'location':
            bubbleClass += ' location-bubble';
            contentHTML = `<div class="location-name">${payload.name}</div><div class="location-icon">📍 位置</div>`;
            break;
        case 'order':
             bubbleClass += ' order-bubble';
             let orderActionsOrStatus = '';
             if (payload.status === 'pending' && msg.role === 'user') {
                orderActionsOrStatus = `<div class="order-status pending">等待对方支付...</div>`;
             } else if (payload.status === 'pending' && msg.role === 'assistant') {
                orderActionsOrStatus = `
                    <div class="order-actions">
                        <button class="order-btn cancel">拒绝</button>
                        <button class="order-btn pay">立即支付</button>
                    </div>`;
             } else if (payload.status === 'paid') {
                orderActionsOrStatus = `<div class="order-status paid">已支付，等待送达...</div>`;
             } else if (payload.status === 'delivered') {
                orderActionsOrStatus = `<div class="order-status">外卖已送达</div>`;
             }
             contentHTML = `
                <div class="order-header">
                    <span class="order-title">外卖订单</span>
                    <span class="order-price">¥ ${payload.price}</span>
                </div>
                <div class="order-item-list">${payload.item}</div>
                ${orderActionsOrStatus}`;
            break;
    }
    
    if (msg.role === 'user') {
        msgEl.innerHTML = `
            ${multiSelectCheckboxHTML}
            <img src="${userAvatar}" alt="avatar" class="avatar">
            <div class="message-content-wrapper">
                ${quoteHTML}
                <div class="${bubbleClass}">${contentHTML}${editedTag}</div>
            </div>`;
    } else {
        // 【核心修改】将内心独白的气泡HTML移到 .message 根部，便于绝对定位
        msgEl.innerHTML = `
            ${msg.thought ? `<div id="thought-${msg.id}" class="thought-popover hidden"><div class="thought-popover-content">${msg.thought}</div></div>` : ''}
            ${multiSelectCheckboxHTML}
            <img src="${charAvatar}" alt="avatar" class="avatar">
            <div class="message-content-wrapper">
                ${quoteHTML}
                <div class="${bubbleClass}">${contentHTML}${editedTag}</div>
            </div>`;
    }
    
    // 【核心修改】将内心独白的点击事件绑定到头像上
    if (msg.role === 'assistant' && msg.thought) {
        const avatar = msgEl.querySelector('.avatar');
        if (avatar) {
            avatar.classList.add('thought-avatar');
            avatar.addEventListener('click', (e) => {
                e.stopPropagation(); // 防止事件冒泡
                
                const thoughtPopover = document.getElementById(`thought-${msg.id}`);
                if (!thoughtPopover) return;

                const isCurrentlyHidden = thoughtPopover.classList.contains('hidden');

                // 先隐藏所有已打开的独白气泡
                document.querySelectorAll('.thought-popover').forEach(pop => {
                    pop.classList.add('hidden');
                });

                // 如果当前点击的气泡是隐藏的，则显示它。
                // 如果是可见的，则在上面的循环中它已经被隐藏了，实现了“再次点击关闭”的效果。
                if (isCurrentlyHidden) {
                    thoughtPopover.classList.remove('hidden');
                }
            });
        }
    }
    
    const bubble = msgEl.querySelector('.bubble');
    if (bubble) {
        // 【核心修改】原有的内心独白点击事件已移除
        if (type === 'voice') {
            bubble.addEventListener('click', () => document.getElementById(`voice-text-${msg.id}`).classList.toggle('hidden'));
        }
        if (type === 'image') {
            bubble.addEventListener('click', () => {
                const description = msgEl.dataset.imageDescription;
                if (description) {
                    alert(`图片描述：\n\n${description}`);
                }
            });
        }
        // 【BUG修复】转账点击事件
        if (type === 'transfer' && payload.status === 'pending') {
            bubble.addEventListener('click', () => {
                if(confirm('要接收这笔转账吗？')) {
                    msg.payload.status = 'accepted';
                    saveCharacters();
                    renderChatInterface();
                }
            });
        }
        // 【BUG修复】礼物点击事件
        if (type === 'gift' && payload.status === 'pending') {
            bubble.addEventListener('click', () => {
                if(confirm(`要收下这个礼物：“${payload.name}”吗？`)) {
                    msg.payload.status = 'accepted';
                    saveCharacters();
                    renderChatInterface();
                }
            });
        }
        if (type === 'order' && payload.status === 'pending' && msg.role === 'assistant') {
            bubble.querySelector('.order-btn.pay').addEventListener('click', (e) => {
                e.stopPropagation();
                msg.payload.status = 'paid';
                const deliveryTime = (10 + Math.random() * 20) * 1000;
                setTimeout(() => {
                    const currentMsg = char.chatHistory.find(m => m.id === msg.id);
                    if(currentMsg && currentMsg.payload.status === 'paid') {
                        currentMsg.payload.status = 'delivered';
                        saveCharacters();
                        renderChatInterface();
                    }
                }, deliveryTime);
                saveCharacters();
                renderChatInterface();
            });
            bubble.querySelector('.order-btn.cancel').addEventListener('click', (e) => {
                e.stopPropagation();
                alert('已拒绝支付');
            });
        }
    }
    
    return msgEl;
}

function applyChatStyles(charId, tempSettings = null) {
    let settings;
    if (tempSettings) {
        settings = tempSettings;
    } else {
        const char = charId ? characters.find(c => c.id === charId) : null;
        if (!char || !char.chatSettings) {
            document.getElementById('chat-interface-screen').style.backgroundImage = '';
            document.getElementById('dynamic-chat-styles').innerHTML = '';
            return;
        };
        settings = char.chatSettings;
    }
    
    const bs = settings.bubbleStyles;
    const styleTag = document.getElementById('dynamic-chat-styles');
    if (!styleTag) return;

    const chatScreen = document.getElementById('chat-interface-screen');
    chatScreen.style.backgroundImage = settings.chatBackground ? `url('${settings.chatBackground}')` : '';

    const cssString = `
        :root {
            --bubble-scale: ${bs.scale / 100};
            --bubble-main-radius: ${bs.mainRadius}px;
            --bubble-corner-radius: ${bs.cornerRadius}px;
            --bubble-font-size: ${bs.fontSize}px;
            --bubble-shadow: 0 ${bs.shadow * 0.5}px ${bs.shadow * 1.5}px rgba(0, 0, 0, ${bs.shadow * 0.02});
            --user-bubble-bg: hsl(${bs.userHue}, ${bs.userSaturation}%, ${bs.userLightness}%);
            --char-bubble-bg: hsl(${bs.charHue}, ${bs.charSaturation}%, ${bs.charLightness}%);
        }
        ${bs.customCSS}
    `;

    styleTag.innerHTML = cssString;
}

