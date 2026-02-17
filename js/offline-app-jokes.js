// 文件: js/offline-app-jokes.js (已修改)

/**
 * 渲染笑话合集主界面
 */
function renderJokesScreen() {
    const char = characters.find(c => c.id === activeOfflineCharacterId);
    if (!char) return;
    initializeDataDefaults(char); 

    const container = document.getElementById('jokes-main-content');
    container.innerHTML = `
        <div class="offline-feature-card">
            <p>点击下方按钮，让 ${char.name} 根据自己的人设，用心设置一些符合自己风格的笑话。</p>
            <p>这些笑话可以是单句的冷笑话，也可以是多句的问答式笑话，为对话增添乐趣。</p>
            <button id="generate-jokes-btn" class="btn btn-save">让角色设置笑话</button>
        </div>
        <div class="jokes-summary">
            <div class="count">${char.jokes.length}</div>
            <div class="label">条笑话已存储</div>
        </div>
        <div class="offline-feature-card">
            <p>你也可以手动查看、修改或增删 ${char.name} 的笑话库。</p>
            <button id="view-jokes-btn" class="btn">查看笑话库</button>
        </div>
    `;

    // 【核心修复】移除此处的局部事件绑定，统一交由 main.js 处理
}

/**
 * 通过API让角色生成笑话
 */
