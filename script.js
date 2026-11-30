/**
 * KATEstageLASH Review System
 * 口コミ投稿システム JavaScript
 */

// =====================================================
// Configuration (config.jsから読み込み)
// =====================================================

const CONFIG = window.CONFIG || {
    GAS_URL: '',
    GOOGLE_REVIEW_URL: 'https://g.page/r/CawIWPvYFL2vEBM/review',
    SALON_NAME: 'KATEstageLASH 蒲田西口店',
    MAX_CHARS: 10000,  // 実質無制限（config.jsと同じ）
    MIN_CHARS: 30
};

// =====================================================
// State Management
// =====================================================

const state = {
    currentStep: 1,
    totalSteps: 4,
    ratings: {
        overall: 0,
        quality: 0,
        service: 0,
        atmosphere: 0,
        value: 0
    },
    selectedMenu: '',
    goodPoints: [],           // 良かったポイント（複数選択）
    comment: '',              // ひとこと感想（任意の自由記述。AIが口コミ例の中心にする）
    staffIssues: [],          // スタッフ対応の問題点
    returnPossibility: '',    // 再来店の可能性
    dissatisfaction: '',      // 不満点（自由記述）
    expectation: '',          // 期待していた内容
    improvement: '',          // 改善希望
    generatedReview: '',
    editedReview: '',
    isLowRating: false,       // 星2以下かどうか
    reviewLength: 'medium',   // 口コミ文字量（short/medium/long）
    writingStyle: 'auto',     // 口コミ文体（auto=おまかせ/polite/casual/emotional/objective/friendly/simple）
    generationSeq: 0,         // AI生成リクエストの通し番号（古い応答を捨てるため）
    pendingGenerationKey: '', // 生成中の入力内容
    lastGenerationKey: ''     // 最後に生成できたときの入力内容
};

// =====================================================
// DOM Elements
// =====================================================

const elements = {
    progressFill: document.getElementById('progressFill'),
    steps: document.querySelectorAll('.step'),
    stepSections: document.querySelectorAll('.step-section'),
    menuSelect: document.getElementById('menuSelect'),
    overallText: document.getElementById('overallText'),

    // Rating value displays
    qualityValue: document.getElementById('qualityValue'),
    serviceValue: document.getElementById('serviceValue'),
    atmosphereValue: document.getElementById('atmosphereValue'),
    valueValue: document.getElementById('valueValue'),

    // Step 1 buttons
    nextToStep2: document.getElementById('nextToStep2'),
    hotpepperReviewBtn: document.getElementById('hotpepperReviewBtn'),

    // Step 2 elements
    goodPointsSection: document.getElementById('goodPointsSection'),
    feedbackSection: document.getElementById('feedbackSection'),
    goodPointsButtons: document.getElementById('goodPointsButtons'),
    goodPointsButtonsLow: document.getElementById('goodPointsButtonsLow'),
    customerComment: document.getElementById('customerComment'),
    staffIssueButtons: document.getElementById('staffIssueButtons'),
    returnButtons: document.getElementById('returnButtons'),
    dissatisfactionText: document.getElementById('dissatisfactionText'),
    expectationText: document.getElementById('expectationText'),
    improvementText: document.getElementById('improvementText'),
    backToStep1FromStep2: document.getElementById('backToStep1FromStep2'),
    nextToStep3: document.getElementById('nextToStep3'),

    // Step 3 elements
    aiReviewSection: document.getElementById('aiReviewSection'),
    freeReviewSection: document.getElementById('freeReviewSection'),
    loadingContainer: document.getElementById('loadingContainer'),
    reviewEditor: document.getElementById('reviewEditor'),
    reviewText: document.getElementById('reviewText'),
    freeReviewText: document.getElementById('freeReviewText'),
    charCount: document.getElementById('charCount'),
    freeCharCount: document.getElementById('freeCharCount'),
    regenerateBtn: document.getElementById('regenerateBtn'),
    regenerateLabel: document.getElementById('regenerateLabel'),
    aiErrorMessage: document.getElementById('aiErrorMessage'),
    backToStep2: document.getElementById('backToStep2'),
    nextToStep4: document.getElementById('nextToStep4'),

    // Step 4 elements
    previewContent: document.getElementById('previewContent'),
    copyReviewBtn: document.getElementById('copyReviewBtn'),
    googleReviewBtn: document.getElementById('googleReviewBtn'),
    backToStep3: document.getElementById('backToStep3'),

    toast: document.getElementById('toast')
};

