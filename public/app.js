document.addEventListener('DOMContentLoaded', function() {
    const API_URL = '/photos';
    let currentPhoto = null;
    let locations = new Set();

    // 视图切换
    const navTabs = document.querySelectorAll('.nav-tab');
    const views = document.querySelectorAll('.view');

    navTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const viewName = tab.dataset.view;
            // 切换导航标签
            navTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');

            // 切换视图
            views.forEach(view => {
                view.classList.remove('active');
                if (view.id === viewName + '-view') {
                    view.classList.add('active');
                }
            });

            // 根据视图执行相应操作
            if (viewName === 'timeline') {
                loadPhotos();
            } else if (viewName === 'details' && currentPhoto) {
                showPhotoDetails(currentPhoto);
            }
        });
    });

    // 文件上传
    const fileInput = document.getElementById('file-input');
    const uploadArea = document.querySelector('.upload-area');
    const uploadProgress = document.getElementById('upload-progress');
    const progressFill = document.getElementById('progress-fill');
    const progressText = document.getElementById('progress-text');
    const statusList = document.getElementById('status-list');

    // 拖拽上传
    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.style.background = 'rgba(255, 255, 255, 0.98)';
    });

    uploadArea.addEventListener('dragleave', () => {
        uploadArea.style.background = 'rgba(255, 255, 255, 0.95)';
    });

    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.style.background = 'rgba(255, 255, 255, 0.95)';
        const files = Array.from(e.dataTransfer.files);
        uploadFiles(files);
    });

    // 点击上传
    uploadArea.addEventListener('click', () => {
        fileInput.click();
    });

    fileInput.addEventListener('change', (e) => {
        const files = Array.from(e.target.files);
        uploadFiles(files);
    });

    function uploadFiles(files) {
        files.forEach(file => {
            if (!file.type.startsWith('image/')) {
                addStatusItem(file.name, 'error', '不支持的文件格式');
                return;
            }

            const formData = new FormData();
            formData.append('photo', file);

            const statusItem = addStatusItem(file.name, 'processing', '上传中...');

            fetch('/upload', {
                method: 'POST',
                body: formData,
                headers: {
                    'X-Requested-With': 'XMLHttpRequest'
                }
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    statusItem.classList.remove('processing');
                    statusItem.classList.add('success');
                    statusItem.querySelector('.status-text p').textContent = '上传完成';

                    // 自动切换到时间轴视图
                    const timelineTab = document.querySelector('[data-view="timeline"]');
                    timelineTab.click();

                    // 更新地点筛选器
                    if (data.photo.exif && data.photo.exif.location) {
                        locations.add(data.photo.exif.location);
                        updateLocationFilter();
                    }
                } else {
                    statusItem.classList.remove('processing');
                    statusItem.classList.add('error');
                    statusItem.querySelector('.status-text p').textContent = data.error || '上传失败';
                }
            })
            .catch(error => {
                statusItem.classList.remove('processing');
                statusItem.classList.add('error');
                statusItem.querySelector('.status-text p').textContent = '上传失败';
                console.error('Upload error:', error);
            });
        });
    }

    function addStatusItem(filename, status, message) {
        const statusItem = document.createElement('div');
        statusItem.className = `status-item ${status}`;
        statusItem.dataset.photoId = Date.now().toString();

        const iconMap = {
            success: '✅',
            error: '❌',
            processing: '🔄'
        };

        statusItem.innerHTML = `
            <span class="status-icon">${iconMap[status]}</span>
            <div class="status-text">
                <h4>${filename}</h4>
                <p>${message}</p>
            </div>
        `;

        statusList.appendChild(statusItem);
        addAnalysisButton(statusItem, statusItem.dataset.photoId);
        return statusItem;
    }

    // 添加AI分析按钮
    function addAnalysisButton(statusItem, photoId) {
        const analysisBtn = document.createElement('button');
        analysisBtn.className = 'analysis-btn';
        analysisBtn.textContent = 'AI分析';
        analysisBtn.dataset.photoId = photoId;
        analysisBtn.addEventListener('click', () => {
            analyzePhoto(photoId);
        });
        statusItem.appendChild(analysisBtn);
    }

    function analyzePhoto(photoId) {
        const statusItem = document.querySelector(`.status-item[data-photo-id="${photoId}"]`);
        if (statusItem) {
            const analysisBtn = statusItem.querySelector('.analysis-btn');
            analysisBtn.textContent = '分析中...';
            analysisBtn.disabled = true;

            fetch(`/photo/${photoId}/analyze`, {
                method: 'POST'
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    analysisBtn.textContent = '分析完成';
                    analysisBtn.style.backgroundColor = '#4caf50';
                    setTimeout(() => {
                        analysisBtn.remove();
                    }, 2000);
                } else {
                    analysisBtn.textContent = '分析失败';
                    analysisBtn.style.backgroundColor = '#f44336';
                    setTimeout(() => {
                        analysisBtn.textContent = 'AI分析';
                        analysisBtn.disabled = false;
                    }, 2000);
                }
            })
            .catch(error => {
                analysisBtn.textContent = '分析失败';
                analysisBtn.style.backgroundColor = '#f44336';
                setTimeout(() => {
                    analysisBtn.textContent = 'AI分析';
                    analysisBtn.disabled = false;
                }, 2000);
                console.error('Analysis error:', error);
            });
        }
    }

    // 加载照片
    function loadPhotos() {
        fetch(API_URL)
            .then(response => response.json())
            .then(data => {
                renderPhotoGrid(data);
                updateLocationFilter(data);
            })
            .catch(error => {
                console.error('Error loading photos:', error);
            });
    }

    // 渲染照片网格
    function renderPhotoGrid(photos) {
        const photoGrid = document.getElementById('photo-grid');
        photoGrid.innerHTML = '';

        photos.forEach(photo => {
            const photoCard = document.createElement('div');
            photoCard.className = 'photo-card';
            photoCard.innerHTML = `
                <img src="/uploads/${photo.filename}" alt="${photo.filename}">
                <div class="photo-info">
                    <div class="photo-date">${formatDate(photo.uploadTime)}</div>
                    <div class="photo-location">${photo.exif.location || '未知地点'}</div>
                </div>
            `;

            photoCard.addEventListener('click', () => {
                currentPhoto = photo;
                showPhotoDetails(photo);
                document.querySelector('[data-view="details"]').click();
            });

            photoGrid.appendChild(photoCard);
        });
    }

    // 显示照片详情
    function showPhotoDetails(photo) {
        currentPhoto = photo;
        const detailImage = document.getElementById('detail-image');
        const photoTitle = document.getElementById('photo-title');
        const peopleAnalysis = document.getElementById('people-analysis');
        const sceneAnalysis = document.getElementById('scene-analysis');
        const historyAnalysis = document.getElementById('history-analysis');
        const userNotes = document.getElementById('user-notes');

        detailImage.src = `/uploads/${photo.filename}`;
        photoTitle.textContent = photo.filename;
        peopleAnalysis.textContent = photo.analysis.people || '分析结果';
        sceneAnalysis.textContent = photo.analysis.scene || '分析结果';
        historyAnalysis.textContent = photo.analysis.history || '分析结果';
        userNotes.value = photo.userNotes || '';
    }

    // 编辑分析结果
    document.getElementById('edit-people').addEventListener('click', () => {
        editAnalysis('people');
    });

    document.getElementById('edit-scene').addEventListener('click', () => {
        editAnalysis('scene');
    });

    document.getElementById('edit-history').addEventListener('click', () => {
        editAnalysis('history');
    });

    function editAnalysis(type) {
        const analysis = currentPhoto.analysis[type] || '';
        const newAnalysis = prompt(`编辑${type === 'people' ? '人物关系与情绪' : type === 'scene' ? '景物描述' : '地点历史文化'}`, analysis);
        if (newAnalysis !== null) {
            currentPhoto.analysis[type] = newAnalysis;
            savePhoto();
            showPhotoDetails(currentPhoto);
        }
    }

    // 保存用户备注
    document.getElementById('save-notes').addEventListener('click', () => {
        const userNotes = document.getElementById('user-notes').value;
        currentPhoto.userNotes = userNotes;
        savePhoto();
    });

    function savePhoto() {
        fetch(`/photo/${currentPhoto.id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                userNotes: currentPhoto.userNotes
            })
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                showNotification('保存成功');
            }
        })
        .catch(error => {
            console.error('Error saving photo:', error);
            showNotification('保存失败', 'error');
        });
    }

    // 更新地点筛选器
    function updateLocationFilter(photos) {
        const locationFilter = document.getElementById('location-filter');
        const currentOptions = Array.from(locationFilter.options).map(option => option.value);

        const newLocations = Array.from(locations);
        newLocations.sort();

        newLocations.forEach(location => {
            if (!currentOptions.includes(location)) {
                const option = document.createElement('option');
                option.value = location;
                option.textContent = location;
                locationFilter.appendChild(option);
            }
        });
    }

    // 格式化日期
    function formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('zh-CN', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    }

    // 显示通知
    function showNotification(message, type = 'success') {
        // 创建通知元素
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;

        // 添加到页面
        document.body.appendChild(notification);

        // 自动消失
        setTimeout(() => {
            notification.remove();
        }, 3000);
    }

    // 初始化
    loadPhotos();
});