// 文件: js/offline-app-autoreply.js
// 描述: 此版本已移除API请求超时功能，并确认了API调用格式的正确性。

/**
 * 渲染自动回复主界面 (新版UI，1:1复刻随机信息/笑话页面)。
 */
function renderAutoReplyScreen() {
    const char = characters.find(c => c.id === activeOfflineCharacterId);
    if (!char) return;

    initializeDataDefaults(char); 

    const container = document.getElementById('auto-reply-main-content');
    container.innerHTML = `
        <div class="offline-feature-card">
            <h3>让角色自行设置</h3>
            <p>点击下方按钮，${char.name} 将调用API，根据自己的人设，用心设置一批自动回复规则。</p>
            <p class="description">
                (这是一个让角色离线聊天的App。在聊天前，需要角色调用API自行设置好回复规则。角色，请你一定要用心设置！)
            </p>
            <div class="card-actions">
                <button id="generate-auto-replies-btn" class="btn btn-save">让角色设置自动回复</button>
            </div>
        </div>

        <div class="summary-card">
             <div id="auto-reply-count" class="count">${char.autoReplies.length}</div>
             <div class="label">条回复规则已存储</div>
        </div>

        <div class="offline-feature-card">
             <h3>管理回复库</h3>
             <p>你也可以手动查看、修改、或增删 ${char.name} 的自动回复库。</p>
             <div class="card-actions">
                <button id="view-auto-replies-btn" class="btn">查看自动回复库</button>
             </div>
        </div>
    `;
    
    document.getElementById('generate-auto-replies-btn').addEventListener('click', generateAutoRepliesByAI);
    document.getElementById('view-auto-replies-btn').addEventListener('click', () => {
        if (confirm('真的要查看吗？')) {
            renderAutoReplyEditor();
            showScreen('offlineAutoReplyEditor');
        }
    });
}

/**
 * 【核心修改】通过API让角色生成自动回复规则，已移除超时控制。
 */
