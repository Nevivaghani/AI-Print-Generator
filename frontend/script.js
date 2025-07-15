class TShirtDesignGenerator {
    constructor() {
        this.apiEndpoint = 'http://localhost:8000/image/generate-image/';
        this.currentTheme = 'light';
        this.generatedImages = [];
        this.initializeElements();
        this.bindEvents();
        this.initializeTheme();
        this.showEmptyState();
    }

    initializeElements() {
        // Form elements
        this.form = document.getElementById('designForm');
        this.themeInput = document.getElementById('theme');
        this.promptInput = document.getElementById('prompt');
        this.userTextInput = document.getElementById('userText');
        this.generateBtn = document.getElementById('generateBtn');
        this.promptCounter = document.getElementById('promptCounter');
        
        // Theme suggestions
        this.themeSuggestions = document.getElementById('themeSuggestions');
        
        // Results elements
        this.resultsContent = document.querySelector('.results-content');
        this.loadingState = document.getElementById('loadingState');
        this.errorState = document.getElementById('errorState');
        this.successState = document.getElementById('successState');
        this.emptyState = document.getElementById('emptyState');
        this.imagesGrid = document.getElementById('imagesGrid');
        this.errorMessage = document.getElementById('errorMessage');
        this.retryBtn = document.getElementById('retryBtn');
        
        // Action buttons
        this.downloadAllBtn = document.getElementById('downloadAllBtn');
        this.shareBtn = document.getElementById('shareBtn');
        
        // Header elements
        this.themeToggle = document.getElementById('themeToggle');
        this.helpBtn = document.getElementById('helpBtn');
        
        // Modals
        this.helpModal = document.getElementById('helpModal');
        this.shareModal = document.getElementById('shareModal');
        this.closeHelpModal = document.getElementById('closeHelpModal');
        this.closeShareModal = document.getElementById('closeShareModal');
    }

    bindEvents() {
        // Form events
        this.form.addEventListener('submit', (e) => this.handleSubmit(e));
        this.retryBtn.addEventListener('click', () => this.handleRetry());
        
        // Input events
        this.promptInput.addEventListener('input', (e) => this.updateCharCounter(e));
        this.themeInput.addEventListener('input', (e) => this.handleThemeInput(e));
        
        // Theme suggestions
        this.themeSuggestions.addEventListener('click', (e) => {
            if (e.target.classList.contains('suggestion')) {
                this.themeInput.value = e.target.dataset.value;
                this.themeInput.focus();
            }
        });
        
        // Header events
        this.themeToggle.addEventListener('click', () => this.toggleTheme());
        this.helpBtn.addEventListener('click', () => this.showHelpModal());
        
        // Modal events
        this.closeHelpModal.addEventListener('click', () => this.hideHelpModal());
        this.closeShareModal.addEventListener('click', () => this.hideShareModal());
        
        // Action buttons
        this.downloadAllBtn.addEventListener('click', () => this.downloadAllImages());
        this.shareBtn.addEventListener('click', () => this.showShareModal());
        
        // Share options
        document.querySelectorAll('.share-option').forEach(option => {
            option.addEventListener('click', (e) => this.handleShare(e));
        });
        
        // Modal backdrop clicks
        this.helpModal.addEventListener('click', (e) => {
            if (e.target === this.helpModal) this.hideHelpModal();
        });
        this.shareModal.addEventListener('click', (e) => {
            if (e.target === this.shareModal) this.hideShareModal();
        });
        
        // Keyboard events
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.hideHelpModal();
                this.hideShareModal();
            }
        });
    }

    initializeTheme() {
        const savedTheme = localStorage.getItem('theme') || 'light';
        this.setTheme(savedTheme);
    }

    setTheme(theme) {
        this.currentTheme = theme;
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('theme', theme);
        
        const icon = this.themeToggle.querySelector('i');
        if (theme === 'dark') {
            icon.className = 'fas fa-sun';
        } else {
            icon.className = 'fas fa-moon';
        }
    }

    toggleTheme() {
        const newTheme = this.currentTheme === 'light' ? 'dark' : 'light';
        this.setTheme(newTheme);
    }

    updateCharCounter(event) {
        const length = event.target.value.length;
        this.promptCounter.textContent = length;
        
        if (length > 450) {
            this.promptCounter.style.color = 'var(--warning-color)';
        } else if (length > 400) {
            this.promptCounter.style.color = 'var(--text-secondary)';
        } else {
            this.promptCounter.style.color = 'var(--text-muted)';
        }
    }

    handleThemeInput(event) {
        const value = event.target.value.toLowerCase();
        const suggestions = this.themeSuggestions.querySelectorAll('.suggestion');
        
        suggestions.forEach(suggestion => {
            const suggestionValue = suggestion.dataset.value.toLowerCase();
            if (suggestionValue.includes(value) || value === '') {
                suggestion.style.display = 'inline-block';
            } else {
                suggestion.style.display = 'none';
            }
        });
    }

    async handleSubmit(e) {
        e.preventDefault();
        
        if (!this.validateForm()) {
            return;
        }

        this.showLoadingState();
        
        try {
            const formData = this.prepareFormData();
            const response = await this.callAPI(formData);
            
            if (response.images && response.images.length > 0) {
                this.generatedImages = response.images;
                this.displayImages(response.images);
                this.enableActionButtons();
            } else {
                throw new Error('No images received from the API');
            }
        } catch (error) {
            this.showErrorState(error.message);
            console.error('Error generating images:', error);
        }
    }

    validateForm() {
        const theme = this.themeInput.value.trim();
        const prompt = this.promptInput.value.trim();
        const userText = this.userTextInput.value.trim();

        if (!theme && !prompt && !userText) {
            this.showErrorState('Please provide at least one input (theme, concept, or text).');
            return false;
        }

        if (prompt.length > 500) {
            this.showErrorState('Design concept is too long. Please keep it under 500 characters.');
            return false;
        }

        return true;
    }

    prepareFormData() {
        const formData = new FormData();
        
        const theme = this.themeInput.value.trim();
        const prompt = this.promptInput.value.trim();
        const userText = this.userTextInput.value.trim();

        if (theme) formData.append('theme', theme);
        if (prompt) formData.append('prompt', prompt);
        if (userText) formData.append('user_text', userText);

        // Add style preferences
        const selectedStyles = Array.from(document.querySelectorAll('input[name="style"]:checked'))
            .map(checkbox => checkbox.value);
        
        if (selectedStyles.length > 0) {
            formData.append('styles', selectedStyles.join(','));
        }

        // Add remove background toggle
        const removeBgCheckbox = document.getElementById('removeBg');
        if (removeBgCheckbox && removeBgCheckbox.checked) {
            formData.append('remove_bg', 'true');
        }

        return formData;
    }

    async callAPI(formData) {
        const response = await fetch(this.apiEndpoint, {
            method: 'POST',
            body: formData
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.detail || `HTTP error! status: ${response.status}`);
        }

        return await response.json();
    }

    showLoadingState() {
        this.generateBtn.classList.add('loading');
        this.generateBtn.disabled = true;
        this.hideAllStates();
        this.loadingState.classList.add('show');
    }

    hideLoadingState() {
        this.generateBtn.classList.remove('loading');
        this.generateBtn.disabled = false;
        this.loadingState.classList.remove('show');
    }

    showErrorState(message) {
        this.hideLoadingState();
        this.hideAllStates();
        this.errorMessage.textContent = message;
        this.errorState.classList.add('show');
    }

    showEmptyState() {
        this.hideAllStates();
        this.emptyState.classList.add('show');
        this.disableActionButtons();
    }

    hideAllStates() {
        this.loadingState.classList.remove('show');
        this.errorState.classList.remove('show');
        this.successState.classList.remove('show');
        this.emptyState.classList.remove('show');
    }

    displayImages(images) {
        this.hideLoadingState();
        this.hideAllStates();
        
        this.imagesGrid.innerHTML = '';
        
        // Store both original and bg-removed images for toggling, for both front and back
        this.imageStates = images.map((imgObj, idx) => ({
            front: {
                original: imgObj.front,
                removedBg: null,
                showingRemoved: false,
            },
            back: {
                original: imgObj.back,
                removedBg: null,
                showingRemoved: false,
            },
            current: 'front', // 'front' or 'back'
        }));
        
        images.forEach((imgObj, index) => {
            const imageCard = this.createImageCard(imgObj, index + 1);
            this.imagesGrid.appendChild(imageCard);
        });
        
        this.successState.classList.add('show');

        // Modal logic
        this.setupImageModal();
    }

    setupImageModal() {
        // Modal elements
        const modal = document.getElementById('imageModal');
        const modalImg = document.getElementById('modalImage');
        const modalTitle = document.getElementById('modalTitle');
        const modalToggleDiv = document.getElementById('modalToggleDiv');
        const modalDownloadBtn = document.getElementById('modalDownloadBtn');
        const modalShareBtn = document.getElementById('modalShareBtn');
        const closeModalBtn = document.getElementById('closeImageModal');

        // Remove previous listeners
        closeModalBtn.onclick = null;
        modal.onclick = null;
        modalDownloadBtn.onclick = null;
        modalShareBtn.onclick = null;
        modalToggleDiv.innerHTML = '';

        // Add click listeners to images
        Array.from(this.imagesGrid.querySelectorAll('img')).forEach((img, idx) => {
            img.style.cursor = 'pointer';
            img.onclick = () => {
                this.openImageModal(idx);
            };
        });

        // Close modal on close button or background click
        closeModalBtn.onclick = () => modal.classList.remove('show');
        modal.onclick = (e) => {
            if (e.target === modal) modal.classList.remove('show');
        };
    }

    openImageModal(idx) {
        const modal = document.getElementById('imageModal');
        const modalImg = document.getElementById('modalImage');
        const modalTitle = document.getElementById('modalTitle');
        const modalToggleDiv = document.getElementById('modalToggleDiv');
        const modalDownloadBtn = document.getElementById('modalDownloadBtn');
        const modalShareBtn = document.getElementById('modalShareBtn');
        const state = this.imageStates[idx];
        let currentSide = state.current;
        const variantName = `Design Variant ${idx + 1}`;

        // Side toggle in modal
        modalTitle.innerHTML = '';
        const sideToggleDiv = document.createElement('div');
        sideToggleDiv.style.display = 'flex';
        sideToggleDiv.style.justifyContent = 'center';
        sideToggleDiv.style.alignItems = 'center';
        sideToggleDiv.style.gap = '10px';
        sideToggleDiv.style.marginBottom = '8px';
        const frontBtn = document.createElement('button');
        frontBtn.textContent = 'Front';
        frontBtn.className = 'image-action-btn';
        frontBtn.style.padding = '6px 18px';
        frontBtn.style.fontWeight = '600';
        frontBtn.style.background = 'var(--primary-color)';
        frontBtn.style.color = 'var(--text-inverse)';
        frontBtn.style.opacity = '1';
        frontBtn.disabled = true;
        const backBtn = document.createElement('button');
        backBtn.textContent = 'Back';
        backBtn.className = 'image-action-btn';
        backBtn.style.padding = '6px 18px';
        backBtn.style.fontWeight = '600';
        backBtn.style.background = 'var(--bg-tertiary)';
        backBtn.style.color = 'var(--text-primary)';
        backBtn.style.opacity = '0.7';
        sideToggleDiv.appendChild(frontBtn);
        sideToggleDiv.appendChild(backBtn);
        modalTitle.appendChild(document.createTextNode(variantName));
        modalTitle.appendChild(sideToggleDiv);

        // Set image
        modalImg.src = state.front.showingRemoved && state.front.removedBg ? state.front.removedBg : state.front.original;
        modalImg.alt = `${variantName} (Front)`;
        currentSide = 'front';

        // Side toggle logic
        frontBtn.onclick = () => {
            modalImg.src = state.front.showingRemoved && state.front.removedBg ? state.front.removedBg : state.front.original;
            modalImg.alt = `${variantName} (Front)`;
            currentSide = 'front';
            frontBtn.disabled = true;
            frontBtn.style.background = 'var(--primary-color)';
            frontBtn.style.color = 'var(--text-inverse)';
            frontBtn.style.opacity = '1';
            backBtn.disabled = false;
            backBtn.style.background = 'var(--bg-tertiary)';
            backBtn.style.color = 'var(--text-primary)';
            backBtn.style.opacity = '0.7';
            this.syncCardToggle(idx, state.front.showingRemoved, 'front');
        };
        backBtn.onclick = () => {
            modalImg.src = state.back.showingRemoved && state.back.removedBg ? state.back.removedBg : state.back.original;
            modalImg.alt = `${variantName} (Back)`;
            currentSide = 'back';
            backBtn.disabled = true;
            backBtn.style.background = 'var(--primary-color)';
            backBtn.style.color = 'var(--text-inverse)';
            backBtn.style.opacity = '1';
            frontBtn.disabled = false;
            frontBtn.style.background = 'var(--bg-tertiary)';
            frontBtn.style.color = 'var(--text-primary)';
            frontBtn.style.opacity = '0.7';
            this.syncCardToggle(idx, state.back.showingRemoved, 'back');
        };

        // Remove BG switch (sync with card)
        modalToggleDiv.innerHTML = '';
        const switchLabel = document.createElement('label');
        switchLabel.className = 'switch';
        const toggle = document.createElement('input');
        toggle.type = 'checkbox';
        toggle.checked = !!state[currentSide].showingRemoved;
        const slider = document.createElement('span');
        slider.className = 'slider';
        switchLabel.appendChild(toggle);
        switchLabel.appendChild(slider);
        const toggleText = document.createElement('span');
        toggleText.textContent = 'Remove BG';
        toggleText.style.cursor = 'pointer';
        toggleText.style.fontSize = '1rem';
        toggleText.style.marginLeft = '2px';
        modalToggleDiv.appendChild(switchLabel);
        modalToggleDiv.appendChild(toggleText);

        // Spinner overlay
        let spinner = modalImg.parentElement.querySelector('.spinner');
        if (!spinner) {
            spinner = document.createElement('div');
            spinner.className = 'spinner';
            spinner.style.display = 'none';
            spinner.style.position = 'absolute';
            spinner.style.top = '50%';
            spinner.style.left = '50%';
            spinner.style.transform = 'translate(-50%, -50%)';
            spinner.style.zIndex = '10';
            modalImg.parentElement.appendChild(spinner);
        }

        // Toggle logic
        toggle.onchange = async () => {
            const sideState = state[currentSide];
            if (toggle.checked) {
                if (sideState.removedBg) {
                    modalImg.src = sideState.removedBg;
                    sideState.showingRemoved = true;
                    this.syncCardToggle(idx, true, currentSide);
                    return;
                }
                spinner.style.display = 'block';
                modalImg.style.opacity = '0.5';
                try {
                    const response = await fetch('http://localhost:8000/image/remove-bg/', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ image: sideState.original })
                    });
                    if (!response.ok) throw new Error('Failed to remove background');
                    const data = await response.json();
                    sideState.removedBg = data.image;
                    modalImg.src = sideState.removedBg;
                    sideState.showingRemoved = true;
                    this.syncCardToggle(idx, true, currentSide);
                } catch (err) {
                    alert('Background removal failed.');
                    toggle.checked = false;
                } finally {
                    spinner.style.display = 'none';
                    modalImg.style.opacity = '1';
                }
            } else {
                modalImg.src = sideState.original;
                sideState.showingRemoved = false;
                this.syncCardToggle(idx, false, currentSide);
            }
        };

        // Download/share
        modalDownloadBtn.onclick = () => this.downloadImage(modalImg.src, idx + 1);
        modalShareBtn.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.showShareMenu(modalShareBtn, modalImg.src, idx);
        };

        // Show modal
        modal.classList.add('show');
    }

    syncCardToggle(idx, checked, side) {
        // Sync the card toggle with modal
        const cardToggle = document.getElementById(`removeBgToggle-${idx + 1}`);
        if (cardToggle) cardToggle.checked = checked;
        // Also update the card image
        const cardImg = document.getElementById(`img-${idx + 1}`);
        const state = this.imageStates[idx];
        if (cardImg) {
            const sideState = state[side || state.current];
            cardImg.src = checked && sideState.removedBg ? sideState.removedBg : sideState.original;
        }
        if (side) state[side].showingRemoved = checked;
        else state[state.current].showingRemoved = checked;
    }

    createImageCard(imgObj, index) {
        const card = document.createElement('div');
        card.className = 'image-card';
        card.style.position = 'relative';

        // State
        const state = this.imageStates[index - 1];
        let currentSide = state.current;

        // Image element
        const img = document.createElement('img');
        img.src = imgObj.front;
        img.alt = `Generated T-shirt design ${index} (Front)`;
        img.loading = 'lazy';
        img.id = `img-${index}`;

        // Side label and toggle
        const sideToggleDiv = document.createElement('div');
        sideToggleDiv.style.display = 'flex';
        sideToggleDiv.style.justifyContent = 'center';
        sideToggleDiv.style.alignItems = 'center';
        sideToggleDiv.style.margin = '8px 0 4px 0';
        sideToggleDiv.style.gap = '10px';

        const frontBtn = document.createElement('button');
        frontBtn.textContent = 'Front';
        frontBtn.className = 'image-action-btn';
        frontBtn.style.padding = '6px 18px';
        frontBtn.style.fontWeight = '600';
        frontBtn.style.background = 'var(--primary-color)';
        frontBtn.style.color = 'var(--text-inverse)';
        frontBtn.style.opacity = '1';
        frontBtn.disabled = true;

        const backBtn = document.createElement('button');
        backBtn.textContent = 'Back';
        backBtn.className = 'image-action-btn';
        backBtn.style.padding = '6px 18px';
        backBtn.style.fontWeight = '600';
        backBtn.style.background = 'var(--bg-tertiary)';
        backBtn.style.color = 'var(--text-primary)';
        backBtn.style.opacity = '0.7';

        sideToggleDiv.appendChild(frontBtn);
        sideToggleDiv.appendChild(backBtn);

        // Side toggle logic
        frontBtn.onclick = () => {
            img.src = state.front.showingRemoved && state.front.removedBg ? state.front.removedBg : state.front.original;
            img.alt = `Generated T-shirt design ${index} (Front)`;
            state.current = 'front';
            frontBtn.disabled = true;
            frontBtn.style.background = 'var(--primary-color)';
            frontBtn.style.color = 'var(--text-inverse)';
            frontBtn.style.opacity = '1';
            backBtn.disabled = false;
            backBtn.style.background = 'var(--bg-tertiary)';
            backBtn.style.color = 'var(--text-primary)';
            backBtn.style.opacity = '0.7';
            this.syncCardToggle(index - 1, state.front.showingRemoved, 'front');
        };
        backBtn.onclick = () => {
            img.src = state.back.showingRemoved && state.back.removedBg ? state.back.removedBg : state.back.original;
            img.alt = `Generated T-shirt design ${index} (Back)`;
            state.current = 'back';
            backBtn.disabled = true;
            backBtn.style.background = 'var(--primary-color)';
            backBtn.style.color = 'var(--text-inverse)';
            backBtn.style.opacity = '1';
            frontBtn.disabled = false;
            frontBtn.style.background = 'var(--bg-tertiary)';
            frontBtn.style.color = 'var(--text-primary)';
            frontBtn.style.opacity = '0.7';
            this.syncCardToggle(index - 1, state.back.showingRemoved, 'back');
        };

        // Loading spinner
        const spinner = document.createElement('div');
        spinner.className = 'spinner';
        spinner.style.display = 'none';
        spinner.style.position = 'absolute';
        spinner.style.top = '50%';
        spinner.style.left = '50%';
        spinner.style.transform = 'translate(-50%, -50%)';
        spinner.style.zIndex = '10';
        card.appendChild(spinner);

        // Title
        const title = document.createElement('h3');
        title.textContent = `Design Variant ${index}`;

        // Remove BG switch
        const toggleDiv = document.createElement('div');
        toggleDiv.style.display = 'flex';
        toggleDiv.style.justifyContent = 'center';
        toggleDiv.style.alignItems = 'center';
        toggleDiv.style.margin = '10px 0';
        toggleDiv.style.gap = '8px';

        // Switch markup
        const switchLabel = document.createElement('label');
        switchLabel.className = 'switch';
        const toggle = document.createElement('input');
        toggle.type = 'checkbox';
        toggle.id = `removeBgToggle-${index}`;
        const slider = document.createElement('span');
        slider.className = 'slider';
        switchLabel.appendChild(toggle);
        switchLabel.appendChild(slider);
        const toggleText = document.createElement('span');
        toggleText.textContent = 'Remove BG';
        toggleText.style.cursor = 'pointer';
        toggleText.style.fontSize = '1rem';
        toggleText.style.marginLeft = '2px';
        toggleDiv.appendChild(switchLabel);
        toggleDiv.appendChild(toggleText);

        // Actions
        const actions = document.createElement('div');
        actions.className = 'image-actions';

        const downloadBtn = document.createElement('button');
        downloadBtn.className = 'image-action-btn';
        downloadBtn.innerHTML = '<i class="fas fa-download"></i> Download';
        downloadBtn.addEventListener('click', () => this.downloadImage(img.src, index));

        const shareBtn = document.createElement('button');
        shareBtn.className = 'image-action-btn';
        shareBtn.innerHTML = '<i class="fas fa-share"></i> Share';
        shareBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.showShareMenu(shareBtn, img.src, index);
        });

        actions.appendChild(downloadBtn);
        actions.appendChild(shareBtn);

        card.appendChild(img);
        card.appendChild(sideToggleDiv);
        card.appendChild(title);
        card.appendChild(toggleDiv);
        card.appendChild(actions);

        // Toggle logic (per side)
        toggle.addEventListener('change', async (e) => {
            const side = state.current;
            const sideState = state[side];
            if (toggle.checked) {
                if (sideState.removedBg) {
                    img.src = sideState.removedBg;
                    sideState.showingRemoved = true;
                    return;
                }
                spinner.style.display = 'block';
                img.style.opacity = '0.5';
                try {
                    const response = await fetch('http://localhost:8000/remove-bg/', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ image: sideState.original })
                    });
                    if (!response.ok) {
                        throw new Error('Failed to remove background');
                    }
                    const data = await response.json();
                    sideState.removedBg = data.image;
                    img.src = sideState.removedBg;
                    sideState.showingRemoved = true;
                } catch (err) {
                    alert('Background removal failed.');
                    toggle.checked = false;
                } finally {
                    spinner.style.display = 'none';
                    img.style.opacity = '1';
                }
            } else {
                img.src = sideState.original;
                sideState.showingRemoved = false;
            }
        });
        return card;
    }

    showShareMenu(anchorBtn, imageUrl, index) {
        // Remove any existing menu
        document.querySelectorAll('.share-menu').forEach(menu => menu.remove());
        // Create menu
        const menu = document.createElement('div');
        menu.className = 'share-menu';
        // Email
        const emailBtn = document.createElement('button');
        emailBtn.className = 'share-menu-item';
        emailBtn.innerHTML = '<i class="fas fa-envelope"></i> Share via Email';
        emailBtn.onclick = () => {
            const subject = encodeURIComponent('Check out this T-shirt design!');
            const body = encodeURIComponent('Here is a T-shirt design I created!\n\n(Download the image and attach it to your email.)');
            window.open(`mailto:?subject=${subject}&body=${body}`);
            menu.remove();
        };
        // WhatsApp
        const waBtn = document.createElement('button');
        waBtn.className = 'share-menu-item';
        waBtn.innerHTML = '<i class="fab fa-whatsapp"></i> Share via WhatsApp';
        waBtn.onclick = () => {
            const text = encodeURIComponent('Check out this T-shirt design! ' + imageUrl);
            window.open(`https://wa.me/?text=${text}`);
            menu.remove();
        };
        // Copy URL
        const copyBtn = document.createElement('button');
        copyBtn.className = 'share-menu-item';
        copyBtn.innerHTML = '<i class="fas fa-link"></i> Copy Image URL';
        copyBtn.onclick = () => {
            navigator.clipboard.writeText(imageUrl).then(() => {
                this.showCopiedFeedback(anchorBtn);
            });
            menu.remove();
        };
        menu.appendChild(emailBtn);
        menu.appendChild(waBtn);
        menu.appendChild(copyBtn);
        // Position menu
        anchorBtn.parentElement.style.position = 'relative';
        anchorBtn.parentElement.appendChild(menu);
        // Close on click outside
        setTimeout(() => {
            document.addEventListener('click', function handler(e) {
                if (!menu.contains(e.target)) {
                    menu.remove();
                    document.removeEventListener('click', handler);
                }
            });
        }, 10);
    }

    showCopiedFeedback(anchorBtn) {
        const feedback = document.createElement('div');
        feedback.className = 'copied-feedback';
        feedback.textContent = 'Copied!';
        anchorBtn.parentElement.appendChild(feedback);
        setTimeout(() => feedback.remove(), 1200);
    }

    downloadImage(imageData, index) {
        try {
            const link = document.createElement('a');
            link.href = imageData;
            link.download = `tshirt-design-${index}-${Date.now()}.png`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            this.showNotification('Image downloaded successfully!', 'success');
        } catch (error) {
            console.error('Error downloading image:', error);
            this.showNotification('Failed to download image. Please try right-clicking and saving manually.', 'error');
        }
    }

    downloadAllImages() {
        if (this.generatedImages.length === 0) return;
        
        this.generatedImages.forEach((imageData, index) => {
            setTimeout(() => {
                this.downloadImage(imageData, index + 1);
            }, index * 100);
        });
        
        this.showNotification(`Downloading ${this.generatedImages.length} images...`, 'info');
    }

    shareImage(imageData, index) {
        if (navigator.share) {
            navigator.share({
                title: `T-Shirt Design ${index}`,
                text: 'Check out this AI-generated T-shirt design!',
                url: imageData
            }).catch(console.error);
        } else {
            this.showShareModal();
        }
    }

    enableActionButtons() {
        this.downloadAllBtn.disabled = false;
        this.shareBtn.disabled = false;
    }

    disableActionButtons() {
        this.downloadAllBtn.disabled = true;
        this.shareBtn.disabled = true;
    }

    handleRetry() {
        this.hideAllStates();
        this.handleSubmit({ preventDefault: () => {} });
    }

    showHelpModal() {
        this.helpModal.classList.add('show');
        document.body.style.overflow = 'hidden';
    }

    hideHelpModal() {
        this.helpModal.classList.remove('show');
        document.body.style.overflow = '';
    }

    showShareModal() {
        this.shareModal.classList.add('show');
        document.body.style.overflow = 'hidden';
    }

    hideShareModal() {
        this.shareModal.classList.remove('show');
        document.body.style.overflow = '';
    }

    handleShare(event) {
        const platform = event.currentTarget.dataset.platform;
        const url = encodeURIComponent(window.location.href);
        const text = encodeURIComponent('Check out these AI-generated T-shirt designs!');
        
        let shareUrl = '';
        
        switch (platform) {
            case 'twitter':
                shareUrl = `https://twitter.com/intent/tweet?text=${text}&url=${url}`;
                break;
            case 'facebook':
                shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${url}`;
                break;
            case 'instagram':
                // Instagram doesn't support direct sharing via URL
                this.showNotification('Instagram sharing requires manual upload', 'info');
                return;
            case 'pinterest':
                shareUrl = `https://pinterest.com/pin/create/button/?url=${url}&description=${text}`;
                break;
        }
        
        if (shareUrl) {
            window.open(shareUrl, '_blank', 'width=600,height=400');
        }
        
        this.hideShareModal();
    }

    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <i class="fas fa-${this.getNotificationIcon(type)}"></i>
            <span>${message}</span>
            <button class="notification-close">
                <i class="fas fa-times"></i>
            </button>
        `;
        
        // Add styles
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: var(--bg-primary);
            border: 1px solid var(--border-color);
            border-radius: var(--radius-md);
            padding: var(--spacing-md);
            box-shadow: var(--shadow-lg);
            z-index: 10000;
            display: flex;
            align-items: center;
            gap: var(--spacing-sm);
            max-width: 300px;
            animation: slideIn 0.3s ease;
        `;
        
        // Add notification styles
        const style = document.createElement('style');
        style.textContent = `
            @keyframes slideIn {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
            .notification-success { border-left: 4px solid var(--success-color); }
            .notification-error { border-left: 4px solid var(--danger-color); }
            .notification-info { border-left: 4px solid var(--primary-color); }
            .notification-close {
                background: none;
                border: none;
                color: var(--text-secondary);
                cursor: pointer;
                padding: var(--spacing-xs);
                margin-left: auto;
            }
            .notification-close:hover {
                color: var(--text-primary);
            }
        `;
        document.head.appendChild(style);
        
        // Add to page
        document.body.appendChild(notification);
        
        // Close button functionality
        const closeBtn = notification.querySelector('.notification-close');
        closeBtn.addEventListener('click', () => {
            notification.remove();
        });
        
        // Auto remove after 5 seconds
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 5000);
    }

    getNotificationIcon(type) {
        switch (type) {
            case 'success': return 'check-circle';
            case 'error': return 'exclamation-triangle';
            case 'info': return 'info-circle';
            default: return 'info-circle';
        }
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new TShirtDesignGenerator();
});

