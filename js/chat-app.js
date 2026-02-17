// 文件: js/chat-app.js
// 描述: 此文件已全面更新。修复了API自动触发的BUG，融合了新旧提示词，并为新建角色按钮添加了操作菜单。

/**
 * 根据日期和国家代码获取一个简单的节假日名称
 * @param {Date} date - 要检查的日期
 * @param {string} country - 国家代码 (例如 'CN', 'US')
 * @returns {string|null} - 节假日名称或null
 */
function getHoliday(date, country) {
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const holidays = {
        'CN': { '1-1': '元旦', '2-14': '情人节', '5-1': '劳动节', '10-1': '国庆节' },
        'US': { '1-1': 'New Year\'s Day', '7-4': 'Independence Day', '10-31': 'Halloween', '12-25': 'Christmas Day' },
        'JP': { '1-1': '元日', '2-11': '建国記念の日', '5-5': 'こどもの日' }
    };
    const key = `${month}-${day}`;
    if (country === 'CN' && month === 2 && day > 5 && day < 15) {
        return '春节';
    }
    return holidays[country] ? (holidays[country][key] || null) : null;
}

/**
 * 发送消息的统一函数
 * @param {object} messageData - 包含 type 和 payload 的消息数据
 */
function sendMessage(messageData) {
    if (!activeCharacterId) return;
    const char = characters.find(c => c.id === activeCharacterId);
    if (!char) return;

    const newMessage = {
        id: `msg_${Date.now()}_${Math.random()}`,
        role: 'user',
        timestamp: new Date().toISOString(),
        recalled: false,
        edited: false,
        type: messageData.type || 'text',
        content: messageData.content, // 文本消息依然使用 content
        payload: messageData.payload || null
    };

    // 如果有引用，附加引用信息
    if (quotedMessage) {
        newMessage.quote = {
            messageId: quotedMessage.id,
            role: quotedMessage.role,
            content: quotedMessage.content
        };
    }

    char.chatHistory.push(newMessage);
    saveCharacters();
    
    // 清理UI
    document.getElementById('chat-message-input').value = '';
    clearQuote(); // 清除引用状态和UI
    
    renderChatInterface();
    
    // 【BUG修复】移除发送特殊消息后自动触发API的逻辑
    // if (newMessage.type !== 'text') {
    //     setTimeout(getAiReply, 500);
    // }
}


