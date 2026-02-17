// 文件: js/offline-app.js
// 描述: 此文件已更新，以确保在进入页面时，新的设置气泡是隐藏的。

// 全局状态变量
let isTellingJoke = false;
let currentJokeSteps = [], currentJokeStepIndex = 0;
let isQuoting = false;
let currentQuoteSteps = [], currentQuoteStepIndex = 0;
let currentOfflineSessionHistory = [];
let offlinePlusBtnHandler, offlineSendBtnHandler, offlineEnterKeyHandler;

// 微信风格预设
const WECHAT_PRESETS = {
    light: { name: '微信 · 白昼', settings: { background: '', backgroundColor: '#EBEBEB', messageGap: 20, avatarSize: 42, customCSS: '', user: { bubbleColor: '#95EC69', textColor: '#000000', padding: 12, fontSize: 17, radius: 6, pointRadius: 6, opacity: 100, shadow: 0 }, char: { bubbleColor: '#FFFFFF', textColor: '#000000', padding: 12, fontSize: 17, radius: 6, pointRadius: 6, opacity: 100, shadow: 0 } } },
    dark: { name: '微信 · 暗夜', settings: { background: '', backgroundColor: '#191919', messageGap: 20, avatarSize: 42, customCSS: '', user: { bubbleColor: '#22482F', textColor: '#FFFFFF', padding: 12, fontSize: 17, radius: 6, pointRadius: 6, opacity: 100, shadow: 0 }, char: { bubbleColor: '#2C2C2C', textColor: '#FFFFFF', padding: 12, fontSize: 17, radius: 6, pointRadius: 6, opacity: 100, shadow: 0 } } }
};

function initializeOfflineApp() { /* 事件绑定已移至渲染函数或main.js */ }

function renderOfflineChatScreen() {
    const char = characters.find(c => c.id === activeOfflineCharacterId);
    if (!char) return;
    initializeDataDefaults(char);

    isTellingJoke = false; isQuoting = false;
    currentJokeSteps = []; currentJokeStepIndex = 0;
    currentQuoteSteps = []; currentQuoteStepIndex = 0;
    currentOfflineSessionHistory = [];
    
    document.getElementById('offline-chat-char-name').textContent = char.nickname || char.name;
    document.getElementById('offline-messages-container').innerHTML = `<div class="message-time-label">你正在与 ${char.name} 进行离线聊天</div>`;
    document.getElementById('offline-chat-message-input').value = '';
    document.getElementById('offline-chat-input-container').classList.remove('options-visible');
    
    // 设置“保存历史记录”开关的状态和事件
    const saveHistoryToggle = document.getElementById('offline-save-history-toggle');
    saveHistoryToggle.checked = char.offlineSettings.saveHistory;
    saveHistoryToggle.onchange = (e) => {
        char.offlineSettings.saveHistory = e.target.checked;
        saveCharacters();
    };

    // 【核心修改】确保进入页面时，新的设置气泡是隐藏的 (立即隐藏，无动画)
    hideOfflineSettingsPopover(true);

    applyOfflineStyles(char.offlineSettings.beautification);
    initializeOfflineChatEvents();
    updateOptionSelectionUI();
}

function applyOfflineStyles(settings) {
    const styleTag = document.getElementById('dynamic-offline-chat-styles');
    if (!settings) {
        styleTag.innerHTML = ''; // 清理样式
        return;
    }
    const user = settings.user;
    const char = settings.char;
    const cssString = `
        #offline-chat-screen .messages-container { background-color: ${settings.backgroundColor}; background-image: ${settings.background ? `url('${settings.background}')` : 'none'}; background-size: cover; background-position: center; }
        #offline-chat-screen .message { margin-bottom: ${settings.messageGap}px; }
        #offline-chat-screen .message .avatar { width: ${settings.avatarSize}px; height: ${settings.avatarSize}px; }
        #offline-chat-screen .message.user .bubble { background-color: ${user.bubbleColor}; color: ${user.textColor}; padding: ${user.padding}px; font-size: ${user.fontSize}px; border-radius: ${user.radius}px; border-bottom-right-radius: ${user.pointRadius}px; opacity: ${user.opacity / 100}; box-shadow: 0 ${user.shadow}px ${user.shadow * 2}px rgba(0,0,0,0.08); }
        #offline-chat-screen .message.assistant .bubble { background-color: ${char.bubbleColor}; color: ${char.textColor}; padding: ${char.padding}px; font-size: ${char.fontSize}px; border-radius: ${char.radius}px; border-bottom-left-radius: ${char.pointRadius}px; opacity: ${char.opacity / 100}; box-shadow: 0 ${char.shadow}px ${char.shadow * 2}px rgba(0,0,0,0.08); }
        ${settings.customCSS || ''}
    `;
    styleTag.innerHTML = cssString;
}