// =====================================================
// Rating Texts
// =====================================================

const ratingTexts = {
    1: '改善の余地があります',
    2: 'もう少し頑張ってほしいです',
    3: '普通でした',
    4: '満足しています',
    5: '大変満足しています'
};

// =====================================================
// Initialize
// =====================================================

document.addEventListener('DOMContentLoaded', () => {
    initializeStarRatings();
    initializeEventListeners();
    initializeSelectionButtons();
    initializeReviewLengthButtons();
    initializeWritingStyleButtons();
    initializeReviewLinks();
    updateProgress();
    // Initialize active states on load
    updateActiveInputStates();
});

/**
 * Initialize review platform links from config
 */
function initializeReviewLinks() {
    // Set Hotpepper URL from config
    if (elements.hotpepperReviewBtn && CONFIG.HOTPEPPER_REVIEW_URL) {
        elements.hotpepperReviewBtn.href = CONFIG.HOTPEPPER_REVIEW_URL;
    }

    // Set Google URL from config (if different from default)
    if (elements.googleReviewBtn && CONFIG.GOOGLE_REVIEW_URL) {
        elements.googleReviewBtn.href = CONFIG.GOOGLE_REVIEW_URL;
    }
}

// =====================================================
// Star Rating Functions
// =====================================================

function initializeStarRatings() {
    // Initialize Hero Rating (Overall)
    initializeHeroRating();

    // Initialize Rating List Items (Detailed Ratings)
    initializeRatingListItems();

    // Fallback for old-style star ratings (if any)
    const oldStarRatings = document.querySelectorAll('.star-rating:not(.star-rating-hero)');
    oldStarRatings.forEach(rating => {
        const stars = rating.querySelectorAll('.star');
        const category = rating.dataset.category;

        stars.forEach(star => {
            star.addEventListener('click', (e) => {
                e.preventDefault();
                const value = parseInt(star.dataset.value);
                setRating(category, value, rating);
            });
        });
    });
}

/**
 * Initialize Hero Rating (Overall Satisfaction)
 */
function initializeHeroRating() {
    const heroRating = document.querySelector('.star-rating-hero');
    if (!heroRating) return;

    const starBtns = heroRating.querySelectorAll('.star-btn');
    const category = heroRating.dataset.category;

    starBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            const value = parseInt(btn.dataset.value);
            setHeroRating(value, heroRating);
        });

        // Hover effects
        btn.addEventListener('mouseenter', () => {
            const value = parseInt(btn.dataset.value);
            highlightHeroStars(heroRating, value);
        });

        btn.addEventListener('mouseleave', () => {
            resetHeroHighlight(heroRating, state.ratings[category]);
        });
    });
}

/**
 * Set Hero Rating value
 */
function setHeroRating(value, container) {
    state.ratings.overall = value;
    state.isLowRating = value <= 2;

    const starBtns = container.querySelectorAll('.star-btn');
    starBtns.forEach((btn, index) => {
        const btnValue = parseInt(btn.dataset.value);
        btn.classList.remove('active', 'filled');

        if (btnValue === value) {
            btn.classList.add('active');
        } else if (btnValue < value) {
            btn.classList.add('filled');
        }

        btn.setAttribute('aria-checked', btnValue === value ? 'true' : 'false');
    });

    // Update feedback text
    if (elements.overallText) {
        elements.overallText.textContent = ratingTexts[value];
    }

    validateStep1();

    // Auto-scroll to next input
    setTimeout(() => {
        scrollToNextInput();
    }, 200);
}

/**
 * Highlight hero stars on hover
 */
function highlightHeroStars(container, value) {
    const starBtns = container.querySelectorAll('.star-btn');
    starBtns.forEach(btn => {
        const btnValue = parseInt(btn.dataset.value);
        if (btnValue <= value) {
            btn.style.opacity = '1';
            btn.style.transform = 'scale(1.02)';
        } else {
            btn.style.opacity = '0.6';
        }
    });
}

/**
 * Reset hero star highlight
 */
function resetHeroHighlight(container, currentValue) {
    const starBtns = container.querySelectorAll('.star-btn');
    starBtns.forEach(btn => {
        btn.style.opacity = '';
        btn.style.transform = '';
    });
}