// --- 主要功能入口 ---
function initializeChatApp() {
    // 角色选项菜单交互逻辑
    const optionsOverlay = document.getElementById('character-options-overlay');
    const optionsActionsheet = document.getElementById('character-options-actionsheet');
    const bottomContainer = document.querySelector('#chat-interface-screen .chat-bottom-container');
    const stickerPanel = document.getElementById('sticker-panel');

    const hideCharacterOptions = (callback) => {
        optionsOverlay.classList.remove('show');
        optionsActionsheet.classList.remove('show');
        // 【BUG修复】点击角色名后，关闭下方所有面板
        bottomContainer.classList.remove('toolbox-visible');
        stickerPanel.classList.remove('show');
        setTimeout(() => {
            optionsOverlay.classList.add('hidden');
            if (callback) callback();
        }, 300);
    };

    const showCharacterOptions = () => {
        optionsOverlay.classList.remove('hidden');
        setTimeout(() => {
            optionsOverlay.classList.add('show');
            optionsActionsheet.classList.add('show');
        }, 10);
    };

    document.getElementById('chat-character-name').addEventListener('click', showCharacterOptions);
    optionsOverlay.addEventListener('click', () => hideCharacterOptions(null));
    document.getElementById('character-options-cancel-btn').addEventListener('click', () => hideCharacterOptions(null));
    
    document.getElementById('goto-char-settings-btn').addEventListener('click', () => hideCharacterOptions(() => { renderCharacterSettings(); showScreen('characterSettings'); }));
    document.getElementById('goto-user-settings-btn').addEventListener('click', () => hideCharacterOptions(() => { renderUserSettings(); showScreen('userSettings'); }));
    document.getElementById('goto-chat-settings-btn').addEventListener('click', () => hideCharacterOptions(() => { renderChatSettingsScreen(); showScreen('chatSettings'); }));

    // 【功能新增】处理“新建聊天”按钮
    const newChatOverlay = document.getElementById('new-chat-overlay');
    const newChatActionsheet = document.getElementById('new-chat-actionsheet');

    const hideNewChatOptions = () => {
        newChatOverlay.classList.remove('show');
        newChatActionsheet.classList.remove('show');
        setTimeout(() => newChatOverlay.classList.add('hidden'), 300);
    };

    document.getElementById('new-character-btn').addEventListener('click', () => {
        newChatOverlay.classList.remove('hidden');
        setTimeout(() => {
            newChatOverlay.classList.add('show');
            newChatActionsheet.classList.add('show');
        }, 10);
    });

    newChatOverlay.addEventListener('click', hideNewChatOptions);
    document.getElementById('new-chat-cancel-btn').addEventListener('click', hideNewChatOptions);
    document.getElementById('create-new-char-btn').addEventListener('click', () => {
        hideNewChatOptions();
        let newChar = { id: `char_${Date.now()}`, name: '新角色' };
        newChar = initializeDataDefaults(newChar);
        characters.push(newChar);
        saveCharacters();
        activeCharacterId = newChar.id;
        renderCharacterSettings();
        showScreen('characterSettings');
    });
    document.getElementById('create-new-group-btn').addEventListener('click', () => {
        hideNewChatOptions();
        alert('群聊功能正在开发中，敬请期待！');
    });


    // 发送文本消息按钮逻辑
    document.getElementById('send-message-btn').addEventListener('click', () => {
        const input = document.getElementById('chat-message-input');
        const messageContent = input.value.trim();
        if (!messageContent) return;
        sendMessage({ type: 'text', content: messageContent });
    });
    
    document.getElementById('chat-message-input').addEventListener('keydown', (event) => {
        if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            document.getElementById('send-message-btn').click();
        }
    });

    // API回复按钮
    document.getElementById('api-reply-btn').addEventListener('click', getAiReply);

    const toolboxTrigger = document.getElementById('toolbox-trigger-bar');
    const messagesContainer = document.getElementById('messages-container');
    const toolboxContainer = document.getElementById('online-chat-toolbox');

    const toolboxItems = [
        { name: '表情包', icon: 'https://img.icons8.com/pastel-glyph/64/3a5f82/face-with-tears-of-joy.png' },
        { name: '语音', icon: 'https://img.icons8.com/pastel-glyph/64/3a5f82/microphone--v2.png' },
        { name: '转账', icon: 'https://img.icons8.com/pastel-glyph/64/3a5f82/money-transfer.png' },
        { name: '拍摄', icon: 'https://img.icons8.com/pastel-glyph/64/3a5f82/camera--v2.png' },
        { name: '礼物', icon: 'https://img.icons8.com/pastel-glyph/64/3a5f82/gift--v2.png' },
        { name: '名片', icon: 'https://img.icons8.com/pastel-glyph/64/3a5f82/contact-card.png' },
        { name: '链接', icon: 'https://img.icons8.com/pastel-glyph/64/3a5f82/link--v2.png' },
        { name: '过往', icon: 'https://img.icons8.com/pastel-glyph/64/3a5f82/time-machine.png' },
        { name: '位置', icon: 'https://img.icons8.com/pastel-glyph/64/3a5f82/place-marker.png' },
        { name: '外卖', icon: 'https://img.icons8.com/pastel-glyph/64/3a5f82/food-delivery.png' },
        { name: '编辑', icon: 'https://img.icons8.com/pastel-glyph/64/3a5f82/pencil--v2.png' },
        { name: '重回', icon: 'https://img.icons8.com/pastel-glyph/64/3a5f82/undo--v2.png' },
    ];
    toolboxContainer.innerHTML = toolboxItems.map(item => `<div class="toolbox-item" data-function="${item.name}"><img src="${item.icon}" alt="${item.name}"><span>${item.name}</span></div>`).join('');
    
    // 工具箱点击事件，对接 toolbox-actions.js
    toolboxContainer.addEventListener('click', (event) => {
        const item = event.target.closest('.toolbox-item');
        if (item) {
            const functionName = item.dataset.function;
            if (toolboxActions[functionName]) {
                // 【BUG修复】点击“表情包”也隐藏工具箱，防止面板重叠
                bottomContainer.classList.remove('toolbox-visible');
                toolboxActions[functionName]();
            } else {
                alert(`'${functionName}' 功能尚未实现`);
            }
        }
    });
    
    toolboxTrigger.addEventListener('click', (e) => {
        e.stopPropagation();
        stickerPanel.classList.remove('show'); // 打开工具箱时，关闭表情包面板
        bottomContainer.classList.toggle('toolbox-visible');
    });

    messagesContainer.addEventListener('click', (e) => {
        // 点击聊天区域空白处，关闭工具箱和表情包面板
        if (!e.target.closest('.message')) {
            bottomContainer.classList.remove('toolbox-visible');
            stickerPanel.classList.remove('show');
        }
    });

    // 初始化消息操作模块和表情包面板
    initializeMessageActions();
    initializeStickerPanel();
}

