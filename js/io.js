// 文件: js/io.js (全新重构)

function initializeImportExport() {
    // --- Key constants from other files ---
    const API_SETTINGS_KEY = 'ai_phone_api_settings';
    const CHARACTERS_KEY = 'ai_phone_characters';
    const BEAUTIFICATION_SETTINGS_KEY = 'bluecoze_beautification_settings';
    const REMINDER_DATA_KEY = 'bluecoze_reminder_app_data';

    // --- DOM Elements ---
    const exportAllBtn = document.getElementById('export-all-data-btn');
    const importAllBtn = document.getElementById('import-all-data-btn');
    const importFileInput = document.getElementById('import-file-input');

    const exportApiBtn = document.getElementById('export-api-btn');
    const importApiBtn = document.getElementById('import-api-btn');
    const exportBeautificationBtn = document.getElementById('export-beautification-btn');
    const importBeautificationBtn = document.getElementById('import-beautification-btn');
    const exportReminderBtn = document.getElementById('export-reminder-btn');
    const importReminderBtn = document.getElementById('import-reminder-btn');
    const exportOfflineBtn = document.getElementById('export-offline-btn');
    const importOfflineBtn = document.getElementById('import-offline-btn');

    const charSelect = document.getElementById('export-char-select');
    const exportCharacterBtn = document.getElementById('export-character-btn');
    const importCharacterBtn = document.getElementById('import-character-btn');

    // --- Helper Functions ---

    /**
     * Creates and triggers a download for a JSON object.
     * @param {object} data The object to download.
     * @param {string} filename The name of the file.
     */
    function downloadJSON(data, filename) {
        try {
            const jsonString = JSON.stringify(data, null, 2);
            const blob = new Blob([jsonString], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            
            const link = document.createElement('a');
            link.href = url;
            link.download = filename;
            
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            URL.revokeObjectURL(url);
        } catch (error) {
            console.error('Download failed:', error);
            alert(`导出文件创建失败: ${error.message}`);
        }
    }

    /**
     * Triggers the file input and sets a handler for the file read.
     * @param {Function} onFileRead The callback function to execute with the file content.
     */
    function triggerImport(onFileRead) {
        importFileInput.onchange = (event) => {
            const file = event.target.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const content = e.target.result;
                    const parsedData = JSON.parse(content);
                    onFileRead(parsedData);
                } catch (error) {
                    alert(`文件读取或解析失败: ${error.message}`);
                } finally {
                    importFileInput.value = ''; // Reset for next import
                }
            };
            reader.onerror = () => {
                alert('读取文件时出错。');
                importFileInput.value = '';
            };
            reader.readAsText(file);
        };
        importFileInput.click();
    }
    
    /**
     * Populates the character selection dropdown.
     */
    function populateCharSelect() {
        const characters = JSON.parse(localStorage.getItem(CHARACTERS_KEY) || '[]');
        charSelect.innerHTML = '<option value="all">所有角色</option>';
        characters.forEach(char => {
            const option = document.createElement('option');
            option.value = char.id;
            option.textContent = char.nickname || char.name || '未命名角色';
            charSelect.appendChild(option);
        });
    }


    // --- Full Backup ---
    exportAllBtn.addEventListener('click', () => {
        const allData = {
            apiSettings: localStorage.getItem(API_SETTINGS_KEY),
            characters: localStorage.getItem(CHARACTERS_KEY),
            beautificationSettings: localStorage.getItem(BEAUTIFICATION_SETTINGS_KEY),
            reminderData: localStorage.getItem(REMINDER_DATA_KEY),
        };
        // Clean up null values
        for (const key in allData) {
            if (allData[key] === null) {
                delete allData[key];
            }
        }
        const timestamp = new Date().toISOString().slice(0, 10);
        downloadJSON(allData, `BlueCoze_Full_Backup_${timestamp}.json`);
        alert('全部数据已导出！');
    });

    importAllBtn.addEventListener('click', () => {
        triggerImport((parsedData) => {
            if (typeof parsedData.characters === 'undefined' && typeof parsedData.apiSettings === 'undefined') {
                alert('错误：这不是一个有效的全量备份文件。');
                return;
            }
            if (confirm('【高危操作】导入全量备份将覆盖当前所有数据，包括角色、聊天、API、美化和提醒事项。此操作不可撤销！确定要继续吗？')) {
                localStorage.clear(); // Clear everything for a clean slate
                if (parsedData.apiSettings) localStorage.setItem(API_SETTINGS_KEY, parsedData.apiSettings);
                if (parsedData.characters) localStorage.setItem(CHARACTERS_KEY, parsedData.characters);
                if (parsedData.beautificationSettings) localStorage.setItem(BEAUTIFICATION_SETTINGS_KEY, parsedData.beautificationSettings);
                if (parsedData.reminderData) localStorage.setItem(REMINDER_DATA_KEY, parsedData.reminderData);
                
                alert('全量备份导入成功！应用即将刷新。');
                window.location.reload();
            }
        });
    });

    // --- Modular Export ---
    exportApiBtn.addEventListener('click', () => {
        const data = localStorage.getItem(API_SETTINGS_KEY);
        if (!data) {
            alert('没有找到API设置数据可供导出。');
            return;
        }
        downloadJSON({ type: 'BlueCoze_API_Settings', data: JSON.parse(data) }, 'BlueCoze_API_Settings.json');
    });

    exportBeautificationBtn.addEventListener('click', () => {
        const data = localStorage.getItem(BEAUTIFICATION_SETTINGS_KEY);
        if (!data) {
            alert('没有找到屏幕美化数据可供导出。');
            return;
        }
        downloadJSON({ type: 'BlueCoze_Beautification', data: JSON.parse(data) }, 'BlueCoze_Beautification.json');
    });
    
    exportReminderBtn.addEventListener('click', () => {
        const data = localStorage.getItem(REMINDER_DATA_KEY);
        if (!data) {
            alert('没有找到Reminder App数据可供导出。');
            return;
        }
        downloadJSON({ type: 'BlueCoze_Reminder', data: JSON.parse(data) }, 'BlueCoze_Reminder_Data.json');
    });

    exportOfflineBtn.addEventListener('click', () => {
        const characters = JSON.parse(localStorage.getItem(CHARACTERS_KEY) || '[]');
        if (characters.length === 0) {
            alert('没有角色，无法导出Offline数据。');
            return;
        }
        const offlineData = characters.map(char => ({
            id: char.id,
            name: char.name, // For identification
            autoReplies: char.autoReplies || [],
            randomInfo: char.randomInfo || [],
            jokes: char.jokes || [],
            quotes: char.quotes || [],
        }));
        downloadJSON({ type: 'BlueCoze_Offline_All', data: offlineData }, 'BlueCoze_Offline_Data.json');
    });

    exportCharacterBtn.addEventListener('click', () => {
        const selectedId = charSelect.value;
        const allCharacters = JSON.parse(localStorage.getItem(CHARACTERS_KEY) || '[]');
        if (allCharacters.length === 0) {
            alert('没有角色可供导出。');
            return;
        }

        let dataToExport;
        let filename;
        if (selectedId === 'all') {
            dataToExport = allCharacters;
            filename = 'BlueCoze_All_Characters.json';
        } else {
            const selectedChar = allCharacters.find(c => c.id === selectedId);
            if (!selectedChar) {
                alert('未找到所选角色！');
                return;
            }
            dataToExport = [selectedChar]; // Always export as an array for consistent import logic
            const charName = selectedChar.nickname || selectedChar.name || "Unnamed";
            filename = `BlueCoze_Character_${charName.replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '_')}.json`;
        }
        downloadJSON({ type: 'BlueCoze_Characters', data: dataToExport }, filename);
    });

    // --- Modular Import ---
    const modularImportHandler = (parsedData) => {
        if (!parsedData.type || typeof parsedData.data === 'undefined') {
            alert('错误：这不是一个有效的模块化数据文件。请使用“导入全量备份”按钮尝试。');
            return;
        }

        let needsReload = false;
        switch (parsedData.type) {
            case 'BlueCoze_API_Settings':
                if (confirm('确定要导入API设置吗？这将覆盖您当前的API设置。')) {
                    localStorage.setItem(API_SETTINGS_KEY, JSON.stringify(parsedData.data));
                    alert('API设置导入成功！');
                    needsReload = true;
                }
                break;
            case 'BlueCoze_Beautification':
                if (confirm('确定要导入屏幕美化数据吗？这将覆盖您当前的美化设置。')) {
                    localStorage.setItem(BEAUTIFICATION_SETTINGS_KEY, JSON.stringify(parsedData.data));
                    alert('屏幕美化数据导入成功！');
                    needsReload = true;
                }
                break;
            case 'BlueCoze_Reminder':
                if (confirm('确定要导入Reminder App数据吗？这将覆盖当前所有提醒事项和分类。')) {
                    localStorage.setItem(REMINDER_DATA_KEY, JSON.stringify(parsedData.data));
                    alert('Reminder App数据导入成功！');
                    needsReload = true;
                }
                break;
            case 'BlueCoze_Offline_All':
                if (confirm('确定要导入Offline App数据吗？这将覆盖所有角色对应的离线数据（如自动回复、语录等）。')) {
                    let characters = JSON.parse(localStorage.getItem(CHARACTERS_KEY) || '[]');
                    const importedOfflineData = parsedData.data;
                    let updatedCount = 0;
                    
                    importedOfflineData.forEach(importedChar => {
                        const existingChar = characters.find(c => c.id === importedChar.id);
                        if (existingChar) {
                            existingChar.autoReplies = importedChar.autoReplies || [];
                            existingChar.randomInfo = importedChar.randomInfo || [];
                            existingChar.jokes = importedChar.jokes || [];
                            existingChar.quotes = importedChar.quotes || [];
                            updatedCount++;
                        }
                    });
                    
                    localStorage.setItem(CHARACTERS_KEY, JSON.stringify(characters));
                    alert(`Offline数据导入完成！共更新了 ${updatedCount} 个角色的数据。`);
                    needsReload = true;
                }
                break;
            case 'BlueCoze_Characters':
                if (confirm(`即将导入 ${parsedData.data.length} 个角色。确定要继续吗？`)) {
                    let existingChars = JSON.parse(localStorage.getItem(CHARACTERS_KEY) || '[]');
                    const importedChars = parsedData.data;
                    let addedCount = 0;
                    let overwrittenCount = 0;

                    importedChars.forEach(charToImport => {
                        if (!charToImport.id || !charToImport.name) {
                            console.warn("Skipping invalid character object from import file:", charToImport);
                            return;
                        }
                        const existingIndex = existingChars.findIndex(c => c.id === charToImport.id);
                        if (existingIndex !== -1) {
                            if (confirm(`角色 "${charToImport.name}" (ID: ${charToImport.id}) 已存在。要覆盖它吗？`)) {
                                existingChars[existingIndex] = charToImport;
                                overwrittenCount++;
                            }
                        } else {
                            existingChars.push(charToImport);
                            addedCount++;
                        }
                    });

                    localStorage.setItem(CHARACTERS_KEY, JSON.stringify(existingChars));
                    alert(`角色数据导入完成！\n新增: ${addedCount} 个\n覆盖: ${overwrittenCount} 个`);
                    needsReload = true;
                }
                break;
            default:
                alert(`无法识别的数据类型: "${parsedData.type}"`);
                break;
        }

        if (needsReload) {
            window.location.reload();
        }
    };
    
    // Assign generic import handler to all modular import buttons
    [importApiBtn, importBeautificationBtn, importReminderBtn, importOfflineBtn, importCharacterBtn].forEach(btn => {
        if (btn) btn.addEventListener('click', () => triggerImport(modularImportHandler));
    });


    // --- Initialization ---
    populateCharSelect();
}