function addMessageToOfflineScreen(role, content) {
    const char = characters.find(c => c.id === activeOfflineCharacterId);
    if (!char) return;
    const messageObject = { role, content, timestamp: new Date().toISOString() };
    currentOfflineSessionHistory.push(messageObject);
    const messagesContainer = document.getElementById('offline-messages-container');
    const msgEl = document.createElement('div');
    msgEl.className = `message ${role}`;
    const userAvatar = (char.userPersonaForChar && char.userPersonaForChar.avatar) ? char.userPersonaForChar.avatar : 'https://placehold.co/40x40/a2b9d1/3c4f61?text=Me';
    const charAvatar = char.avatar || 'https://placehold.co/100x100/ffffff/89b0d6?text=?';
    msgEl.innerHTML = `<img src="${role === 'user' ? userAvatar : charAvatar}" alt="avatar" class="avatar"><div class="bubble">${content.replace(/\n/g, '<br>')}</div>`;
    messagesContainer.appendChild(msgEl);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

// ... (handleOfflineSendMessage and other functions remain unchanged) ...
function handleOfflineSendMessage(){const e=document.getElementById("offline-chat-message-input"),t=e.value.trim();t&&(addMessageToOfflineScreen("user",t),e.value="",document.getElementById("offline-chat-input-container").classList.remove("options-visible"),isTellingJoke?setTimeout(sayNextJokeLine,500):isQuoting?setTimeout(sayNextQuoteLine,500):setTimeout(()=>triggerAutoReply(t),500))}function triggerAutoReply(e){const t=characters.find(e=>e.id===activeOfflineCharacterId);if(!t||!t.autoReplies||0===t.autoReplies.length)return;const a=e.toLowerCase(),r=[],o=[];for(const e of t.autoReplies)e.keywords&&e.keywords.length>0?r.push(e):e.reply&&o.push(e);r.sort(()=>.5-Math.random());for(const e of r)for(const t of e.keywords)if(a.includes(t.toLowerCase()))return void addMessageToOfflineScreen("assistant",e.reply);o.length>0&&addMessageToOfflineScreen("assistant",o[Math.floor(Math.random()*o.length)].reply)}function triggerRandomInfo(){const e=characters.find(e=>e.id===activeOfflineCharacterId);if(!e||!e.randomInfo||0===e.randomInfo.length)return void addMessageToOfflineScreen("assistant","【系统提示】角色的随机信息库是空的。");const t=Math.floor(Math.random()*e.randomInfo.length),a=e.randomInfo[t],r=`<b>[${a.category}]</b><br>${a.content}`;addMessageToOfflineScreen("assistant",r)}function triggerQuote(){if(isQuoting||isTellingJoke)return;const e=characters.find(e=>e.id===activeOfflineCharacterId);if(!e||!e.quotes||0===e.quotes.length)return void addMessageToOfflineScreen("assistant","【系统提示】角色的离线语录库是空的。");const t=Math.floor(Math.random()*e.quotes.length);isQuoting=!0,currentQuoteSteps=[...e.quotes[t].content],currentQuoteStepIndex=0,sayNextQuoteLine()}function sayNextQuoteLine(){if(!isQuoting||currentQuoteStepIndex>=currentQuoteSteps.length)return void(isQuoting=!1);const e=currentQuoteSteps[currentQuoteStepIndex];addMessageToOfflineScreen("assistant",e),currentQuoteStepIndex++,currentQuoteStepIndex>=currentQuoteSteps.length&&(isQuoting=!1)}function triggerJoke(){if(isTellingJoke||isQuoting)return;const e=characters.find(e=>e.id===activeOfflineCharacterId);if(!e||!e.jokes||0===e.jokes.length)return void addMessageToOfflineScreen("assistant","【系统提示】角色的笑话库是空的。");const t=Math.floor(Math.random()*e.jokes.length);isTellingJoke=!0,currentJokeSteps=[...e.jokes[t].content],currentJokeStepIndex=0,sayNextJokeLine()}function sayNextJokeLine(){if(!isTellingJoke||currentJokeStepIndex>=currentJokeSteps.length)return void(isTellingJoke=!1);const e=currentJokeSteps[currentJokeStepIndex];addMessageToOfflineScreen("assistant",e),currentJokeStepIndex++,currentJokeStepIndex>=currentJokeSteps.length&&(isTellingJoke=!1)}function updateOptionSelectionUI(){document.querySelectorAll("#offline-chat-options .option-item").forEach(e=>e.classList.remove("active")),document.querySelector('#offline-chat-options .option-item[data-option="auto-reply"]').classList.add("active")}
function initializeOfflineChatEvents(){const e=document.getElementById("offline-chat-plus-btn"),t=document.getElementById("offline-send-message-btn"),a=document.getElementById("offline-chat-message-input"),r=document.querySelectorAll("#offline-chat-options .option-item");offlinePlusBtnHandler&&e.removeEventListener("click",offlinePlusBtnHandler),offlinePlusBtnHandler=()=>document.getElementById("offline-chat-input-container").classList.toggle("options-visible"),e.addEventListener("click",offlinePlusBtnHandler),offlineSendBtnHandler&&t.removeEventListener("click",offlineSendBtnHandler),offlineSendBtnHandler=handleOfflineSendMessage,t.addEventListener("click",offlineSendBtnHandler),offlineEnterKeyHandler&&a.removeEventListener("keypress",offlineEnterKeyHandler),offlineEnterKeyHandler=e=>{"Enter"===e.key&&(e.preventDefault(),handleOfflineSendMessage())},a.addEventListener("keypress",offlineEnterKeyHandler),r.forEach(e=>{e.handler&&e.removeEventListener("click",e.handler),e.handler=()=>{switch(isTellingJoke=!1,isQuoting=!1,e.dataset.option){case"random-info":triggerRandomInfo();break;case"jokes":triggerJoke();break;case"quotes":triggerQuote();break;case"auto-reply":default:break}document.getElementById("offline-chat-input-container").classList.remove("options-visible")},e.addEventListener("click",e.handler)})}