/**
 * Initialize Rating List Items (Detailed Ratings with dots)
 */
function initializeRatingListItems() {
    const ratingItems = document.querySelectorAll('.rating-list-item');

    ratingItems.forEach(item => {
        const category = item.dataset.category;
        const dots = item.querySelectorAll('.rating-dot');

        dots.forEach(dot => {
            dot.addEventListener('click', (e) => {
                e.preventDefault();
                const value = parseInt(dot.dataset.value);
                setListItemRating(category, value, item);
            });

            // Hover effects
            dot.addEventListener('mouseenter', () => {
                const value = parseInt(dot.dataset.value);
                highlightDots(item, value);
            });

            dot.addEventListener('mouseleave', () => {
                resetDotHighlight(item, state.ratings[category]);
            });
        });
    });
}

/**
 * Set rating for list item
 */
function setListItemRating(category, value, container) {
    state.ratings[category] = value;

    const dots = container.querySelectorAll('.rating-dot');
    dots.forEach(dot => {
        const dotValue = parseInt(dot.dataset.value);
        dot.classList.remove('active', 'filled');

        if (dotValue === value) {
            dot.classList.add('active');
        } else if (dotValue < value) {
            dot.classList.add('filled');
        }
    });

    // Update value display
    const valueDisplay = document.getElementById(`${category}Value`);
    if (valueDisplay) {
        valueDisplay.textContent = value;
    }

    // Mark container as rated
    container.classList.add('rated');

    validateStep1();

    // Auto-scroll to next input
    setTimeout(() => {
        scrollToNextInput();
    }, 200);
}

/**
 * Scroll to the next input that needs to be filled
 */
function scrollToNextInput() {
    // Check rating order
    const ratingOrder = ['quality', 'service', 'atmosphere', 'value'];

    // If overall is not set, don't scroll (user is still on hero)
    if (state.ratings.overall === 0) return;

    // Find next unrated category
    for (const category of ratingOrder) {
        if (state.ratings[category] === 0) {
            const nextItem = document.querySelector(`.rating-list-item[data-category="${category}"]`);
            if (nextItem) {
                scrollToElement(nextItem, 120);
            }
            return;
        }
    }

    // All ratings set, scroll to menu if not selected
    if (state.selectedMenu === '') {
        const menuSection = document.querySelector('.menu-selection');
        if (menuSection) {
            scrollToElement(menuSection, 100);
        }
        return;
    }

    // Everything filled, scroll to next button
    const nextBtn = document.getElementById('nextToStep2');
    if (nextBtn) {
        scrollToElement(nextBtn, 150);
    }
}

/**
 * Highlight dots on hover
 */
function highlightDots(container, value) {
    const dots = container.querySelectorAll('.rating-dot');
    dots.forEach(dot => {
        const dotValue = parseInt(dot.dataset.value);
        if (dotValue <= value) {
            dot.style.borderColor = '#E8D48A';
            dot.style.background = 'rgba(201, 162, 39, 0.08)';
        }
    });
}

/**
 * Reset dot highlight
 */
function resetDotHighlight(container, currentValue) {
    const dots = container.querySelectorAll('.rating-dot');
    dots.forEach(dot => {
        const dotValue = parseInt(dot.dataset.value);
        if (!dot.classList.contains('active') && !dot.classList.contains('filled')) {
            dot.style.borderColor = '';
            dot.style.background = '';
        }
    });
}

function setRating(category, value, ratingContainer) {
    state.ratings[category] = value;

    const stars = ratingContainer.querySelectorAll('.star');
    stars.forEach((star, index) => {
        const isActive = index < value;
        star.classList.toggle('active', isActive);
        star.setAttribute('aria-checked', isActive ? 'true' : 'false');
    });

    // Update overall rating text
    if (category === 'overall') {
        elements.overallText.textContent = ratingTexts[value];
        state.isLowRating = value <= 2;

        // Auto-fill other ratings if not set
        Object.keys(state.ratings).forEach(key => {
            if (key !== 'overall' && state.ratings[key] === 0) {
                state.ratings[key] = value;
                const otherRating = document.querySelector(`[data-category="${key}"]`);
                if (otherRating) {
                    const otherStars = otherRating.querySelectorAll('.star');
                    otherStars.forEach((star, index) => {
                        const isActive = index < value;
                        star.classList.toggle('active', isActive);
                        star.setAttribute('aria-checked', isActive ? 'true' : 'false');
                    });
                }
            }
        });
    }

    validateStep1();
}