function getSchedulePrompt(char) {
    if (!char || !char.schedules || !char.schedules.plans || char.schedules.plans.length === 0) return "今天没有特别的安排。";
    try {
        const currentPlan = char.schedules.plans[char.schedules.activePlanIndex];
        if (!currentPlan) return "今天没有特别的安排。";
        let prompt = `当前正在执行的日程方案是'${currentPlan.name}'。`;
        const timed = (currentPlan.timedEvents || []).map(e => ({ time: e.startTime, text: `${e.startTime}-${e.endTime} ${e.event}` }));
        const specific = (currentPlan.specificEvents || []).map(e => ({ time: e.time, text: `${e.time} ${e.event}` }));
        const allEvents = [...timed, ...specific].filter(e => e.time && e.text);
        if (allEvents.length === 0) return prompt + " 今天似乎很清闲，没有具体安排。";
        allEvents.sort((a, b) => a.time.localeCompare(b.time));
        prompt += " 具体安排如下: " + allEvents.map(e => e.text).join('; ');
        return prompt;
    } catch (e) { console.error("生成日程prompt时出错:", e); return "获取日程安排时出错了。"; }
}

function getReminderPrompt(char) {
    if (!char || !char.linkedReminderItemIds || char.linkedReminderItemIds.length === 0) return "无"; 
    const reminderDataJSON = localStorage.getItem('bluecoze_reminder_app_data');
    if (!reminderDataJSON) return "知识库数据不存在。";
    const reminderData = JSON.parse(reminderDataJSON);
    if (!reminderData.items || reminderData.items.length === 0) return "知识库为空。";
    const typeMap = { 'worldview': '世界观', 'prompt': '提示词', 'chat_hint': '聊天提示' };
    let promptParts = [];
    char.linkedReminderItemIds.forEach(itemId => {
        const item = reminderData.items.find(i => i.id === itemId);
        if (item) { promptParts.push(`[${typeMap[item.type] || '设定'}: ${item.name}]\n${item.content}`); }
    });
    if (promptParts.length === 0) return "无";
    return `\n${promptParts.join('\n\n')}\n`;
}


