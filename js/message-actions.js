// 文件: js/message-actions.js
// 描述: 此文件已更新，为用户和角色的消息都开放了编辑和删除权限。

let longPressTimer;
let currentContextMenuMessageId = null;
let isMultiSelectMode = false;
let selectedMessageIds = new Set();
let quotedMessage = null;

function initializeMessageActions() {
    const container = document.getElementById('messages-container');
    const menuOverlay = document.getElementById('message-context-menu-overlay');
    const menu = document.getElementById('message-context-menu');

    // --- 事件监听 ---
    
    container.addEventListener('mousedown', handlePressStart);
    container.addEventListener('touchstart', handlePressStart);
    
    container.addEventListener('contextmenu', (e) => e.preventDefault());
    
    document.addEventListener('mouseup', clearLongPress);
    document.addEventListener('touchend', clearLongPress);
    document.addEventListener('touchmove', clearLongPress);
    
    menuOverlay.addEventListener('click', (e) => {
        e.stopPropagation(); 
        if (menuOverlay.dataset.ignoreNextClick) {
            delete menuOverlay.dataset.ignoreNextClick;
            return;
        }
        hideContextMenu();
    });
    
    menu.addEventListener('click', handleMenuAction);

    container.addEventListener('click', (e) => {
        const button = e.target.closest('.recalled-message button');
        if (button) {
            handleRecallClick(button.dataset.messageId);
        }
    });

    container.addEventListener('click', (e) => {
        if (!isMultiSelectMode) return;
        const messageEl = e.target.closest('.message');
        if (messageEl) {
            toggleMessageSelection(messageEl.dataset.messageId);
        }
    });

    document.getElementById('close-quote-btn').addEventListener('click', clearQuote);
    document.getElementById('multi-select-cancel-btn').addEventListener('click', exitMultiSelectMode);
    document.getElementById('forward-messages-btn').addEventListener('click', handleForward);
    document.getElementById('delete-messages-btn').addEventListener('click', handleDeleteSelected);
}


// --- 事件处理函数 ---

function handlePressStart(e) {
    if (e.type === 'mousedown' && e.button !== 0) return; 
    if (isMultiSelectMode) return;
    const messageEl = e.target.closest('.message');
    if (!messageEl) return;
    
    clearTimeout(longPressTimer);
    
    longPressTimer = setTimeout(() => {
        if (navigator.vibrate) {
            navigator.vibrate(50);
        }
        showContextMenu(e, messageEl.dataset.messageId);
    }, 500);
}

function clearLongPress() {
    clearTimeout(longPressTimer);
}

function handleRecallClick(messageId) {
    const char = characters.find(c => c.id === activeCharacterId);
    const msg = char.chatHistory.find(m => m.id === messageId);
    if (msg && msg.originalContent) {
        alert(`原始内容:\n\n${msg.originalContent}`);
    }
}

// --- 菜单UI ---

function showContextMenu(e, messageId) {
    hideContextMenu(); 
    currentContextMenuMessageId = messageId;
    
    const char = characters.find(c => c.id === activeCharacterId);
    if (!char) return;
    const msg = char.chatHistory.find(m => m.id === messageId);
    if (!msg) return;

    const menu = document.getElementById('message-context-menu');
    const menuOverlay = document.getElementById('message-context-menu-overlay');

    const menuItems = [];
    
    // 引用功能
    menuItems.push({ action: 'quote', label: '引用' });
    
    // 复制功能 (仅对有文本内容的消息)
    if (msg.type === 'text' && msg.content) {
        menuItems.push({ action: 'copy', label: '复制' });
    }
    
    // 【核心修改】编辑功能：对所有未撤回的文本消息开放
    if (msg.type === 'text' && !msg.recalled) {
        menuItems.push({ action: 'edit', label: '编辑' });
    }
    
    // 撤回功能 (对所有未撤回的消息)
    if (!msg.recalled) {
         menuItems.push({ action: 'recall', label: '撤回' });
    }

    // 多选功能
    menuItems.push({ action: 'multi-select', label: '多选' });

    // 【核心修改】删除功能：对所有消息开放
    menuItems.push({ action: 'delete', label: '删除' });


    menu.innerHTML = menuItems.map(item => `<div class="menu-item" data-action="${item.action}">${item.label}</div>`).join('');
    
    menuOverlay.dataset.ignoreNextClick = 'true';
    menuOverlay.classList.remove('hidden');
    menu.classList.remove('hidden');
    
    const touch = e.touches ? e.touches[0] : e;
    const x = touch.clientX;
    const y = touch.clientY;

    const menuRect = menu.getBoundingClientRect();
    const screenW = window.innerWidth;
    const screenH = window.innerHeight;

    let finalX = x;
    let finalY = y;
    
    if (x + menuRect.width > screenW) {
        finalX = screenW - menuRect.width - 10;
    }
    if (y + menuRect.height > screenH) {
        finalY = screenH - menuRect.height - 10;
    }
    
    menu.style.left = `${finalX}px`;
    menu.style.top = `${finalY}px`;
    
    setTimeout(() => menu.classList.add('show'), 10);
}