function highlightStars(container, value) {
    const stars = container.querySelectorAll('.star');
    stars.forEach((star, index) => {
        if (index < value) {
            star.classList.add('hover');
        } else {
            star.classList.remove('hover');
        }
    });
}

function resetStarHighlight(container, currentValue) {
    const stars = container.querySelectorAll('.star');
    stars.forEach(star => {
        star.classList.remove('hover');
    });
}

// =====================================================
// Selection Buttons
// =====================================================

function initializeSelectionButtons() {
    // 良かったポイント（星3以上）
    if (elements.goodPointsButtons) {
        elements.goodPointsButtons.querySelectorAll('.select-btn').forEach(btn => {
            btn.addEventListener('click', () => toggleSelection(btn, 'goodPoints'));
        });
    }

    // 良かったポイント（星2以下）
    if (elements.goodPointsButtonsLow) {
        elements.goodPointsButtonsLow.querySelectorAll('.select-btn').forEach(btn => {
            btn.addEventListener('click', () => toggleSelection(btn, 'goodPoints'));
        });
    }

    // スタッフ対応の問題
    if (elements.staffIssueButtons) {
        elements.staffIssueButtons.querySelectorAll('.select-btn').forEach(btn => {
            btn.addEventListener('click', () => toggleSelection(btn, 'staffIssues'));
        });
    }

    // 再来店の可能性（単一選択）
    if (elements.returnButtons) {
        elements.returnButtons.querySelectorAll('.select-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                // 単一選択: 他のボタンを解除
                elements.returnButtons.querySelectorAll('.select-btn').forEach(b => {
                    b.classList.remove('selected');
                });
                btn.classList.add('selected');
                state.returnPossibility = btn.dataset.value;
                validateStep2();
            });
        });
    }
}

function toggleSelection(btn, stateKey) {
    btn.classList.toggle('selected');
    const value = btn.dataset.value;

    if (btn.classList.contains('selected')) {
        if (!state[stateKey].includes(value)) {
            state[stateKey].push(value);
        }
    } else {
        state[stateKey] = state[stateKey].filter(v => v !== value);
    }

    validateStep2();
}

/**
 * Initialize review length buttons
 */
function initializeReviewLengthButtons() {
    const reviewLengthButtons = document.getElementById('reviewLengthButtons');
    if (!reviewLengthButtons) return;

    reviewLengthButtons.querySelectorAll('.length-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            // 単一選択: 他のボタンを解除
            reviewLengthButtons.querySelectorAll('.length-btn').forEach(b => {
                b.classList.remove('selected');
            });
            btn.classList.add('selected');
            state.reviewLength = btn.dataset.value;
        });
    });
}

/**
 * Initialize writing style buttons
 */
function initializeWritingStyleButtons() {
    const writingStyleButtons = document.getElementById('writingStyleButtons');
    if (!writingStyleButtons) return;

    writingStyleButtons.querySelectorAll('.style-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            // 単一選択: 他のボタンを解除
            writingStyleButtons.querySelectorAll('.style-btn').forEach(b => {
                b.classList.remove('selected');
            });
            btn.classList.add('selected');
            state.writingStyle = btn.dataset.value;
        });
    });
}

// =====================================================
// Event Listeners
// =====================================================

