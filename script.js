(function(){
    let sequence = [];
    let playerIndex = 0;
    let score = 0;
    let bestScore = localStorage.getItem("memoryBest") ? parseInt(localStorage.getItem("memoryBest")) : 0;
    let gameActive = false;
    let isShowingSequence = false;
    let allowInput = false;
    
    const sequenceDisplay = document.getElementById('sequenceDisplay');
    const statusMsg = document.getElementById('statusMsg');
    const scoreSpan = document.getElementById('scoreValue');
    const bestSpan = document.getElementById('bestScore');
    const startBtn = document.getElementById('startBtn');
    const resetBtn = document.getElementById('resetBtn');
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
            allowInput = true;
            statusMsg.innerText = "🎵 YOUR TURN! Repeat the sequence...";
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
        allowInput = false;
        playerIndex = 0;
        statusMsg.innerText = "🔮 WATCH THE SEQUENCE...";
        sequenceDisplay.innerText = "✨";
        const newNum = Math.floor(Math.random() * 4) + 1;
        sequence.push(newNum);
        setTimeout(() => {
            if(gameActive) showSequence(0);
        }, 400);
    }
    
    function gameOver() {
        gameActive = false;
        isShowingSequence = false;
        allowInput = false;
        statusMsg.innerText = `💀 GAME OVER! Final Score: ${score}. Press START to play again.`;
        sequenceDisplay.innerText = "💀";
        updateUI();
    }
    
    function handlePlayerInput(num) {
        if(!gameActive || isShowingSequence || !allowInput) return;
        if(playerIndex >= sequence.length) return;
        const expected = sequence[playerIndex];
        if(num === expected){
            playerIndex++;
            const btn = Array.from(numberBtns).find(b => parseInt(b.dataset.num) === num);
            if(btn){
                btn.style.transform = "scale(0.95)";
                setTimeout(() => btn.style.transform = "", 100);
            }
            if(playerIndex === sequence.length){
                score++;
                updateUI();
                statusMsg.innerText = `✅ CORRECT! Score: ${score} -> Next round!`;
                allowInput = false;
                setTimeout(() => {
                    if(gameActive) startRound();
                }, 1000);
            }
        } else {
            statusMsg.innerText = `❌ WRONG! You pressed ${num} but expected ${expected}. Game Over.`;
            gameOver();
        }
    }
    
    function resetGame() {
        gameActive = false;
        isShowingSequence = false;
        allowInput = false;
        sequence = [];
        score = 0;
        playerIndex = 0;
        updateUI();
        sequenceDisplay.innerText = "⚡ RESET";
        statusMsg.innerText = "Game reset. Press START to begin!";
    }
    
    function startGame() {
        resetGame();
        gameActive = true;
        score = 0;
        sequence = [];
        playerIndex = 0;
        updateUI();
        startRound();
    }
    
    numberBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const num = parseInt(btn.dataset.num);
            handlePlayerInput(num);
        });
    });
    
    startBtn.addEventListener('click', () => {
        if(gameActive && !isShowingSequence){
            startGame();
        } else {
            startGame();
        }
    });
    
    resetBtn.addEventListener('click', () => {
        resetGame();
    });
    
    updateUI();
    statusMsg.innerText = "⚡ Ready! Press START";
})();