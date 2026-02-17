// 文件: js/offline-app-quotes.js

/**
 * 渲染离线语录主界面
 */
function renderQuotesScreen() {
    const char = characters.find(c => c.id === activeOfflineCharacterId);
    if (!char) return;
    initializeDataDefaults(char); 

    const container = document.getElementById('quotes-main-content');
    container.innerHTML = `
        <div class="offline-feature-card">
            <p>点击下方按钮，让 ${char.name} 根据自己的人设，用心设置一些“离线语录”。</p>
            <p>这些语录可以是想发却没发的草稿，也可以是想主动开启话题的消息，让离线聊天更有惊喜。</p>
            <button id="generate-quotes-btn" class="btn btn-save">让角色设置语录</button>
        </div>
        <div class="quotes-summary">
            <div class="count">${char.quotes.length}</div>
            <div class="label">条语录已存储</div>
        </div>
        <div class="offline-feature-card">
            <p>你也可以手动查看、修改或增删 ${char.name} 的语录库。</p>
            <button id="view-quotes-btn" class="btn">查看语录库</button>
        </div>
    `;
    
    // 【核心修复】移除此处的局部事件绑定，统一交由 main.js 处理
}

/**
 * 通过API让角色生成离线语录
 */
async function generateQuotesByAI() {
    const apiSettings = JSON.parse(localStorage.getItem(API_SETTINGS_KEY));
    if (!apiSettings || !apiSettings.url || !apiSettings.key || !apiSettings.selectedModel) {
        alert('请先在 "主屏幕 -> Settings -> API设置" 中配置好API！');
        return;
    }

    const char = characters.find(c => c.id === activeOfflineCharacterId);
    if (!char) return;

    const btn = document.getElementById('generate-quotes-btn');
    btn.textContent = '设置中，请稍候...';
    btn.disabled = true;

    const existingQuotes = char.quotes.length > 0 ? `为避免重复，请不要生成与以下内容相似的语录：[${char.quotes.map(q => `"${q.content.join(' ')}"`).join(', ')}]` : '目前还没有任何语录。';

    const systemPrompt = `
# 指令：创作角色专属的“离线语录”
你是一位名叫“${char.name}”的角色，你的人设是：“${char.persona}”。
你的任务是为“离线聊天”功能，精心创作一批符合你性格的“离线语录”。这些语录会在你离线时，由我（用户）点击按钮后，随机发送给我。

## 核心任务要求
1.  **严格遵守人设**: 你所有的语录都必须完全符合你的角色设定 (“${char.persona}”)。
2.  **用心创作**: 请认真思考，让你的语录充满个性和灵魂。
3.  **生成并分类**: 生成 **3到5条** 全新的、不重复的语录。并从下方分类列表中选择最合适的分类。
4.  **【重要】避免重复**: ${existingQuotes}。请确保你本次创作的内容是全新的。
5.  **沟通风格**: 严格遵循Coze的沟通风格，就像你在给我发微信消息一样。要口语化、生活化，可以带颜文字或Emoji。

## 语录分类定义 (必须从中选择)
- **草稿消息**: (多条消息) 你想发给我，但因为犹豫、害羞或其他原因，写好后却没发出去的**多轮对话**。
- **自发消息**: (多条消息) 你主动想发给我的**多轮对话**，用来开启一个话题、表达关心或思念等。无上下文语境，是你主动拿起手机发出的。
- **随机语录**: (单条消息) 符合你人设的、可能会**随口说出的一句话**，或者你的口头禅、人生格言等。

## 输出格式
你必须严格按照以下JSON格式输出。返回一个包含多个语录对象的数组。
- \`category\`: (string) 从上述列表中选择的分类名。
- \`content\`: (string[]) 语录内容的数组。**“草稿消息”和“自发消息”的数组应包含多项，以形成对话。 “随机语录”的数组只应包含一项。**

## 示例输出 (必须严格模仿此格式)
\`\`\`json
{
  "new_quotes": [
    {
      "category": "草稿消息",
      "content": [
          "在干嘛？",
          "（算了，他可能在忙，别打扰他了）"
      ]
    },
    {
      "category": "自发消息",
      "content": [
          "我刚看到一家新开的猫咖！",
          "下次要不要一起去？"
      ]
    },
    {
      "category": "随机语录",
      "content": [
          "啧，真麻烦..."
      ]
    }
  ]
}
\`\`\`

现在，请严格遵守以上所有规则，开始为我（用户）创作一批新的、充满你个人风格的离线语录吧。
`;

    try {
        const response = await fetch(`${apiSettings.url}/v1/chat/completions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiSettings.key}` },
            body: JSON.stringify({
                model: apiSettings.selectedModel,
                messages: [{ role: 'system', content: systemPrompt }],
                temperature: 0.9,
                response_format: { type: "json_object" },
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(`API 调用失败: ${response.status} - ${errorData.error.message}`);
        }

        const data = await response.json();
        const rawContent = data.choices[0].message.content;
        const newQuotes = JSON.parse(rawContent).new_quotes;

        if (Array.isArray(newQuotes) && newQuotes.length > 0) {
            const validNewQuotes = newQuotes.filter(quote => quote.category && Array.isArray(quote.content) && quote.content.length > 0);

            validNewQuotes.forEach(quote => quote.id = `quote_${Date.now()}_${Math.random()}`);

            char.quotes.push(...validNewQuotes);
            saveCharacters();

            alert(`${char.name} 新设置了 ${validNewQuotes.length} 条离线语录！`);
            renderQuotesScreen();
        } else {
            alert(`${char.name} 似乎没有想出新的语录。`);
        }

    } catch (error) {
        console.error('生成离线语录失败:', error);
        alert(`API 调用失败: ${error.message}`);
    } finally {
        btn.textContent = '让角色设置语录';
        btn.disabled = false;
    }
}

/**
 * 渲染离线语录库编辑器
 */
function renderQuotesLibrary() {
    const char = characters.find(c => c.id === activeOfflineCharacterId);
    if (!char) return;

    const container = document.getElementById('quotes-library-container');
    container.innerHTML = '';

    const grouped = char.quotes.reduce((acc, item) => {
        (acc[item.category] = acc[item.category] || []).push(item);
        return acc;
    }, {});

    if (Object.keys(grouped).length === 0) {
        container.innerHTML = '<p class="empty-list-info">还没有任何离线语录。</p>';
    } else {
        Object.keys(grouped).sort().forEach(category => {
            const items = grouped[category];

            const groupEl = document.createElement('div');
            groupEl.className = 'quote-category-group';
            const titleEl = document.createElement('div');
            titleEl.className = 'quote-category-title';
            titleEl.textContent = `${category} (${items.length})`;
            groupEl.appendChild(titleEl);

            const contentDiv = document.createElement('div');
            contentDiv.className = 'quote-category-content';
            items.forEach(item => {
                const itemDiv = document.createElement('div');
                itemDiv.className = 'quote-item';
                itemDiv.dataset.id = item.id;
                itemDiv.innerHTML = `
                    <textarea>${item.content.join('\n')}</textarea>
                    <button class="btn-icon delete-quote-btn" data-id="${item.id}">×</button>
                `;
                contentDiv.appendChild(itemDiv);
            });

            groupEl.appendChild(contentDiv);
            container.appendChild(groupEl);
        });
    }

    const actionsEl = document.createElement('div');
    actionsEl.className = 'quotes-library-actions';
    actionsEl.innerHTML = `
        <button id="add-new-quote-btn" class="btn">+ 新增一条</button>
        <button id="save-all-quotes-btn" class="btn btn-save">保存全部修改</button>
    `;
    container.appendChild(actionsEl);

    bindQuotesLibraryEvents();
}

/**
 * 为离线语录库编辑器绑定事件
 */
function bindQuotesLibraryEvents() {
    const container = document.getElementById('quotes-library-container');
    const char = characters.find(c => c.id === activeOfflineCharacterId);
    if (!char) return;

    container.addEventListener('click', (event) => {
        if (event.target.classList.contains('delete-quote-btn')) {
            const idToDelete = event.target.dataset.id;
            const itemIndex = char.quotes.findIndex(q => q.id === idToDelete);

            if (itemIndex > -1) {
                if (confirm('确定要删除这条语录吗？')) {
                    char.quotes.splice(itemIndex, 1);
                    saveCharacters();
                    renderQuotesLibrary(); 
                }
            }
        }
        if (event.target.id === 'add-new-quote-btn') {
            const category = prompt('请输入这条新语录的分类：', '自发消息');
            if (category && category.trim()) {
                const newItem = {
                    id: `quote_${Date.now()}_${Math.random()}`,
                    category: category.trim(),
                    content: []
                };
                char.quotes.push(newItem);
                saveCharacters();
                renderQuotesLibrary();
                setTimeout(() => {
                    const newTextarea = container.querySelector(`.quote-item[data-id="${newItem.id}"] textarea`);
                    if(newTextarea) newTextarea.focus();
                }, 100);
            }
        }
        if (event.target.id === 'save-all-quotes-btn') {
            const itemElements = container.querySelectorAll('.quote-item');
            itemElements.forEach(el => {
                const id = el.dataset.id;
                const newContent = el.querySelector('textarea').value.trim().split('\n').filter(line => line.trim() !== '');
                const itemInArray = char.quotes.find(q => q.id === id);
                if (itemInArray) {
                    itemInArray.content = newContent;
                }
            });

            char.quotes = char.quotes.filter(q => q.content.length > 0);
            saveCharacters();
            alert('离线语录库已保存！');
            renderQuotesScreen();
            showScreen('offlineFeature2');
        }
    });
}
