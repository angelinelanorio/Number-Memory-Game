(function(){
    // ===== CONFIGURATION =====
    const DIFFICULTY_CONFIG = {
        easy:   { maxNum: 3,  startLength: 2, label: '🟢 EASY', desc: 'Numbers 1-3' },
        medium: { maxNum: 6,  startLength: 3, label: '🟡 MEDIUM', desc: 'Numbers 1-6' },
        hard:   { maxNum: 9,  startLength: 4, label: '🔴 HARD', desc: 'Numbers 1-9' }
    };
    
    let currentDifficulty = 'easy';
    let maxNumber = 3;
    let sequenceStartLength = 2;
    
    let sequence = [];
    let currentStep = 0;
    let score = 0;
    let bestScoreKey = 'memoryBest_easy';
    let bestScore = localStorage.getItem(bestScoreKey) ? parseInt(localStorage.getItem(bestScoreKey)) : 0;
    let gameActive = false;
    let isShowingSequence = false;
    let waitingForPlayer = false;
    let isGameOver = false;
    
    // Audio context for sounds
    let audioCtx = null;
    
    function initAudio() {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
    }
    
    function playSound(frequency, duration, type = 'sine', volume = 0.3) {
        try {
            initAudio();
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = type;
            osc.frequency.value = frequency;
            gain.gain.value = volume;
            gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start();
            osc.stop(audioCtx.currentTime + duration);
        } catch(e) { /* silent fail */ }
    }
    
    function playCorrectSound() {
        playSound(523.25, 0.15); // C5
        setTimeout(() => playSound(659.25, 0.15), 100); // E5
    }
    
    function playWrongSound() {
        playSound(200, 0.3, 'sawtooth', 0.2);
    }
    
    function playStartSound() {
        playSound(440, 0.1);
        setTimeout(() => playSound(554.37, 0.1), 100);
        setTimeout(() => playSound(659.25, 0.15), 200);
    }
    
    function playGameOverSound() {
        playSound(400, 0.2, 'sawtooth', 0.2);
        setTimeout(() => playSound(300, 0.2, 'sawtooth', 0.2), 150);
        setTimeout(() => playSound(200, 0.3, 'sawtooth', 0.2), 300);
    }
    
    function playHintSound() {
        playSound(880, 0.1, 'sine', 0.2);
    }
    
    const sequenceDisplay = document.getElementById('sequenceDisplay');
    const statusMsg = document.getElementById('statusMsg');
    const scoreSpan = document.getElementById('scoreValue');
    const bestSpan = document.getElementById('bestScore');
    const startBtn = document.getElementById('startBtn');
    const resetBtn = document.getElementById('resetBtn');
    const hintBtn = document.getElementById('hintBtn');
    const numberBtns = document.querySelectorAll('.num-btn');
    const difficultyInfo = document.getElementById('difficultyInfo');
    const diffBtns = document.querySelectorAll('.diff-btn');
    
    function updateBestScoreKey() {
        bestScoreKey = `memoryBest_${currentDifficulty}`;
        bestScore = localStorage.getItem(bestScoreKey) ? parseInt(localStorage.getItem(bestScoreKey)) : 0;
        bestSpan.innerText = bestScore;
    }
    
    function setDifficulty(diff) {
        currentDifficulty = diff;
        const config = DIFFICULTY_CONFIG[diff];
        maxNumber = config.maxNum;
        sequenceStartLength = config.startLength;
        
        updateBestScoreKey();
        
        // Update button visibility
        numberBtns.forEach(btn => {
            const num = parseInt(btn.dataset.num);
            if (num <= maxNumber) {
                btn.style.display = '';
            } else {
                btn.style.display = 'none';
            }
        });
        
        // Update difficulty info
        difficultyInfo.innerText = `${config.label}: ${config.desc}`;
        
        // Update active button
        diffBtns.forEach(b => b.classList.remove('active'));
        document.querySelector(`.diff-btn[data-diff="${diff}"]`).classList.add('active');
        
        // Reset game if not active
        if (!gameActive) {
            resetGame();
        }
    }
    
    function updateUI() {
        scoreSpan.innerText = score;
        if(score > bestScore){
            bestScore = score;
            bestSpan.innerText = bestScore;
            localStorage.setItem(bestScoreKey, bestScore);
        }
    }
    
    function flashNumber(num, callback) {
        const btn = Array.from(numberBtns).find(b => parseInt(b.dataset.num) === num);
        if(btn){
            btn.classList.add('highlight');
            playSound(440 + (num * 30), 0.1);
            setTimeout(() => btn.classList.remove('highlight'), 300);
        }
        sequenceDisplay.innerText = num;
        sequenceDisplay.style.transform = 'scale(1.1)';
        setTimeout(() => sequenceDisplay.style.transform = 'scale(1)', 200);
        setTimeout(() => {
            if(callback) callback();
        }, 350);
    }
    
    function showSequence(index) {
        if(!gameActive || index >= sequence.length){
            isShowingSequence = false;
            waitingForPlayer = true;
            currentStep = 0;
            statusMsg.innerText = "🎵 YOUR TURN! Select the numbers in order...";
            sequenceDisplay.innerText = "? ? ?";
            return;
        }
        const num = sequence[index];
        flashNumber(num, () => {
            setTimeout(() => {
                showSequence(index+1);
            }, 180);
        });
    }
    
    function startRound() {
        if(!gameActive || isGameOver) return;
        isShowingSequence = true;
        waitingForPlayer = false;
        currentStep = 0;
        statusMsg.innerText = "🔮 WATCH THE SEQUENCE...";
        sequenceDisplay.innerText = "✨";
        const newNum = Math.floor(Math.random() * maxNumber) + 1;
        sequence.push(newNum);
        setTimeout(() => {
            if(gameActive && !isGameOver) showSequence(0);
        }, 400);
    }
    
    function gameOver() {
        isGameOver = true;
        gameActive = false;
        isShowingSequence = false;
        waitingForPlayer = false;
        statusMsg.innerText = `💀 GAME OVER! Final Score: ${score}. Press START to play again.`;
        sequenceDisplay.innerText = "💀";
        playGameOverSound();
        updateUI();
        
        // Show all numbers for game over
        numberBtns.forEach(btn => btn.style.display = '');
        setTimeout(() => {
            if (!gameActive) {
                numberBtns.forEach(btn => {
                    const num = parseInt(btn.dataset.num);
                    if (num > maxNumber) btn.style.display = 'none';
                });
            }
        }, 100);
    }
    
    function useHint() {
        if(!gameActive || isShowingSequence || !waitingForPlayer || isGameOver) {
            statusMsg.innerText = "❌ Can't use hint now! Wait for your turn.";
            return;
        }
        if(score < 2) {
            statusMsg.innerText = "⚠️ Not enough points! Need at least 2 points for a hint.";
            return;
        }
        if(currentStep >= sequence.length) {
            statusMsg.innerText = "✅ You already completed this round!";
            return;
        }
        
        score -= 2;
        updateUI();
        playHintSound();
        
        const nextNum = sequence[currentStep];
        statusMsg.innerText = `💡 HINT: Next number is ${nextNum} (-2 points)`;
        sequenceDisplay.innerText = nextNum;
        
        const btn = Array.from(numberBtns).find(b => parseInt(b.dataset.num) === nextNum);
        if(btn) {
            btn.classList.add('highlight');
            setTimeout(() => btn.classList.remove('highlight'), 500);
        }
    }
    
    function handlePlayerInput(num) {
    if(!gameActive || isShowingSequence || !waitingForPlayer || isGameOver) return;
    if(currentStep >= sequence.length) return;
    
    sequenceDisplay.innerText = num;
    
    const clickedBtn = Array.from(numberBtns).find(b => parseInt(b.dataset.num) === num);
    const expected = sequence[currentStep];
    const seqBox = document.querySelector('.sequence-box');
    
    if(num === expected) {
        
        if(clickedBtn) {
            clickedBtn.classList.remove('highlight');
            clickedBtn.classList.add('correct-highlight');
            setTimeout(() => clickedBtn.classList.remove('correct-highlight'), 300);
        }
        
        // Green ang sequence display
        sequenceDisplay.style.color = '#22c55e';
        sequenceDisplay.style.textShadow = '0 0 10px rgba(34, 197, 94, 0.5)';
        
        // Green ang border ng box
        seqBox.style.borderColor = '#22c55e';
        seqBox.style.boxShadow = '0 0 20px rgba(34, 197, 94, 0.2)';
        
        setTimeout(() => {
            sequenceDisplay.style.color = '#38bdf8';
            sequenceDisplay.style.textShadow = '0 0 4px rgba(56, 189, 248, 0.5)';
            seqBox.style.borderColor = '#1e293b';
            seqBox.style.boxShadow = 'none';
        }, 300);
        
        playCorrectSound();
        statusMsg.innerText = `✅ Correct! (${currentStep + 1}/${sequence.length})`;
        currentStep++;
        
        if(currentStep === sequence.length) {
            score++;
            updateUI();
            statusMsg.innerText = `🎉 PERFECT! Score: ${score} -> Next round!`;
            sequenceDisplay.innerText = "🎉";
            sequenceDisplay.style.fontSize = "2rem";
            waitingForPlayer = false;
            
            setTimeout(() => {
                if(gameActive && !isGameOver) startRound();
                sequenceDisplay.style.fontSize = "";
            }, 1000);
        } else {
            setTimeout(() => {
                if(waitingForPlayer && gameActive && !isGameOver) {
                    sequenceDisplay.innerText = "? ? ?";
                }
            }, 500);
        }
    } else {

        if(clickedBtn) {
            clickedBtn.classList.remove('highlight');
            clickedBtn.classList.add('wrong-highlight');
            setTimeout(() => clickedBtn.classList.remove('wrong-highlight'), 400);
        }
        
        // Red ang sequence display
        sequenceDisplay.style.color = '#ef4444';
        sequenceDisplay.style.textShadow = '0 0 10px rgba(239, 68, 68, 0.5)';
        
        // Red ang border ng box
        seqBox.style.borderColor = '#ef4444';
        seqBox.style.boxShadow = '0 0 20px rgba(239, 68, 68, 0.2)';
        
        setTimeout(() => {
            seqBox.style.borderColor = '#1e293b';
            seqBox.style.boxShadow = 'none';
        }, 500);
        
        playWrongSound();
        statusMsg.innerText = `❌ WRONG! You pressed ${num} but expected ${expected}. Game Over.`;
        sequenceDisplay.innerText = `❌ ${num} ≠ ${expected}`;
        gameOver();
    }
}
    
    function resetGame() {
        isGameOver = false;
        gameActive = false;
        isShowingSequence = false;
        waitingForPlayer = false;
        sequence = [];
        score = 0;
        currentStep = 0;
        updateUI();
        sequenceDisplay.innerText = "⚡ RESET";
        sequenceDisplay.style.fontSize = "";
        statusMsg.innerText = "Game reset. Press START to begin!";
        
        // Reset number visibility
        numberBtns.forEach(btn => {
            const num = parseInt(btn.dataset.num);
            if (num <= maxNumber) {
                btn.style.display = '';
            } else {
                btn.style.display = 'none';
            }
        });
    }
    
    function startGame() {
        if(gameActive && !isGameOver) return;
        
        // Re-initialize if game over
        if (isGameOver) {
            resetGame();
        }
        
        gameActive = true;
        isGameOver = false;
        score = 0;
        sequence = [];
        currentStep = 0;
        updateUI();
        playStartSound();
        startRound();
    }
    
    // Event Listeners
    numberBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const num = parseInt(btn.dataset.num);
            handlePlayerInput(num);
        });
        
        btn.addEventListener('touchstart', (e) => {
            e.preventDefault();
            const num = parseInt(btn.dataset.num);
            handlePlayerInput(num);
        });
    });
    
    startBtn.addEventListener('click', startGame);
    resetBtn.addEventListener('click', resetGame);
    hintBtn.addEventListener('click', useHint);
    
    diffBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const diff = btn.dataset.diff;
            if (gameActive) {
                resetGame();
            }
            setDifficulty(diff);
        });
    });
    
    // Initialize
    setDifficulty('easy');
    statusMsg.innerText = "⚡ Ready! Press START";
})();