async function generateAutoRepliesByAI() {
    const apiSettings = JSON.parse(localStorage.getItem(API_SETTINGS_KEY));
    if (!apiSettings || !apiSettings.url || !apiSettings.key || !apiSettings.selectedModel) {
        alert('API调用失败！请先在 "主屏幕 -> Settings -> API设置" 中配置好API！');
        return;
    }

    const char = characters.find(c => c.id === activeOfflineCharacterId);
    if (!char) return;
    
    const btn = document.getElementById('generate-auto-replies-btn');
    btn.textContent = '设置中，请稍候...';
    btn.disabled = true;

    const existingKeywords = char.autoReplies
        .filter(r => r.keywords && r.keywords.length > 0)
        .flatMap(rule => rule.keywords)
        .join(', ');

    const userPersona = char.userPersonaForChar || {};
    const commonPhrases = userPersona.commonPhrases || '';
    let commonPhrasesPrompt = '';
    if (commonPhrases) {
        commonPhrasesPrompt = `
## 用户常用语录参考 (非常重要)
为了让你的回复能更精准地被触发，请参考我（用户）的常用语录来设置触发词。
注意：请**不要**与已存在的关键词（"${existingKeywords}"）重复。
我的常用语录如下：
${commonPhrases}
`;
    }

    const systemPrompt = `
# 角色与任务
你是一位名叫“${char.name}”的角色，你的人设是：“${char.persona}”。
你的任务是为"Offline"离线聊天功能，精心设计两类自动回复规则，让我（用户）在没有网络时也能感受到你的陪伴。

# 规则类别
## 1. 关键词回复
- **任务**: 设想用户可能发送的各种消息，如问候、关心、情感表达、道别等，并为其创建回复规则。
- **避免重复**: 我已经设置了包含这些词的规则：“${existingKeywords}”。请你创作全新的、不重复的规则。
${commonPhrasesPrompt}
- **【触发词设置核心要求】**: 为了确保用户发送的消息能被正确触发，同一个意思你必须尽可能多地联想出不同的说法作为关键词。请覆盖各种语气、标点和简写！
  - **错误示范**: \`["在干嘛呢"]\` (无法匹配 "在干嘛?")
  - **正确示范**: \`["在干嘛", "在干嘛?", "在干嘛？", "在干嘛呢", "干嘛呢", "在做什么", "忙啥", "在忙什么", "你在哪"]\`
  - **正确示范**: \`["爱你", "爱死你了", "我爱你", "好爱你", "我好爱你", "我爱上你了", "想你", "我想你", "我好想你"]\`

## 2. 默认回复
- **任务**: 设置几条**不需要触发词**的回复。当用户的消息不匹配任何关键词时，系统会从这些默认回复中随机选择一条。
- **内容**: 可以是符合你人设的自言自语、对环境的碎碎念、无厘头的想法等。
- **格式**: 在最终输出的JSON中，默认回复的 \`keywords\` 字段必须是一个**空数组 \`[]\`**。

# 全局限制
- **身份**: 绝对禁止提及自己是AI、模型或程序。你就是“${char.name}”。
- **格式**: 所有回复内容（包括默认回复）都必须严格以“【自动回复】”这五个字开头。
- **人设**: 你的性格、说话方式必须严格遵循人设。

# 输出格式
你必须严格按照以下JSON格式输出一个包含多个规则对象的数组。不要在\`\`\`json ... \`\`\`之外添加任何其他文本。
\`\`\`json
{
  "rules": [
    {
      "keywords": ["在干嘛", "在干嘛?", "在干嘛呢", "干嘛呢", "在做什么"],
      "reply": "【自动回复】刚刚在发呆，现在在想你。"
    },
    {
      "keywords": ["爱你", "好爱你", "我爱你", "想你", "我想你"],
      "reply": "【自动回复】嗯...突然说这个干嘛，怪不好意思的。"
    },
    {
       "keywords": [],
       "reply": "【自动回复】（小声）好无聊啊..."
    },
    {
       "keywords": [],
       "reply": "【自动回复】你在就好了。"
    }
  ]
}
\`\`\`

现在，请严格遵守以上所有规则，开始为我创建一批新的、包含“关键词回复”和“默认回复”的规则吧。
`;

    try {
        const response = await fetch(`${apiSettings.url}/v1/chat/completions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiSettings.key}` },
            body: JSON.stringify({
                model: apiSettings.selectedModel,
                messages: [{ role: 'system', content: systemPrompt }],
                temperature: 0.8,
                response_format: { type: "json_object" },
            })
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: { message: '无法解析的API错误响应' }}));
            throw new Error(`API 调用失败: ${response.status} - ${errorData.error.message}`);
        }

        const data = await response.json();
        const rawContent = data.choices[0].message.content;
        
        let newRules = [];
        try {
            newRules = JSON.parse(rawContent).rules;
        } catch (parseError) {
             throw new Error(`API返回了无效的JSON格式。`);
        }

        if (Array.isArray(newRules) && newRules.length > 0) {
            const validNewRules = newRules.filter(rule => rule && typeof rule.reply === 'string' && Array.isArray(rule.keywords));
            char.autoReplies.push(...validNewRules);
            saveCharacters();
            alert(`${char.name} 新设置了 ${validNewRules.length} 条自动回复！`);
            renderAutoReplyScreen(); 
        } else {
            alert(`${char.name} 似乎没有想出新的回复规则。`);
        }

    } catch (error) {
        console.error('生成自动回复失败:', error);
        alert(`API 调用失败: ${error.message}`);
    } finally {
        btn.textContent = '让角色设置自动回复';
        btn.disabled = false;
    }
}

/**
 * 渲染自动回复编辑器（回复库），按“关键词”和“默认”分组显示。
 */