async function generateJokesByAI() {
    const apiSettings = JSON.parse(localStorage.getItem(API_SETTINGS_KEY));
    if (!apiSettings || !apiSettings.url || !apiSettings.key || !apiSettings.selectedModel) {
        alert('请先在 "主屏幕 -> Settings -> API设置" 中配置好API！');
        return;
    }

    const char = characters.find(c => c.id === activeOfflineCharacterId);
    if (!char) return;

    const btn = document.getElementById('generate-jokes-btn');
    btn.textContent = '设置中，请稍候...';
    btn.disabled = true;

    const existingJokes = char.jokes.length > 0 ? `为避免重复，请不要生成与以下内容相似的笑话：[${char.jokes.map(j => `"${j.content.join(' ')}"`).join(', ')}]` : '目前还没有任何笑话。';

    const systemPrompt = `
# 指令：创作角色专属的“笑话合集”
你是一位名叫“${char.name}”的角色，你的人设是：“${char.persona}”。
你的任务是为“离线聊天”功能，精心创作一批符合你性格和幽默感的笑话。

## 核心任务要求
1.  **严格遵守人设**: 你所有的笑话都必须完全符合你的角色设定 (“${char.persona}”)。高冷角色讲冷笑话，可爱角色讲天真趣事。
2.  **用心创作**: 请认真思考，让你的笑话充满个性和灵魂。
3.  **生成并分类**: 生成 **3到5条** 全新的、不重复的笑话。并从下方分类列表中选择最合适的分类。
4.  **避免重复**: ${existingJokes}。请确保你本次创作的内容是全新的。
5.  **接受无聊与无厘头**: 笑话不需要有意义，可以非常无聊、无厘头，甚至有点蠢。

## 格式要求：问答式与单句式
- **笑话内容 (\`content\`) 必须是一个字符串数组 (\`string[]\`)。**
- **单句笑话**: 数组中只包含一个字符串。
- **问答式/多句式笑话**: 数组中包含多个字符串，每个字符串代表对话的一轮。这用于实现角色和用户之间的互动式讲笑话。

## 笑话分类列表 (必须从中选择)
- '冷笑话'
- '双关语'
- '生活趣事'
- '自嘲'
- '谐音梗'
- '恶俗笑话'
- '其他'

## 输出格式
你必须严格按照以下JSON格式输出。返回一个包含多个笑话对象的数组。
- \`category\`: (string) 从上述列表中选择的分类名。
- \`content\`: (string[]) 笑话内容的数组。

## 示例输出 (必须严格模仿此格式)
\`\`\`json
{
  "new_jokes": [
    {
      "category": "谐音梗",
      "content": [
        "地球毁灭那天那家都要吃芥末。",
        "因为那天是 ‘芥末日’。"
      ]
    },
    {
      "category": "恶俗笑话",
      "content": [
        "你好粗鲁同学。",
        "你也好紧张同学。"
      ]
    },
    {
      "category": "生活趣事",
      "content": [
        "我记得有个人剪完头发，一个室友说像洪金宝，她生气了。",
        "另一个室友说：洪金宝耍大牌。"
      ]
    },
    {
        "category": "冷笑话",
        "content": [ "小明背井离乡，结果一乡人都没有水喝。" ]
    },
    {
      "category": "双关语",
      "content": [
        "如何分辨真的大象和假的大象？",
        "把他们都丢到水中，真相会浮出水面。",
        "当然这个办法不保真，因为假象会蒙蔽你的双眼。",
        "真象丢水里死了，大象就绝种了，为什么？",
        "因为真相只有一个。"
      ]
    }
  ]
}
\`\`\`

现在，请严格遵守以上所有规则，开始为我（用户）创作一批新的、充满你个人风格的笑话吧。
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
        const newJokes = JSON.parse(rawContent).new_jokes;

        if (Array.isArray(newJokes) && newJokes.length > 0) {
            const validNewJokes = newJokes.filter(joke => joke.category && Array.isArray(joke.content) && joke.content.length > 0);

            validNewJokes.forEach(joke => joke.id = `joke_${Date.now()}_${Math.random()}`);

            char.jokes.push(...validNewJokes);
            saveCharacters();

            alert(`${char.name} 新设置了 ${validNewJokes.length} 条笑话！`);
            renderJokesScreen();
        } else {
            alert(`${char.name} 似乎没有想出新的笑话。`);
        }

    } catch (error) {
        console.error('生成笑话失败:', error);
        alert(`API 调用失败: ${error.message}`);
    } finally {
        btn.textContent = '让角色设置笑话';
        btn.disabled = false;
    }
}

/**
 * 渲染笑话库编辑器
 */
function renderJokesLibrary() {
    const char = characters.find(c => c.id === activeOfflineCharacterId);
    if (!char) return;

    const container = document.getElementById('jokes-library-container');
    container.innerHTML = '';

    const grouped = char.jokes.reduce((acc, item) => {
        (acc[item.category] = acc[item.category] || []).push(item);
        return acc;
    }, {});

    if (Object.keys(grouped).length === 0) {
        container.innerHTML = '<p class="empty-list-info">还没有任何笑话。</p>';
    } else {
        Object.keys(grouped).sort().forEach(category => {
            const items = grouped[category];

            const groupEl = document.createElement('div');
            groupEl.className = 'joke-category-group';
            const titleEl = document.createElement('div');
            titleEl.className = 'joke-category-title';
            titleEl.textContent = `${category} (${items.length})`;
            groupEl.appendChild(titleEl);

            const contentDiv = document.createElement('div');
            contentDiv.className = 'joke-category-content';
            items.forEach(item => {
                const itemDiv = document.createElement('div');
                itemDiv.className = 'joke-item';
                itemDiv.dataset.id = item.id;
                itemDiv.innerHTML = `
                    <textarea>${item.content.join('\n')}</textarea>
                    <button class="btn-icon delete-joke-btn">×</button>
                `;
                contentDiv.appendChild(itemDiv);
            });

            groupEl.appendChild(contentDiv);
            container.appendChild(groupEl);
        });
    }

    const actionsEl = document.createElement('div');
    actionsEl.className = 'jokes-library-actions';
    actionsEl.innerHTML = `
        <button id="add-new-joke-btn" class="btn">+ 新增一条</button>
        <button id="save-all-jokes-btn" class="btn btn-save">保存全部修改</button>
    `;
    container.appendChild(actionsEl);

    bindJokesLibraryEvents();
}

/**
 * 为笑话库编辑器绑定事件
 */
function bindJokesLibraryEvents() {
    const container = document.getElementById('jokes-library-container');
    const char = characters.find(c => c.id === activeOfflineCharacterId);
    if (!char) return;

    container.addEventListener('click', (event) => {
        if (event.target.classList.contains('delete-joke-btn')) {
            const itemEl = event.target.closest('.joke-item');
            const idToDelete = itemEl.dataset.id;
            const itemIndex = char.jokes.findIndex(j => j.id === idToDelete);

            if (itemIndex > -1) {
                if(confirm('确定要删除这条笑话吗？')) {
                    char.jokes.splice(itemIndex, 1);
                    saveCharacters();
                    itemEl.remove();

                    const groupEl = container.querySelector(`.joke-category-group:has(.joke-item[data-id="${idToDelete}"])`) || itemEl.closest('.joke-category-group');
                    if (groupEl) {
                        const titleEl = groupEl.querySelector('.joke-category-title');
                        const newCount = groupEl.querySelectorAll('.joke-item').length;
                        
                        if (newCount === 0) {
                            groupEl.remove();
                        } else {
                            titleEl.textContent = `${titleEl.textContent.split('(')[0].trim()} (${newCount})`;
                        }
                    }
                }
            }
        }
        if (event.target.id === 'add-new-joke-btn') {
            const category = prompt('请输入这条新笑话的分类：', '生活趣事');
            if (category && category.trim()) {
                const newItem = {
                    id: `joke_${Date.now()}_${Math.random()}`,
                    category: category.trim(),
                    content: []
                };
                char.jokes.push(newItem);
                saveCharacters();
                renderJokesLibrary();
                setTimeout(() => {
                    const newTextarea = container.querySelector(`.joke-item[data-id="${newItem.id}"] textarea`);
                    if(newTextarea) newTextarea.focus();
                }, 100);
            }
        }
        if (event.target.id === 'save-all-jokes-btn') {
            const itemElements = container.querySelectorAll('.joke-item');
            itemElements.forEach(el => {
                const id = el.dataset.id;
                const newContent = el.querySelector('textarea').value.trim().split('\n').filter(line => line.trim() !== '');
                const itemInArray = char.jokes.find(j => j.id === id);
                if (itemInArray) {
                    itemInArray.content = newContent;
                }
            });

            char.jokes = char.jokes.filter(j => j.content.length > 0);
            saveCharacters();
            alert('笑话库已保存！');
            renderJokesScreen();
            showScreen('offlineFeature4');
        }
    });
}