function initializeEventListeners() {
    // Menu selection
    elements.menuSelect.addEventListener('change', () => {
        state.selectedMenu = elements.menuSelect.value;
        validateStep1();
    });

    // Step 1 -> Step 2
    elements.nextToStep2.addEventListener('click', () => goToStep(2));

    // Step 2 navigation
    elements.backToStep1FromStep2.addEventListener('click', () => goToStep(1));
    elements.nextToStep3.addEventListener('click', () => goToStep(3));

    // Step 3 navigation
    elements.backToStep2.addEventListener('click', () => goToStep(2));
    elements.nextToStep4.addEventListener('click', () => goToStep(4));

    // Step 4 navigation
    elements.backToStep3.addEventListener('click', () => goToStep(3));

    // Review text editing (AI generated)
    elements.reviewText.addEventListener('input', () => {
        state.editedReview = elements.reviewText.value;
        updateCharCount();
        validateStep3();
    });

    // Free review text editing (low rating)
    if (elements.freeReviewText) {
        elements.freeReviewText.addEventListener('input', () => {
            state.editedReview = elements.freeReviewText.value;
            updateFreeCharCount();
            validateStep3();
        });
    }

    // ひとこと感想（任意）
    if (elements.customerComment) {
        elements.customerComment.addEventListener('input', () => {
            state.comment = elements.customerComment.value;
        });
    }

    // Feedback text inputs
    if (elements.dissatisfactionText) {
        elements.dissatisfactionText.addEventListener('input', () => {
            state.dissatisfaction = elements.dissatisfactionText.value;
            validateStep2();
        });
    }

    if (elements.expectationText) {
        elements.expectationText.addEventListener('input', () => {
            state.expectation = elements.expectationText.value;
        });
    }

    if (elements.improvementText) {
        elements.improvementText.addEventListener('input', () => {
            state.improvement = elements.improvementText.value;
        });
    }

    // Regenerate button
    elements.regenerateBtn.addEventListener('click', generateReview);

    // Copy button
    elements.copyReviewBtn.addEventListener('click', copyReviewToClipboard);

    // Google Review button - save data before redirect
    elements.googleReviewBtn.addEventListener('click', () => {
        saveToSpreadsheet();
    });

    // Hotpepper Review button - save data before redirect
    if (elements.hotpepperReviewBtn) {
        elements.hotpepperReviewBtn.addEventListener('click', () => {
            saveToSpreadsheet();
        });
    }
}

// =====================================================
// Step Navigation
// =====================================================

/**
 * Smooth scroll to element with offset
 */
function scrollToElement(element, offset = 20) {
    if (!element) return;

    const elementRect = element.getBoundingClientRect();
    const absoluteElementTop = elementRect.top + window.pageYOffset;
    const targetPosition = absoluteElementTop - offset;

    window.scrollTo({
        top: targetPosition,
        behavior: 'smooth'
    });
}

/**
 * Auto-scroll to next action area based on step
 */
function autoScrollForStep(step) {
    setTimeout(() => {
        if (step === 4) {
            // Step 4: Scroll to copy button area
            const copyBtn = document.getElementById('copyBtnContainer');
            if (copyBtn) {
                scrollToElement(copyBtn, 100);
            }
        } else {
            // Other steps: Scroll to section title
            const activeSection = document.querySelector('.step-section.active');
            if (activeSection) {
                const title = activeSection.querySelector('.section-title');
                scrollToElement(title || activeSection, 80);
            }
        }
    }, 100);
}

function goToStep(step) {
    state.currentStep = step;

    // Update sections
    elements.stepSections.forEach((section, index) => {
        if (index + 1 === step) {
            section.classList.add('active');
        } else {
            section.classList.remove('active');
        }
    });

    // Update progress
    updateProgress();

    // Step-specific actions
    if (step === 2) {
        setupStep2();
    } else if (step === 3) {
        setupStep3();
    } else if (step === 4) {
        updatePreview();
        // Add glow to copy button when entering step 4
        if (elements.copyReviewBtn) {
            elements.copyReviewBtn.classList.add('glow');
        }
    }

    // Auto-scroll to relevant content
    autoScrollForStep(step);
}

function setupStep2() {
    // 星の評価に応じてUIを切り替え
    if (state.isLowRating) {
        // 星2以下: フィードバックセクションを表示
        elements.goodPointsSection.style.display = 'none';
        elements.feedbackSection.style.display = 'block';
    } else {
        // 星3以上: 良かったポイント選択を表示
        elements.goodPointsSection.style.display = 'block';
        elements.feedbackSection.style.display = 'none';
    }

    validateStep2();
}

function setupStep3() {
    if (state.isLowRating) {
        // 星2以下: 自由記述のみ（AI生成なし）
        elements.aiReviewSection.style.display = 'none';
        elements.freeReviewSection.style.display = 'block';

        // 既存の入力があれば復元
        if (elements.freeReviewText && state.editedReview) {
            elements.freeReviewText.value = state.editedReview;
            updateFreeCharCount();
        }

        validateStep3();
    } else {
        // 星3以上: AI生成
        elements.aiReviewSection.style.display = 'block';
        elements.freeReviewSection.style.display = 'none';

        const generationKey = getGenerationKey();
        if (state.pendingGenerationKey === generationKey) {
            // 同じ内容で生成中なので、そのまま完了を待つ
            return;
        }
        if (state.generatedReview && state.lastGenerationKey === generationKey) {
            // 入力内容が前回と同じなら再生成しない（「戻る」で編集内容が消えないように）
            state.editedReview = elements.reviewText.value;
            updateCharCount();
            validateStep3();
            return;
        }
        generateReview();
    }
}