function hideContextMenu() {
    const menuOverlay = document.getElementById('message-context-menu-overlay');
    const menu = document.getElementById('message-context-menu');
    
    if (menu.classList.contains('show')) {
        menu.classList.remove('show');
        setTimeout(() => {
            menuOverlay.classList.add('hidden');
            menu.classList.add('hidden');
        }, 200);
    }
}


// --- 菜单行为 ---

function handleMenuAction(e) {
    const action = e.target.dataset.action;
    if (!action) return;

    const char = characters.find(c => c.id === activeCharacterId);
    if (!char) return;
    const msgIndex = char.chatHistory.findIndex(m => m.id === currentContextMenuMessageId);
    if (msgIndex === -1) return;
    const msg = char.chatHistory[msgIndex];

    hideContextMenu();

    switch (action) {
        case 'quote':
            quotedMessage = msg;
            renderQuoteBar();
            break;
        case 'copy':
            if(msg.content) {
                navigator.clipboard.writeText(msg.content).then(() => {
                    // 可以添加一个短暂的提示，但 alert 会打断流程，此处省略
                });
            }
            break;
        case 'recall':
            if (msg.content) {
                char.chatHistory[msgIndex].originalContent = msg.content;
            }
            char.chatHistory[msgIndex].recalled = true;
            saveCharacters();
            renderChatInterface();
            break;
        case 'delete':
            // 【核心修改】移除角色检查，允许删除任何消息
            if (confirm('确定要删除这条消息吗？此操作不可撤销。')) {
                char.chatHistory.splice(msgIndex, 1);
                saveCharacters();
                renderChatInterface();
            }
            break;
        case 'edit':
            handleEditMessage(msg, msgIndex, char);
            break;
        case 'multi-select':
            enterMultiSelectMode(currentContextMenuMessageId);
            break;
    }
}

function handleEditMessage(msg, msgIndex, char) {
    // 编辑用户消息
    if (msg.role === 'user') {
        const newContent = prompt('编辑消息:', msg.content);
        if (newContent !== null && newContent.trim() !== msg.content) {
            char.chatHistory[msgIndex].content = newContent;
            char.chatHistory[msgIndex].edited = true;
            saveCharacters();
            renderChatInterface();
        }
    } 
    // 编辑角色消息 (God-mode)
    else { 
        const currentData = { thought: msg.thought || '', reply: msg.content };
        const newContentJSON = prompt(
            '编辑角色消息 (请保持JSON格式):', 
            JSON.stringify(currentData, null, 2)
        );
        if (newContentJSON) {
            try {
                const newData = JSON.parse(newContentJSON);
                char.chatHistory[msgIndex].thought = newData.thought || '';
                char.chatHistory[msgIndex].content = newData.reply || '';
                char.chatHistory[msgIndex].edited = true;
                saveCharacters();
                renderChatInterface();
            } catch (error) {
                alert('编辑失败：无效的JSON格式。');
            }
        }
    }
}


