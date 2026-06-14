(function(){
    let sequence = [];
    let currentStep = 0;
    let score = 0;
    let bestScore = localStorage.getItem("memoryBest") ? parseInt(localStorage.getItem("memoryBest")) : 0;
    let gameActive = false;
    let isShowingSequence = false;
    let waitingForPlayer = false;
    
    const sequenceDisplay = document.getElementById('sequenceDisplay');
    const statusMsg = document.getElementById('statusMsg');
    const scoreSpan = document.getElementById('scoreValue');
    const bestSpan = document.getElementById('bestScore');
    const startBtn = document.getElementById('startBtn');
    const resetBtn = document.getElementById('resetBtn');
    const replayHintBtn = document.getElementById('replayHintBtn');
    const numberBtns = document.querySelectorAll('.num-btn');
    
    bestSpan.innerText = bestScore;
    
    function updateUI() {
        scoreSpan.innerText = score;
        if(score > bestScore){
            bestScore = score;
            bestSpan.innerText = bestScore;
            localStorage.setItem("memoryBest", bestScore);
        }
    }
    
    function flashNumber(num, callback) {
        const btn = Array.from(numberBtns).find(b => parseInt(b.dataset.num) === num);
        if(btn){
            btn.classList.add('highlight');
            setTimeout(() => btn.classList.remove('highlight'), 300);
        }
        sequenceDisplay.innerText = num;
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
        if(!gameActive) return;
        isShowingSequence = true;
        waitingForPlayer = false;
        currentStep = 0;
        statusMsg.innerText = "🔮 WATCH THE SEQUENCE...";
        sequenceDisplay.innerText = "✨";
        const newNum = Math.floor(Math.random() * 9) + 1;
        sequence.push(newNum);
        setTimeout(() => {
            if(gameActive) showSequence(0);
        }, 400);
    }
    
    function gameOver() {
        gameActive = false;
        isShowingSequence = false;
        waitingForPlayer = false;
        statusMsg.innerText = `💀 GAME OVER! Final Score: ${score}. Press START to play again.`;
        sequenceDisplay.innerText = "💀";
        updateUI();
    }
    
    function useHint() {
        if(!gameActive || isShowingSequence || !waitingForPlayer) {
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
        if(!gameActive || isShowingSequence || !waitingForPlayer) return;
        if(currentStep >= sequence.length) return;
        
        sequenceDisplay.innerText = num;
        
        const clickedBtn = Array.from(numberBtns).find(b => parseInt(b.dataset.num) === num);
        if(clickedBtn) {
            clickedBtn.classList.add('highlight');
            setTimeout(() => clickedBtn.classList.remove('highlight'), 200);
            clickedBtn.style.transform = "scale(0.9)";
            setTimeout(() => clickedBtn.style.transform = "", 150);
        }
        
        const expected = sequence[currentStep];
        
        if(num === expected) {
            statusMsg.innerText = `✅ Correct! (${currentStep + 1}/${sequence.length})`;
            currentStep++;
            
            if(currentStep === sequence.length) {
                score++;
                updateUI();
                statusMsg.innerText = `🎉 PERFECT! Score: ${score} -> Next round!`;
                sequenceDisplay.innerText = "WIN!";
                sequenceDisplay.style.fontSize = "2rem";
                waitingForPlayer = false;
                
                setTimeout(() => {
                    if(gameActive) startRound();
                    sequenceDisplay.style.fontSize = "";
                }, 1000);
            } else {
                setTimeout(() => {
                    if(waitingForPlayer && gameActive) {
                        sequenceDisplay.innerText = "? ? ?";
                    }
                }, 500);
            }
        } else {
            statusMsg.innerText = `❌ WRONG! You pressed ${num} but expected ${expected}. Game Over.`;
            sequenceDisplay.innerText = `❌ ${num} ≠ ${expected}`;
            gameOver();
        }
    }
    
    function resetGame() {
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
    }
    
    function startGame() {
        if(gameActive) return;
        resetGame();
        gameActive = true;
        score = 0;
        sequence = [];
        currentStep = 0;
        updateUI();
        startRound();
    }
    
    numberBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const num = parseInt(btn.dataset.num);
            handlePlayerInput(num);
        });
        
        // Touch feedback for tablets
        btn.addEventListener('touchstart', (e) => {
            e.preventDefault();
            const num = parseInt(btn.dataset.num);
            handlePlayerInput(num);
        });
    });
    
    startBtn.addEventListener('click', startGame);
    resetBtn.addEventListener('click', resetGame);
    replayHintBtn.addEventListener('click', useHint);
    
    updateUI();
    statusMsg.innerText = "⚡ Ready! Press START";
})();