function updateProgress() {
    const progress = (state.currentStep / state.totalSteps) * 100;
    elements.progressFill.style.width = `${progress}%`;

    // Update progress bar ARIA
    const progressBar = elements.progressFill.parentElement;
    if (progressBar) {
        progressBar.setAttribute('aria-valuenow', Math.round(progress));
    }

    elements.steps.forEach((step, index) => {
        step.classList.remove('active', 'completed');
        if (index + 1 === state.currentStep) {
            step.classList.add('active');
        } else if (index + 1 < state.currentStep) {
            step.classList.add('completed');
        }
    });
}

// =====================================================
// Validation
// =====================================================

function validateStep1() {
    const allRatingsSet =
        state.ratings.overall > 0 &&
        state.ratings.quality > 0 &&
        state.ratings.service > 0 &&
        state.ratings.atmosphere > 0 &&
        state.ratings.value > 0;

    const isValid = allRatingsSet && state.selectedMenu !== '';
    elements.nextToStep2.disabled = !isValid;

    // Add/remove glow effect based on validity
    if (isValid) {
        elements.nextToStep2.classList.add('glow');
    } else {
        elements.nextToStep2.classList.remove('glow');
    }

    // Update active states to show next input
    updateActiveInputStates();
}

/**
 * Update active states to highlight where to input next
 */
function updateActiveInputStates() {
    const ratingHero = document.querySelector('.rating-hero');
    const ratingItems = document.querySelectorAll('.rating-list-item');
    const menuFormGroup = document.querySelector('.form-group');

    // Remove all active states first
    if (ratingHero) {
        ratingHero.classList.remove('active', 'completed');
    }
    ratingItems.forEach(item => item.classList.remove('active'));
    if (menuFormGroup) {
        menuFormGroup.classList.remove('active');
    }

    // Determine what to highlight next
    if (state.ratings.overall === 0) {
        // Overall rating not set - highlight hero
        if (ratingHero) {
            ratingHero.classList.add('active');
        }
    } else {
        // Overall is set - mark as completed
        if (ratingHero) {
            ratingHero.classList.add('completed');
        }

        // Check detailed ratings in order
        const ratingOrder = ['quality', 'service', 'atmosphere', 'value'];
        let nextRating = null;

        for (const category of ratingOrder) {
            if (state.ratings[category] === 0) {
                nextRating = category;
                break;
            }
        }

        if (nextRating) {
            // Highlight next rating item
            const nextItem = document.querySelector(`.rating-list-item[data-category="${nextRating}"]`);
            if (nextItem) {
                nextItem.classList.add('active');
            }
        } else if (state.selectedMenu === '') {
            // All ratings set, menu not selected
            if (menuFormGroup) {
                menuFormGroup.classList.add('active');
            }
        }
    }
}

function validateStep2() {
    let isValid = false;

    if (state.isLowRating) {
        // 星2以下: 不満点の記述が必須
        isValid = state.dissatisfaction.trim().length >= 10;
    } else {
        // 星3以上: 良かったポイントを1つ以上選択
        isValid = state.goodPoints.length > 0;
    }

    elements.nextToStep3.disabled = !isValid;

    // Add/remove glow effect based on validity
    if (isValid) {
        elements.nextToStep3.classList.add('glow');
    } else {
        elements.nextToStep3.classList.remove('glow');
    }
}

function validateStep3() {
    const text = state.editedReview.trim();
    const isValid = text.length >= CONFIG.MIN_CHARS && text.length <= CONFIG.MAX_CHARS;
    elements.nextToStep4.disabled = !isValid;

    // Add/remove glow effect based on validity
    if (isValid) {
        elements.nextToStep4.classList.add('glow');
    } else {
        elements.nextToStep4.classList.remove('glow');
    }
}