// --- 引用功能 ---

function renderQuoteBar() {
    if (!quotedMessage) return;
    const bar = document.getElementById('quote-reply-bar');
    const contentDiv = document.getElementById('quote-content');
    const char = characters.find(c => c.id === activeCharacterId);
    const authorName = quotedMessage.role === 'user' ? (char.userPersonaForChar.name || '你') : char.name;

    contentDiv.innerHTML = `回复 ${authorName}: ${quotedMessage.content}`;
    bar.classList.remove('hidden');
    document.getElementById('chat-message-input').focus();
}

function clearQuote() {
    quotedMessage = null;
    document.getElementById('quote-reply-bar').classList.add('hidden');
}


// --- 多选功能 ---

function enterMultiSelectMode(initialMessageId) {
    isMultiSelectMode = true;
    selectedMessageIds.clear();
    const screen = document.getElementById('chat-interface-screen');
    screen.classList.add('multi-select-mode');

    document.getElementById('multi-select-toolbar').classList.remove('hidden');
    document.querySelectorAll('.multi-select-checkbox').forEach(el => el.classList.remove('hidden'));

    if (initialMessageId) {
        toggleMessageSelection(initialMessageId);
    }
    updateMultiSelectToolbar();
}

function exitMultiSelectMode() {
    isMultiSelectMode = false;
    const screen = document.getElementById('chat-interface-screen');
    screen.classList.remove('multi-select-mode');

    document.getElementById('multi-select-toolbar').classList.add('hidden');
    document.querySelectorAll('.multi-select-checkbox').forEach(el => el.classList.add('hidden'));
    document.querySelectorAll('.message.selected').forEach(el => el.classList.remove('selected'));
    selectedMessageIds.clear();
}

function toggleMessageSelection(messageId) {
    const el = document.querySelector(`.message[data-message-id="${messageId}"]`);
    if (!el) return;

    if (selectedMessageIds.has(messageId)) {
        selectedMessageIds.delete(messageId);
        el.classList.remove('selected');
    } else {
        selectedMessageIds.add(messageId);
        el.classList.add('selected');
    }
    updateMultiSelectToolbar();
}

function updateMultiSelectToolbar() {
    const count = selectedMessageIds.size;
    const forwardBtn = document.getElementById('forward-messages-btn');
    const deleteBtn = document.getElementById('delete-messages-btn');

    if (count > 0) {
        forwardBtn.classList.remove('disabled');
        deleteBtn.classList.remove('disabled');
    } else {
        forwardBtn.classList.add('disabled');
        deleteBtn.classList.add('disabled');
    }
}

function handleDeleteSelected() {
    if (selectedMessageIds.size === 0) return;
    if (confirm(`确定要删除选中的 ${selectedMessageIds.size} 条消息吗？`)) {
        const char = characters.find(c => c.id === activeCharacterId);
        
        // 【核心修改】直接根据 selectedMessageIds 进行过滤，不再检查消息角色
        char.chatHistory = char.chatHistory.filter(m => !selectedMessageIds.has(m.id));
        saveCharacters();
        
        exitMultiSelectMode(); 
        renderChatInterface();
    }
}

function handleForward() {
    if (selectedMessageIds.size === 0) return;
    const char = characters.find(c => c.id === activeCharacterId);
    const messagesToForward = char.chatHistory
        .filter(m => selectedMessageIds.has(m.id))
        .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

    let forwardText = `--- 聊天记录 ---\n`;
    messagesToForward.forEach(msg => {
        const authorName = msg.role === 'user' ? (char.userPersonaForChar.name || '你') : char.name;
        const content = msg.content || `[${msg.type}消息]`;
        forwardText += `${authorName}: ${content}\n`;
    });
    forwardText += `------------------`;
    
    navigator.clipboard.writeText(forwardText).then(() => {
        alert(`${selectedMessageIds.size} 条消息已合并，并复制到剪贴板。`);
        exitMultiSelectMode();
    });
}
