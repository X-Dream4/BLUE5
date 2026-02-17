// 文件: js/main.js
// 描述: 此文件已更新，使用全新的、更稳健的逻辑来处理离线聊天设置气泡的显示与隐藏。

function initializeNavigation() {
    document.body.addEventListener('click', (event) => {
        const target = event.target;
        const popover = document.getElementById('offline-settings-popover');
        
        // --- 【核心修改】处理设置气泡的显示/隐藏 ---
        // 1. 如果点击的是设置按钮，则切换气泡显示状态
        if (target.closest('#offline-chat-settings-btn')) {
            toggleOfflineSettingsPopover();
            return; // 事件处理完毕，防止触发其他逻辑
        }
        
        // 2. 如果气泡是可见的，并且点击位置不在气泡内部，则隐藏气泡
        if (popover && popover.classList.contains('show') && !popover.contains(target)) {
            hideOfflineSettingsPopover();
            // 注意：这里不 return，因为可能需要处理其他点击事件（如返回按钮）
        }
        
        // --- 原有的导航逻辑 ---
        const backBtn = target.closest('.back-btn');
        const generalBtn = target.closest('button');
        const hubBtn = target.closest('.hub-large-btn, .hub-center-btn');
        const appIcon = target.closest('.app-icon');
        const settingsOption = target.closest('.settings-list li');
        const actionBtn = target.closest('.action-btn');

        if (backBtn) {
            switch (backBtn.id) {
                case 'back-to-main-btn-from-settings': showScreen('main'); break;
                case 'chat-list-back-btn': applyChatStyles(null); showScreen('main'); break;
                case 'chat-interface-back-btn': activeCharacterId = null; applyChatStyles(null); showScreen('chatList'); break;
                case 'chat-settings-back-btn': applyChatStyles(activeCharacterId); showScreen('chatInterface'); break;
                case 'char-settings-back-btn': showScreen('chatInterface'); break;
                case 'user-settings-back-btn': showScreen('chatInterface'); break;
                case 'io-back-btn': showScreen('settings'); break;
                case 'memory-analysis-back-btn': showScreen('settings'); break;
                case 'beautification-back-btn': showScreen('settings'); break;
                case 'offline-char-list-back-btn': showScreen('main'); break;
                case 'offline-hub-back-btn': showScreen('offlineCharacterList'); break;
                case 'offline-feature-1-back-btn': showScreen('offlineCharacterHub'); break;
                case 'offline-feature-2-back-btn': showScreen('offlineCharacterHub'); break;
                case 'offline-feature-3-back-btn': showScreen('offlineCharacterHub'); break;
                case 'offline-feature-4-back-btn': showScreen('offlineCharacterHub'); break;
                case 'offline-chat-back-btn':
                    const char = characters.find(c => c.id === activeOfflineCharacterId);
                    if (char && char.offlineSettings.saveHistory && currentOfflineSessionHistory.length > 0) {
                        char.chatHistory.push(...currentOfflineSessionHistory);
                        saveCharacters();
                    }
                    currentOfflineSessionHistory = [];
                    applyOfflineStyles(null); // 清理离线样式
                    showScreen('offlineCharacterHub');
                    break;
                case 'auto-reply-editor-back-btn': showScreen('offlineFeature1'); break;
                case 'random-info-library-back-btn': showScreen('offlineFeature3'); break;
                case 'jokes-library-back-btn': showScreen('offlineFeature4'); break;
                case 'quotes-library-back-btn': showScreen('offlineFeature2'); break;
                case 'reminder-list-back-btn': showScreen('main'); break;
                case 'reminder-editor-back-btn': currentEditingItemId = null; renderReminderListScreen(); showScreen('reminderAppList'); break;
                case 'close-modal-btn': 
                    document.getElementById('modal-overlay').classList.add('hidden');
                    document.getElementById('api-settings-modal').classList.add('hidden');
                    break;
            }
            return;
        }

        if (generalBtn) {
            const btnId = generalBtn.id;
            const viewButtons = ['view-random-info-btn', 'view-jokes-btn', 'view-quotes-btn'];
            if (viewButtons.includes(btnId)) {
                if (confirm('真的要查看吗？')) {
                    switch(btnId) {
                        case 'view-random-info-btn': renderRandomInfoLibrary(); showScreen('offlineRandomInfoLibrary'); break;
                        case 'view-jokes-btn': renderJokesLibrary(); showScreen('offlineJokesLibrary'); break;
                        case 'view-quotes-btn': renderQuotesLibrary(); showScreen('offlineQuotesLibrary'); break;
                    }
                }
                return; 
            }
            
            switch(btnId) {
                case 'generate-random-info-btn': generateRandomInfoByAI(); break;
                case 'generate-jokes-btn': generateJokesByAI(); break;
                case 'generate-quotes-btn': generateQuotesByAI(); break;
            }
            return;
        }
        
        if (appIcon) {
            event.preventDefault();
            switch (appIcon.id) {
                case 'chat-app-icon': renderChatList(); showScreen('chatList'); break;
                case 'settings-app-icon': showScreen('settings'); break;
                case 'offline-app-icon': renderOfflineCharacterList(); showScreen('offlineCharacterList'); break;
                case 'reminder-app-icon': renderReminderListScreen(); showScreen('reminderAppList'); break;
            }
            return;
        }

        if (hubBtn) {
            switch (hubBtn.id) {
                case 'hub-btn-1': renderAutoReplyScreen(); showScreen('offlineFeature1'); break;
                case 'hub-btn-2': renderQuotesScreen(); showScreen('offlineFeature2'); break;
                case 'hub-btn-3': renderRandomInfoScreen(); showScreen('offlineFeature3'); break;
                case 'hub-btn-4': renderJokesScreen(); showScreen('offlineFeature4'); break;
                case 'hub-btn-5': renderOfflineChatScreen(); showScreen('offlineChat'); break;
            }
            return;
        }
        
        if(settingsOption) {
            switch(settingsOption.id) {
                case 'api-settings-option': 
                    document.getElementById('modal-overlay').classList.remove('hidden');
                    document.getElementById('api-settings-modal').classList.remove('hidden');
                    break;
                case 'io-option': showScreen('io'); break;
                case 'memory-analysis-option': renderMemoryAnalysisScreen(); showScreen('memoryAnalysis'); break;
                case 'beautification-option': renderBeautificationScreen(); showScreen('beautification'); break;
            }
            return;
        }

        if (actionBtn) {
             switch (actionBtn.id) {
                case 'new-character-btn': 
                    let newChar = { id: `char_${Date.now()}`, name: '新角色' };
                    newChar = initializeDataDefaults(newChar);
                    characters.push(newChar);
                    saveCharacters();
                    activeCharacterId = newChar.id;
                    renderCharacterSettings();
                    showScreen('character-settings');
                    break;
                case 'add-new-reminder-item-btn':
                    currentEditingItemId = null;
                    renderItemEditorScreen();
                    showScreen('reminderItemEditor');
                    break;
            }
            return;
        }
    });
}

// 应用初始化
document.addEventListener('DOMContentLoaded', () => {
    loadCharacters();
    initializeNavigation();
    initializeMainScreenFeatures();
    initializeApiSettings();
    initializeChatApp();
    initializeImportExport();
    initializeOfflineApp();
    initializeReminderApp();
    initializeBeautification();
    console.log("BlueCoze 应用已初始化，导航系统已统一。");
});