function updateCharCount() {
    const count = elements.reviewText.value.length;
    elements.charCount.textContent = count;

    if (count > CONFIG.MAX_CHARS) {
        elements.charCount.style.color = '#C62828';
    } else if (count < CONFIG.MIN_CHARS) {
        elements.charCount.style.color = '#F57C00';
    } else {
        elements.charCount.style.color = '#9E9E9E';
    }
}

function updateFreeCharCount() {
    if (!elements.freeReviewText || !elements.freeCharCount) return;

    const count = elements.freeReviewText.value.length;
    elements.freeCharCount.textContent = count;

    if (count > CONFIG.MAX_CHARS) {
        elements.freeCharCount.style.color = '#C62828';
    } else if (count < CONFIG.MIN_CHARS) {
        elements.freeCharCount.style.color = '#F57C00';
    } else {
        elements.freeCharCount.style.color = '#9E9E9E';
    }
}

// =====================================================
// Review Generation (GAS経由でAI生成 - JSONP方式)
// =====================================================

/**
 * 生成に使う入力内容をまとめたキー（同じ内容なら再生成しないために使う）
 */
function getGenerationKey() {
    return JSON.stringify([
        state.selectedMenu,
        state.ratings,
        state.goodPoints,
        state.comment.trim(),
        state.reviewLength,
        state.writingStyle
    ]);
}

async function generateReview() {
    const requestId = ++state.generationSeq;
    const generationKey = getGenerationKey();
    state.pendingGenerationKey = generationKey;

    // ローディング表示（生成中は投稿へ進めない）
    elements.loadingContainer.style.display = 'block';
    elements.reviewEditor.style.display = 'none';
    elements.regenerateBtn.style.display = 'none';
    elements.aiErrorMessage.style.display = 'none';
    elements.nextToStep4.disabled = true;
    elements.nextToStep4.classList.remove('glow');

    let review = null;
    try {
        if (!CONFIG.GAS_URL) {
            throw new Error('GAS_URL is not configured');
        }
        review = await generateReviewWithGAS();
    } catch (error) {
        console.error('Review generation error:', error);
    }

    // 待っている間に新しい生成が始まっていたら、この結果は使わない
    if (requestId !== state.generationSeq) return;
    state.pendingGenerationKey = '';

    if (review) {
        state.generatedReview = review;
        state.lastGenerationKey = generationKey;
        elements.reviewText.value = review;
        elements.regenerateLabel.textContent = '別の口コミ例を見る';
    } else {
        // 失敗時は定型文に差し替えず、再試行か手入力を案内する（入力済みの文章は残す）
        elements.aiErrorMessage.style.display = 'block';
        elements.regenerateLabel.textContent = 'もう一度作成する';
    }
    updateCharCount();

    elements.loadingContainer.style.display = 'none';
    elements.reviewEditor.style.display = 'block';
    elements.regenerateBtn.style.display = 'block';

    // 待っている間に星2以下（自由記述）へ切り替わっていたら、お客様が書いている文章は上書きしない
    // （生成結果は残しておき、同じ内容で星3以上に戻したときに使う）
    if (state.isLowRating) return;

    state.editedReview = elements.reviewText.value;
    validateStep3();
}

/**
 * GAS経由でAI口コミを生成（JSONP方式 - CORS回避）
 */
function generateReviewWithGAS() {
    return new Promise((resolve, reject) => {
        // タイムアウト設定（90秒）※AIが文章を考える時間を見込む
        const timeout = setTimeout(() => {
            cleanup();
            reject(new Error('Request timeout'));
        }, 90000);

        // コールバック関数名を生成
        const callbackName = 'gasCallback_' + Date.now();

        // クリーンアップ関数
        const cleanup = () => {
            clearTimeout(timeout);
            // タイムアウト後に応答が届いてもエラーにならないよう、空の関数に差し替える
            window[callbackName] = () => {};
            const script = document.getElementById(callbackName);
            if (script) {
                script.remove();
            }
        };

        // グローバルコールバック関数を設定
        window[callbackName] = (data) => {
            cleanup();
            console.log('GAS Response:', data);
            if (data && data.debug) {
                console.log('Debug info:', data.debug);
            }
            if (data && data.status === 'success' && data.review) {
                console.log('Review source:', data.source, data.model || '');
                resolve(data.review);
            } else {
                reject(new Error((data && data.message) || 'Invalid response from GAS'));
            }
        };

        // URLパラメータを構築（良かったポイント、ひとこと感想、文字量、文体を含める）
        const params = new URLSearchParams({
            callback: callbackName,
            action: 'generate',
            menu: state.selectedMenu,
            overall: state.ratings.overall,
            quality: state.ratings.quality,
            service: state.ratings.service,
            atmosphere: state.ratings.atmosphere,
            value: state.ratings.value,
            goodPoints: state.goodPoints.join(','),
            comment: state.comment.trim(),
            reviewLength: state.reviewLength,
            writingStyle: state.writingStyle
        });

        // scriptタグを作成してJSONPリクエスト
        const script = document.createElement('script');
        script.id = callbackName;
        script.src = CONFIG.GAS_URL + '?' + params.toString();
        script.onerror = () => {
            cleanup();
            reject(new Error('Script load failed'));
        };

        document.body.appendChild(script);
    });
}