// Add utility functions for enhanced user experience
document.addEventListener('DOMContentLoaded', () => {
    // Add enter key support for form submission
    const inputs = document.querySelectorAll('.form-input, .form-textarea');
    inputs.forEach(input => {
        input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                if (input.tagName === 'TEXTAREA') {
                    return; // Allow normal behavior for textarea
                }
                e.preventDefault();
                document.getElementById('generateBtn').click();
            }
        });
    });

    // Add form validation styling
    const formInputs = document.querySelectorAll('.form-input, .form-textarea');
    formInputs.forEach(input => {
        input.addEventListener('blur', () => {
            if (input.value.trim() === '') {
                input.style.borderColor = 'var(--border-color)';
            } else {
                input.style.borderColor = 'var(--success-color)';
            }
        });
    });

    // Add smooth scrolling for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
});

// Add error handling for network issues
window.addEventListener('online', () => {
    console.log('Connection restored');
    const app = document.querySelector('.app-container');
    if (app) {
        const notification = document.createElement('div');
        notification.textContent = 'Connection restored';
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            left: 50%;
            transform: translateX(-50%);
            background: var(--success-color);
            color: white;
            padding: var(--spacing-sm) var(--spacing-md);
            border-radius: var(--radius-md);
            z-index: 10000;
            animation: slideDown 0.3s ease;
        `;
        document.body.appendChild(notification);
        setTimeout(() => notification.remove(), 3000);
    }
});

window.addEventListener('offline', () => {
    console.log('Connection lost');
    const app = document.querySelector('.app-container');
    if (app) {
        const notification = document.createElement('div');
        notification.textContent = 'No internet connection. Please check your network.';
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            left: 50%;
            transform: translateX(-50%);
            background: var(--danger-color);
            color: white;
            padding: var(--spacing-sm) var(--spacing-md);
            border-radius: var(--radius-md);
            z-index: 10000;
            animation: slideDown 0.3s ease;
        `;
        document.body.appendChild(notification);
    }
});

// Add CSS for slideDown animation
const style = document.createElement('style');
style.textContent = `
    @keyframes slideDown {
        from { transform: translateX(-50%) translateY(-100%); opacity: 0; }
        to { transform: translateX(-50%) translateY(0); opacity: 1; }
    }
`;
document.head.appendChild(style);