async function getAiReply() {
    if (!activeCharacterId) return;
    const apiSettings = JSON.parse(localStorage.getItem(API_SETTINGS_KEY));
    if (!apiSettings || !apiSettings.url || !apiSettings.key || !apiSettings.selectedModel) {
        alert('请先在 "主屏幕 -> Settings -> API设置" 中配置好API！');
        return;
    }

    const char = characters.find(c => c.id === activeCharacterId);
    const chatSettings = char.chatSettings || { contextCount: 20 };
    const userPersona = char.userPersonaForChar;
    
    document.getElementById('typing-indicator').classList.remove('hidden');

    const schedulePrompt = getSchedulePrompt(char);
    const reminderPrompt = getReminderPrompt(char);

    let timeContextPrompt = '';
    const timeAwareness = char.timeAwareness || {};

    if (timeAwareness.enabled) {
        const charTz = timeAwareness.charTimezone || 'UTC';
        const now = new Date();
        const charTimeString = now.toLocaleString('sv-SE', { timeZone: charTz });
        let contextParts = [`- 你的当前时间是: ${charTimeString} (时区: ${charTz}).`];
        if (timeAwareness.holidaysEnabled) { const charHoliday = getHoliday(now, timeAwareness.charHolidayCountry); if (charHoliday) { contextParts.push(`- 今天对你来说是 **${charHoliday}**.`); } }
        if (timeAwareness.knowsUserTimezone) {
            let userTz = timeAwareness.userTimezone === 'auto' ? Intl.DateTimeFormat().resolvedOptions().timeZone : timeAwareness.userTimezone;
            const userTimeString = now.toLocaleString('sv-SE', { timeZone: userTz });
            contextParts.push(`- 用户的当前时间是: ${userTimeString} (时区: ${userTz}).`);
            if (timeAwareness.knowsUserHolidays && timeAwareness.holidaysEnabled) { const userHoliday = getHoliday(now, timeAwareness.userHolidayCountry); if (userHoliday) { contextParts.push(`- 今天对用户来说是 **${userHoliday}**.`); } }
        }
        timeContextPrompt = `\n## 当前情境\n${contextParts.join('\n')}\n`;
    }

    // 【核心修改】融合新旧提示词，打造更强大的System Prompt
    const systemPrompt = `${timeContextPrompt}
# 核心指令：沉浸式角色扮演与多样化消息互动
你正在进行沉浸式角色扮演。你的所有行为，包括对话、内心独白和发送特殊消息，都必须严格遵循下方的人设。

## 角色档案 ({{char}})
- **姓名**: ${char.name}
- **人物设定**: ${char.persona}
- **可用的表情包 (你可以发送它们)**: ${JSON.stringify(char.stickers.map(s=>s.name))}
- **角色的日程安排**: ${schedulePrompt}
- **补充知识库 (你的永久记忆/设定集/世界观)**: ${reminderPrompt}

## 你的对话对象: 用户档案 ({{user}})
- **姓名**: ${userPersona.name || '用户'}
- **人设**: ${userPersona.persona || '未提供'}
- **常用语录**: ${userPersona.commonPhrases || '未提供'}

## 沟通风格 (让对话更像真人)
- **口语化与随意性**: 像在微信上聊天一样，使用口语、短句。可以适当加入“啊”、“嘛”、“嗯哼”等语气词。
- **情绪与幽默**: 根据对话内容自然地流露情绪。能理解并适时接住网络热梗，或用“哈哈哈”轻松带过话题。
- **不完美主义**: 你不是全知的。可以承认“我忘了”或“哎呀，记不太清了”。
- **生活感**: 可以发起或参与一些“废话”聊天，比如天气、食物，或者用文本表情符号（颜文字），如 :) :( >_< 。

## 内心独白风格 (Thought)
- 必须是真实、即时的心理活动。可以是自私的、跑题的、色情的、或带有强烈主观情感的。例如“她好可爱…想亲……”、“有点烦了”、“该怎么说呢…”、“我草她什么意思！”。
- 展现你的真实欲望、情绪、杂念、内心吐槽。
- **绝对禁止** AI式的分析语气，如“用户似乎...”、“我应该提供...”。禁止出现“用户”、“情绪价值”等AI视角词汇。

## 对话历史与消息结构说明
对话历史是JSON对象数组。每个消息对象包含：\`id\`, \`role\`, \`timestamp\` 等。
**最关键的字段是 \`type\` 和 \`payload\`**，它们定义了消息的种类和具体内容。
- \`type: 'text'\`: 普通文本。\`payload: {content: string}\`。
- \`type: 'sticker'\`: 表情包。\`payload: {name: string, url: string}\`。对表情包的含义做出反应。
- \`type: 'voice'\`: 假语音。\`payload: {text: string, duration: number}\`。像听到真实语音一样，根据其文字内容(\`text\`)做出自然反应。
- \`type: 'transfer'\`: 转账。\`payload: {amount: string, remark: string, status: 'pending'|'accepted'}\`。收到时 status 是 'pending'，你应该对此作出反应。
- \`type: 'image'\`: 假图片。\`payload: {description: string}\`。根据文字描述，想象出画面并进行评论。
- \`type: 'gift'\`: 礼物。\`payload: {name: string, status: 'pending'|'accepted'}\`。对收到的礼物名称做出反应。
- \`type: 'order'\`: 外卖订单。\`payload: {item: string, price: string, payer: 'user'|'character'}\`。如果 \`payer\` 是 \`character\`, 代表用户想让你买单，你应该根据人设反应（如爽快答应）。
- 其他类型如 \`card\`, \`link\`, \`context\`, \`location\`，根据其 payload 内容做出自然反应。

## 输出格式：JSON数组
你的最终输出**必须**是一个合法的JSON数组。数组中的每一个元素都是一个独立的对象，代表一条消息。

### 输出对象结构:
1.  \`thought\` (字符串): 针对当前这条回复的、符合上述风格的内心想法。
2.  \`type\` (字符串): 你要发送的消息类型。可以是 'text', 'sticker', 'voice', 'transfer', 等。
3.  \`payload\` (对象): 根据你选择的 \`type\`，提供对应的数据。
    -   若 \`type: 'text'\`, \`payload: {content: "你的回复文字"}\`。
    -   若 \`type: 'sticker'\`, \`payload: {name: "表情包名称"}\` (从你可用的表情包列表中选择)。
    -   若 \`type: 'voice'\`, \`payload: {text: "你想说的话，要口语化，带语气词"}\`。
    -   其他类型同理，按需构建payload，但你主动发送转账等行为应符合人设和上下文。

### 重要规则
- **优先响应**: 用户发送特殊消息（非文本）时，你必须第一时间作出反应。
- **人设至上**: 你的性格、说话方式、甚至决定发送何种类型的消息，都必须严格遵循人设。
- **拆分回复**: 将一次完整的回复拆分成多个对象放入数组中，以模拟逐条发送的效果。
- **独立思想**: **每一条** 回复对象都**必须**配有自己独立的 \`thought\`。
- **禁止meta**: 绝对禁止在回复中提及自己是AI、模型或程序。你就是“${char.name}”。

## 示例输出
\`\`\`json
[
    {
        "thought": "我就喜欢看你被我逗得没办法的样子。真可爱……",
        "type": "text",
        "payload": { "content": "笑的手机都抖了吧" }
    },
    {
        "thought": "会不会太直白…但是我真的好想你。",
        "type": "text",
        "payload": { "content": "我想你了…" }
    },
    {
        "thought": "我草，你真是懂怎么搞我心态……不行，不能让你看出来我慌了",
        "type": "voice",
        "payload": { "text": "喂，你可别乱说嗷！" }
    }
]
\`\`\`

## 对话历史
现在，请根据以上所有规则和下方的对话历史，自然地延续对话。`;

    const contextMessages = char.chatHistory
        .filter(msg => !msg.recalled)
        .slice(-chatSettings.contextCount)
        .map(msg => {
            const simpleMsg = { ...msg };
            if (msg.type === 'text') {
                simpleMsg.payload = { content: msg.content };
            }
            delete simpleMsg.content;
            return simpleMsg;
        });

    const messagesPayload = [
        { role: 'system', content: systemPrompt }, 
        { role: 'user', content: `[以下是最近的对话历史，格式为JSON对象数组]\n${JSON.stringify(contextMessages, null, 2)}` }
    ];

    try {
        const response = await fetch(`${apiSettings.url}/v1/chat/completions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiSettings.key}` },
            body: JSON.stringify({
                model: apiSettings.selectedModel,
                messages: messagesPayload,
                temperature: 0.8,
                response_format: { type: "json_object" },
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(`API Error: ${response.status} - ${errorData.error.message}`);
        }

        const data = await response.json();
        let rawContent = data.choices[0].message.content;
        
        let replyArray;
        try {
            const parsedJson = JSON.parse(rawContent);
            replyArray = Array.isArray(parsedJson) ? parsedJson : (Object.values(parsedJson)[0] || []);
            if (!Array.isArray(replyArray)) throw new Error("解析后的数据不是一个数组。");
        } catch (e) {
            console.error("解析API返回的JSON数组失败:", e, "原始回复:", rawContent);
            const fallbackMsg = { id: `msg_${Date.now()}_${Math.random()}`, role: 'assistant', type:'text', content: rawContent, thought: "【系统提示：AI未按JSON数组格式返回】", timestamp: new Date().toISOString() };
            char.chatHistory.push(fallbackMsg);
            saveCharacters();
            renderChatInterface();
            return;
        } finally {
            document.getElementById('typing-indicator').classList.add('hidden');
        }

        for (const reply of replyArray) {
            if (!reply.type || !reply.payload || typeof reply.thought === 'undefined') continue;

            const messageObject = { 
                id: `msg_${Date.now()}_${Math.random()}`,
                role: 'assistant',
                thought: reply.thought,
                timestamp: new Date().toISOString(),
                recalled: false, edited: false,
                type: reply.type,
                payload: reply.payload
            };

            if (reply.type === 'text') {
                messageObject.content = reply.payload.content;
                if (!messageObject.content) continue;
            } else if (reply.type === 'sticker') {
                const sticker = char.stickers.find(s => s.name === reply.payload.name);
                if (!sticker) continue;
                messageObject.payload.url = sticker.url;
            } else if (reply.type === 'voice') {
                if (!reply.payload.text) continue;
                messageObject.payload.duration = Math.max(1, Math.round(reply.payload.text.length / 4));
            }

            const delay = 400 + Math.random() * 400 + ((messageObject.content || reply.payload.text || '').length * (80 + Math.random() * 40));
            await new Promise(res => setTimeout(res, delay));

            char.chatHistory.push(messageObject);
            saveCharacters();
            renderChatInterface();
        }

    } catch (error) {
        console.error('API call failed:', error);
        alert(`API 调用失败: ${error.message}`);
    } finally {
        document.getElementById('typing-indicator').classList.add('hidden');
    }
}