// =====================================================
// Preview
// =====================================================

function updatePreview() {
    elements.previewContent.textContent = state.editedReview;
}

// =====================================================
// Copy to Clipboard
// =====================================================

async function copyReviewToClipboard() {
    try {
        await navigator.clipboard.writeText(state.editedReview);
        showToast('口コミをコピーしました');
        updateBadgesAfterCopy();
    } catch (error) {
        // Fallback for older browsers
        const textArea = document.createElement('textarea');
        textArea.value = state.editedReview;
        textArea.style.position = 'fixed';
        textArea.style.left = '-9999px';
        document.body.appendChild(textArea);
        textArea.select();

        try {
            document.execCommand('copy');
            showToast('口コミをコピーしました');
            updateBadgesAfterCopy();
        } catch (err) {
            showToast('コピーに失敗しました');
        }

        document.body.removeChild(textArea);
    }
}

/**
 * Update badges after copy button is clicked
 */
function updateBadgesAfterCopy() {
    // Mark copy badge as completed
    const copyBadge = document.getElementById('copyBadge');
    if (copyBadge) {
        copyBadge.textContent = 'コピー完了！';
        copyBadge.classList.add('completed');
    }

    // Remove glow from copy button
    elements.copyReviewBtn.classList.remove('glow');

    // Show Google badge and add glow to Google button
    const googleBadge = document.getElementById('googleBadge');
    if (googleBadge) {
        googleBadge.classList.remove('hidden');
    }

    // Add glow to Google button
    if (elements.googleReviewBtn) {
        elements.googleReviewBtn.classList.add('glow');
    }

    // Auto-scroll to Google section (primary)
    setTimeout(() => {
        const googleSection = document.querySelector('.review-platform-section.primary');
        if (googleSection) {
            scrollToElement(googleSection, 80);
        }
    }, 300);
}

// =====================================================
// Toast Notification
// =====================================================

function showToast(message) {
    const toastMessage = elements.toast.querySelector('.toast-message');
    toastMessage.textContent = message;

    elements.toast.classList.add('show');

    setTimeout(() => {
        elements.toast.classList.remove('show');
    }, 2500);
}

// =====================================================
// Spreadsheet Integration (no-cors mode)
// =====================================================

async function saveToSpreadsheet() {
    if (!CONFIG.GAS_URL) {
        console.log('GAS URL not configured');
        return;
    }

    const data = {
        timestamp: new Date().toISOString(),
        menu: state.selectedMenu,
        overallRating: state.ratings.overall,
        qualityRating: state.ratings.quality,
        serviceRating: state.ratings.service,
        atmosphereRating: state.ratings.atmosphere,
        valueRating: state.ratings.value,
        review: state.editedReview,
        goodPoints: state.goodPoints.join(', '),
        // 低評価の場合の追加情報
        isLowRating: state.isLowRating,
        dissatisfaction: state.dissatisfaction,
        expectation: state.expectation,
        improvement: state.improvement,
        staffIssues: state.staffIssues.join(', '),
        returnPossibility: state.returnPossibility
    };

    try {
        // no-corsモードで送信（レスポンスは読めないが、保存は機能する）
        await fetch(CONFIG.GAS_URL, {
            method: 'POST',
            mode: 'no-cors',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });

        console.log('Data sent to spreadsheet');
    } catch (error) {
        console.error('Failed to save to spreadsheet:', error);
    }
}