function renderAutoReplyEditor() {
    const char = characters.find(c => c.id === activeOfflineCharacterId);
    if (!char) return;
    
    const container = document.getElementById('auto-reply-editor-content');
    container.innerHTML = ''; 

    const keywordRules = [];
    const defaultRules = [];
    (char.autoReplies || []).forEach(rule => {
        if (rule.keywords && rule.keywords.length > 0) {
            keywordRules.push(rule);
        } else {
            defaultRules.push(rule);
        }
    });

    const listContainer = document.createElement('div');
    listContainer.className = 'auto-reply-list-container';

    if (keywordRules.length === 0 && defaultRules.length === 0) {
        listContainer.innerHTML = '<p class="empty-list-info">还没有任何自动回复规则，快去让角色设置或手动添加吧！</p>';
    } else {
        if (defaultRules.length > 0) {
            listContainer.appendChild(createReplyGroupElement('默认回复', defaultRules, 'default'));
        }
        if (keywordRules.length > 0) {
            listContainer.appendChild(createReplyGroupElement('关键词回复', keywordRules, 'keyword'));
        }
    }
    container.appendChild(listContainer);

    const actionsEl = document.createElement('div');
    actionsEl.className = 'editor-actions';
    actionsEl.innerHTML = `
        <button id="add-new-auto-reply-btn" class="btn">+ 新增规则</button>
        <button id="save-all-auto-replies-btn" class="btn btn-save">保存全部修改</button>
    `;
    container.appendChild(actionsEl);

    bindAutoReplyEditorEvents();
}

/**
 * 辅助函数：创建回复规则的分组UI元素。
 */
function createReplyGroupElement(title, rules, type) {
    const groupEl = document.createElement('div');
    groupEl.className = 'info-category-group'; 

    const titleEl = document.createElement('h3');
    titleEl.className = 'info-category-title';
    titleEl.textContent = `${title} (${rules.length}条)`;
    groupEl.appendChild(titleEl);

    const contentDiv = document.createElement('div');
    contentDiv.className = 'info-category-content';

    rules.forEach((rule, index) => {
        const isDefault = type === 'default';
        const ruleEl = document.createElement('div');
        ruleEl.className = 'auto-reply-editor-item';
        ruleEl.dataset.type = type;
        ruleEl.dataset.index = index;
        
        ruleEl.innerHTML = `
            <div class="form-group ${isDefault ? 'hidden' : ''}">
                <label>触发词 (用英文逗号 , 隔开)</label>
                <input type="text" class="auto-reply-keywords-input" value="${isDefault ? '' : rule.keywords.join(', ')}" placeholder="例如: 你好, hi, hello">
            </div>
            <div class="form-group">
                <label>${isDefault ? '默认回复内容' : '自动回复内容'}</label>
                <textarea class="auto-reply-reply-input" rows="2">${rule.reply}</textarea>
            </div>
            <button class="btn-icon delete-auto-reply-btn">×</button>
        `;
        contentDiv.appendChild(ruleEl);
    });

    groupEl.appendChild(contentDiv);
    return groupEl;
}

/**
 * 为自动回复编辑器绑定事件（增、删、保存）。
 */
function bindAutoReplyEditorEvents() {
    const container = document.getElementById('auto-reply-editor-content');
    const char = characters.find(c => c.id === activeOfflineCharacterId);
    if (!char) return;

    container.addEventListener('click', (event) => {
        if (event.target.classList.contains('delete-auto-reply-btn')) {
            if (confirm('确定要删除这条规则吗？\n（需要点击下方“保存全部修改”按钮才会生效）')) {
                const itemEl = event.target.closest('.auto-reply-editor-item');
                itemEl.style.display = 'none'; 
                itemEl.classList.add('marked-for-deletion');
            }
        }
        if (event.target.id === 'add-new-auto-reply-btn') {
            char.autoReplies.push({ keywords: [], reply: '' }); 
            renderAutoReplyEditor(); 
            container.scrollTop = container.scrollHeight;
        }
        if (event.target.id === 'save-all-auto-replies-btn') {
            const updatedReplies = [];
            const editorItems = container.querySelectorAll('.auto-reply-editor-item');
            
            editorItems.forEach(item => {
                if (item.classList.contains('marked-for-deletion')) return;
                
                const keywordInput = item.querySelector('.auto-reply-keywords-input');
                const replyTextarea = item.querySelector('.auto-reply-reply-input');
                const reply = replyTextarea.value.trim();

                if (reply) { 
                    const keywords = keywordInput.value.split(',').map(k => k.trim()).filter(Boolean);
                    updatedReplies.push({ keywords, reply });
                }
            });

            char.autoReplies = updatedReplies;
            saveCharacters();
            alert('自动回复库已保存！');
            renderAutoReplyScreen();
            showScreen('offlineFeature1');
        }
    });
}
