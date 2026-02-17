// 文件: js/ui-core.js
// 描述: 此文件已更新，为角色数据结构添加了 stickers 数组。

// --- 数据处理函数 ---

function loadCharacters() {
    characters = JSON.parse(localStorage.getItem(CHARACTERS_KEY)) || [];
    characters.forEach(initializeDataDefaults);
}
function saveCharacters() {
    localStorage.setItem(CHARACTERS_KEY, JSON.stringify(characters));
}

function initializeDataDefaults(char) {
    if (!char) return;
    if (!char.nickname) char.nickname = '';
    
    // 【核心修改】为角色添加表情包数组
    if (!char.stickers) char.stickers = [];
    
    // 初始化/兼容化聊天记录
    if (!char.chatHistory) {
        char.chatHistory = [];
    } else {
        // 为旧的聊天记录补充新属性
        char.chatHistory.forEach(msg => {
            if (!msg.id) {
                // 为没有ID的旧消息创建一个基于时间戳的ID
                msg.id = `msg_${new Date(msg.timestamp).getTime()}_${Math.random()}`;
            }
            if (typeof msg.recalled === 'undefined') msg.recalled = false;
            if (typeof msg.edited === 'undefined') msg.edited = false;
            // 兼容旧的文本消息
            if (typeof msg.type === 'undefined' && typeof msg.content === 'string') {
                msg.type = 'text';
            }
        });
    }

    if (!char.autoReplies) char.autoReplies = [];
    if (!char.randomInfo) char.randomInfo = [];
    if (!char.jokes) char.jokes = [];
    if (!char.quotes) char.quotes = [];
    if (!char.autoReplyRestrictions) char.autoReplyRestrictions = '';
    if (!char.linkedReminderItemIds) char.linkedReminderItemIds = [];

    const defaultOfflineBeautificationSettings = {
        background: '', backgroundColor: '#EBEBEB', messageGap: 15, avatarSize: 40, customCSS: '',
        user: { bubbleColor: '#95EC69', textColor: '#000000', padding: 12, fontSize: 16, radius: 8, pointRadius: 2, opacity: 100, shadow: 2 },
        char: { bubbleColor: '#FFFFFF', textColor: '#000000', padding: 12, fontSize: 16, radius: 8, pointRadius: 2, opacity: 100, shadow: 2 }
    };
    
    if (!char.offlineSettings) {
        char.offlineSettings = { saveHistory: true, beautification: JSON.parse(JSON.stringify(defaultOfflineBeautificationSettings)) };
    } else if (!char.offlineSettings.beautification) {
        char.offlineSettings.beautification = JSON.parse(JSON.stringify(defaultOfflineBeautificationSettings));
    }

    char.jokes.forEach(joke => { if (typeof joke.content === 'string') joke.content = [joke.content]; });
    char.quotes.forEach(quote => { if (typeof quote.content === 'string') quote.content = [quote.content]; });
    
    if (!char.timeAwareness) {
        char.timeAwareness = { enabled: true, charTimezone: 'Asia/Shanghai', knowsUserTimezone: true, userTimezone: 'auto', holidaysEnabled: true, charHolidayCountry: 'CN', userHolidayCountry: 'CN', knowsUserHolidays: true };
    }

    const defaultBubbleStyles = { scale: 100, mainRadius: 20, cornerRadius: 5, fontSize: 16, shadow: 2, userHue: 207, userSaturation: 25, userLightness: 85, charHue: 0, charSaturation: 0, charLightness: 100, customCSS: '' };
    const defaultChatSettings = { displayCount: 50, contextCount: 20, apiReplyIcon: 'https://img.icons8.com/pastel-glyph/64/3a5f82/robot.png', chatBackground: '', bubbleStyles: defaultBubbleStyles };
    const defaultUserPersona = { name: '', avatar: '', birthdate: '', persona: '', commonPhrases: '' };

    if (!char.chatSettings) {
        char.chatSettings = JSON.parse(JSON.stringify(defaultChatSettings));
    } else {
        Object.assign(char.chatSettings, { ...defaultChatSettings, ...char.chatSettings });
        if (!char.chatSettings.bubbleStyles) {
            char.chatSettings.bubbleStyles = JSON.parse(JSON.stringify(defaultBubbleStyles));
        } else {
            Object.assign(char.chatSettings.bubbleStyles, { ...defaultBubbleStyles, ...char.chatSettings.bubbleStyles });
        }
    }
    
    if (!char.userPersonaForChar) {
        char.userPersonaForChar = JSON.parse(JSON.stringify(defaultUserPersona));
    }

    if (!char.schedules || !char.schedules.plans) {
        char.schedules = { activePlanIndex: 0, plans: [{ name: '默认方案', timedEvents: [], specificEvents: [] }] };
    } else {
        char.schedules.plans.forEach(plan => {
            if (plan.hourlyEvents && !plan.timedEvents) {
                plan.timedEvents = plan.hourlyEvents.map(he => ({ startTime: String(he.hour).padStart(2, '0') + ':00', endTime: String(he.hour + 1).padStart(2, '0') + ':00', event: he.event }));
                delete plan.hourlyEvents;
            }
            if (!plan.timedEvents) plan.timedEvents = [];
            if (!plan.specificEvents) plan.specificEvents = [];
        });
    }
    return char;
}


// --- UI渲染和辅助函数 ---
function showScreen(screenName) {
    Object.values(document.querySelectorAll('.app-screen, .settings-page, .container')).forEach(el => el.classList.add('hidden'));
    if (!screenName || screenName === 'main') {
        document.getElementById('main-screen').classList.remove('hidden');
        return;
    }
    const kebabCaseName = screenName.replace(/([A-Z0-9])/g, "-$1").toLowerCase();
    const screenId = `${kebabCaseName}-screen`;
    const screenToShow = document.getElementById(screenId);
    if (screenToShow) {
        screenToShow.classList.remove('hidden');
    } else {
        console.error(`Error: Screen with derived ID "${screenId}" not found. Defaulting to main screen.`);
        document.getElementById('main-screen').classList.remove('hidden');
    }
}
