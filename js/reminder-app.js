// 文件: js/reminder-app.js (真正的Reminder App代码)

const REMINDER_DATA_KEY = 'bluecoze_reminder_app_data';
let reminderData = {
    categories: ['世界观', '提示词', '聊天提示'],
    items: []
};
let currentEditingItemId = null;

function initializeReminderApp() {
    loadReminderData();
    // 所有事件绑定已移交至 main.js 和各自的渲染函数中
}

function loadReminderData() {
    const savedData = localStorage.getItem(REMINDER_DATA_KEY);
    if (savedData) {
        reminderData = JSON.parse(savedData);
        if (!reminderData.categories) reminderData.categories = ['世界观', '提示词' , '聊天提示'];
        if (!reminderData.items) reminderData.items = [];
    }
}

function saveReminderData() {
    localStorage.setItem(REMINDER_DATA_KEY, JSON.stringify(reminderData));
}

function renderReminderListScreen() {
    loadReminderData();
    const container = document.getElementById('reminder-list-container');
    container.innerHTML = '';

    if (reminderData.items.length === 0 && reminderData.categories.length === 0) {
        container.innerHTML = '<p class="empty-list-info">还没有任何条目，点击右上角“+”或下方按钮创建一个吧。</p>';
    }

    reminderData.categories.forEach(category => {
        const itemsInCategory = reminderData.items.filter(item => item.category === category);

        const categorySection = document.createElement('div');
        categorySection.className = 'reminder-category-section';

        const titleHtml = `
            <div class="reminder-category-title">
                <h3>${category}</h3>
                <button class="btn-icon delete-category-btn" data-category="${category}">×</button>
            </div>
        `;
        categorySection.innerHTML = titleHtml;

        const itemsGrid = document.createElement('div');
        itemsGrid.className = 'reminder-items-grid';

        if (itemsInCategory.length > 0) {
            itemsInCategory.forEach(item => {
                const itemEl = document.createElement('div');
                itemEl.className = 'reminder-item-card';
                itemEl.dataset.id = item.id;
                itemEl.innerHTML = `
                    <div class="item-name">${item.name}</div>
                    <div class="item-type-badge type-${item.type}">${item.type}</div>
                `;
                itemEl.addEventListener('click', () => {
                    currentEditingItemId = item.id;
                    renderItemEditorScreen();
                    showScreen('reminderItemEditor');
                });
                itemsGrid.appendChild(itemEl);
            });
        } else {
            itemsGrid.innerHTML = '<p class="no-items-in-category">此分类下暂无条目</p>';
        }

        categorySection.appendChild(itemsGrid);
        container.appendChild(categorySection);
    });
    
    bindReminderListEvents();
}

function bindReminderListEvents() {
    document.getElementById('add-new-reminder-category-btn').onclick = () => {
        const newCategory = prompt('请输入新的分类名称：');
        if (newCategory && newCategory.trim() && !reminderData.categories.includes(newCategory.trim())) {
            reminderData.categories.push(newCategory.trim());
            saveReminderData();
            renderReminderListScreen();
        } else if (newCategory) {
            alert('分类已存在或名称无效！');
        }
    };
    
    document.querySelectorAll('.delete-category-btn').forEach(btn => {
        btn.onclick = (e) => {
            e.stopPropagation();
            const categoryToDelete = e.target.dataset.category;
            if (confirm(`确定要删除分类“${categoryToDelete}”吗？该分类下的所有条目也会被一并删除！`)) {
                reminderData.categories = reminderData.categories.filter(c => c !== categoryToDelete);
                reminderData.items = reminderData.items.filter(i => i.category !== categoryToDelete);
                saveReminderData();
                renderReminderListScreen();
            }
        };
    });
}

function renderItemEditorScreen() {
    const isNew = currentEditingItemId === null;
    const item = isNew ? 
        { id: `rem_${Date.now()}`, name: '', type: 'worldview', category: reminderData.categories[0] || '', content: '' } :
        reminderData.items.find(i => i.id === currentEditingItemId);

    if (!item) {
        alert('找不到要编辑的条目！');
        showScreen('reminderAppList');
        return;
    }
    
    document.getElementById('reminder-editor-title').textContent = isNew ? '新建条目' : '编辑条目';

    const formContainer = document.getElementById('reminder-editor-form');
    const categoryOptions = reminderData.categories.map(c => `<option value="${c}" ${c === item.category ? 'selected' : ''}>${c}</option>`).join('');

    formContainer.innerHTML = `
        <div class="form-group">
            <label for="reminder-item-name">名称</label>
            <input type="text" id="reminder-item-name" value="${item.name}" placeholder="简短的、有代表性的名称">
        </div>
        <div class="form-group">
            <label for="reminder-item-category">分类</label>
            <select id="reminder-item-category">${categoryOptions}</select>
        </div>
        <div class="form-group">
            <label>类型</label>
            <div class="type-selector">
                <button type="button" class="type-btn ${item.type === 'worldview' ? 'active' : ''}" data-type="worldview">世界观</button>
                <button type="button" class="type-btn ${item.type === 'prompt' ? 'active' : ''}" data-type="prompt">提示词</button>
                <button type="button" class="type-btn ${item.type === 'chat_hint' ? 'active' : ''}" data-type="chat_hint">聊天提示</button>
            </div>
        </div>
        <div class="form-group">
            <label for="reminder-item-content">内容</label>
            <textarea id="reminder-item-content" placeholder="详细的设定、指令或提示内容">${item.content}</textarea>
        </div>
        <button id="save-reminder-item-btn" class="btn btn-save">保存</button>
        ${!isNew ? '<button type="button" id="delete-reminder-item-btn" class="btn btn-danger">删除此条目</button>' : ''}
    `;

    bindItemEditorEvents(item, isNew);
}

function bindItemEditorEvents(item, isNew) {
    const typeSelector = document.querySelector('.type-selector');
    typeSelector.addEventListener('click', e => {
        if (e.target.tagName === 'BUTTON') {
            typeSelector.querySelectorAll('.type-btn').forEach(btn => btn.classList.remove('active'));
            e.target.classList.add('active');
        }
    });

    document.getElementById('save-reminder-item-btn').onclick = () => {
        item.name = document.getElementById('reminder-item-name').value.trim();
        item.category = document.getElementById('reminder-item-category').value;
        item.type = typeSelector.querySelector('.type-btn.active').dataset.type;
        item.content = document.getElementById('reminder-item-content').value.trim();

        if (!item.name || !item.content) {
            alert('名称和内容不能为空！');
            return;
        }

        if (isNew) {
            reminderData.items.push(item);
        } else {
            const index = reminderData.items.findIndex(i => i.id === currentEditingItemId);
            if (index > -1) {
                reminderData.items[index] = item;
            }
        }
        saveReminderData();
        alert('保存成功！');
        currentEditingItemId = null;
        renderReminderListScreen();
        showScreen('reminderAppList');
    };

    const deleteBtn = document.getElementById('delete-reminder-item-btn');
    if (deleteBtn) {
        deleteBtn.onclick = () => {
            if (confirm(`确定要删除条目“${item.name}”吗？`)) {
                reminderData.items = reminderData.items.filter(i => i.id !== currentEditingItemId);
                saveReminderData();
                alert('删除成功！');
                currentEditingItemId = null;
                renderReminderListScreen();
                showScreen('reminderAppList');
            }
        };
    }
}
