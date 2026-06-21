(function() {
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');
    
    // ===== RESIZE CANVAS =====
    function resizeCanvas() {
        const container = canvas.parentElement;
        const containerWidth = container.clientWidth - 20;
        const containerHeight = container.clientHeight - 80;
        const size = Math.min(containerWidth, containerHeight, 580);
        
        canvas.width = size;
        canvas.height = size;
        canvas.style.width = size + 'px';
        canvas.style.height = size + 'px';
    }
    
    resizeCanvas();
    
    const GRID_SIZE = 15;
    const CELL_SIZE = canvas.width / GRID_SIZE;
    
    let snake = [{x: 7, y: 7}];
    let direction = {x: 1, y: 0};
    let nextDirection = {x: 1, y: 0};
    let normalFood = {x: 10, y: 7};
    let specialFood = null;
    let specialFoodTimer = null;
    let powerups = [];
    let powerupFoodTimer = null;
    let score = 0;
    let level = 1;
    let lives = 3;
    let maxLives = 3;
    let bestScore = localStorage.getItem('snakeBest') ? parseInt(localStorage.getItem('snakeBest')) : 0;
    let gameLoop = null;
    let isGameRunning = false;
    let isPaused = false;
    let isGameOver = false;
    
    let obstacles = [];
    let activePowerups = { speed: false, slow: false, shield: false };
    let powerupTimers = { speed: null, slow: null, shield: null };
    
    let baseSpeed = 200;
    let currentSpeed = baseSpeed;
    
    const specialFoodTypes = [
        { type: 'grape', emoji: '🍇', points: 2, color: '#a855f7' },
        { type: 'poison', emoji: '💀', points: -1, color: '#22c55e' },
        { type: 'shrink', emoji: '🐍', points: -2, color: '#f59e0b' }
    ];
    
    const levelThresholds = {
        1: { pointsNeeded: 0, description: "No walls - Slow" },
        2: { pointsNeeded: 3, description: "Few walls - Slow" },
        3: { pointsNeeded: 6, description: "Maze - Slow" },
        4: { pointsNeeded: 10, description: "More walls - Normal" },
        5: { pointsNeeded: 15, description: "Hard maze - Normal" },
        6: { pointsNeeded: 21, description: "Expert maze - Normal" },
        7: { pointsNeeded: 28, description: "Pro maze - Normal" },
        8: { pointsNeeded: 36, description: "Fast mode!" },
        9: { pointsNeeded: 45, description: "Fast + Hard maze" },
        10: { pointsNeeded: 55, description: "EXTREME MODE!" }
    };
    
    // DOM elements
    const scoreSpan = document.getElementById('score');
    const bestSpan = document.getElementById('bestScore');
    const levelNumSpan = document.getElementById('levelNum');
    const nextLevelScoreSpan = document.getElementById('nextLevelScore');
    const progressBar = document.getElementById('progressBar');
    const restartBtn = document.getElementById('restartBtn');
    const pauseBtn = document.getElementById('pauseBtn');
    const gameStatus = document.getElementById('gameStatus');
    const gameOverOverlay = document.getElementById('gameOverOverlay');
    const pauseOverlay = document.getElementById('pauseOverlay');
    const finalScoreSpan = document.getElementById('finalScore');
    const finalLevelSpan = document.getElementById('finalLevel');
    const livesSpan = document.getElementById('livesCount');
    
    const speedCard = document.getElementById('speedCard');
    const slowCard = document.getElementById('slowCard');
    const shieldCard = document.getElementById('shieldCard');
    const speedStatus = document.getElementById('speedStatus');
    const slowStatus = document.getElementById('slowStatus');
    const shieldStatus = document.getElementById('shieldStatus');
    
    bestSpan.innerText = bestScore;
    livesSpan.innerText = lives;
    
    function getNextLevelPoints() {
        if (level === 1) return 3;
        if (level === 2) return 6;
        if (level === 3) return 10;
        if (level === 4) return 15;
        if (level === 5) return 21;
        if (level === 6) return 28;
        if (level === 7) return 36;
        if (level === 8) return 45;
        if (level === 9) return 55;
        return 999;
    }
    
    function updateSpeedBasedOnLevel() {
        if (activePowerups.speed || activePowerups.slow) return;
        
        if (level >= 1 && level <= 3) {
            baseSpeed = 200;
            gameStatus.innerText = `Level ${level}: ${levelThresholds[level]?.description} 🐢 Slow Mode`;
        } 
        else if (level >= 4 && level <= 7) {
            baseSpeed = 150;
            gameStatus.innerText = `Level ${level}: ${levelThresholds[level]?.description} 🟢 Normal Mode`;
        } 
        else if (level >= 8) {
            baseSpeed = 100;
            gameStatus.innerText = `Level ${level}: ${levelThresholds[level]?.description} ⚡ Fast Mode!`;
        }
        
        currentSpeed = baseSpeed;
        if (isGameRunning && !isPaused) {
            clearInterval(gameLoop);
            gameLoop = setInterval(gameUpdate, currentSpeed);
        }
    }
    
    function generateSpecialFood() {
        if (specialFoodTimer) clearTimeout(specialFoodTimer);
        
        let newPos;
        let attempts = 0;
        do {
            newPos = randomPosition();
            attempts++;
            if (attempts > 100) break;
        } while (isOccupied(newPos.x, newPos.y, true, true) || 
                (normalFood.x === newPos.x && normalFood.y === newPos.y));
        
        const randomType = specialFoodTypes[Math.floor(Math.random() * specialFoodTypes.length)];
        specialFood = { ...newPos, ...randomType };
        
        specialFoodTimer = setTimeout(() => {
            if (specialFood) {
                specialFood = null;
                gameStatus.innerText = "⏰ Special food disappeared! (6 sec)";
                setTimeout(() => {
                    if (gameStatus.innerText.includes("disappeared")) 
                        gameStatus.innerText = `Level ${level}: ${levelThresholds[level]?.description}`;
                }, 1500);
                draw();
            }
        }, 6000);
    }
    
    function generateNormalPowerup() {
        if (powerups.length >= 2) return;
        
        if (powerupFoodTimer) clearTimeout(powerupFoodTimer);
        
        let newPos;
        do { 
            newPos = randomPosition(); 
        } while (isOccupied(newPos.x, newPos.y, true, true) || 
                (normalFood.x === newPos.x && normalFood.y === newPos.y) ||
                (specialFood && specialFood.x === newPos.x && specialFood.y === newPos.y));
        
        const types = ['speed', 'slow', 'shield'];
        const newPowerup = { ...newPos, type: types[Math.floor(Math.random() * 3)] };
        powerups.push(newPowerup);
        
        powerupFoodTimer = setTimeout(() => {
            if (powerups.length > 0) {
                powerups = [];
                gameStatus.innerText = "⏰ Power-up food disappeared! (6 sec)";
                setTimeout(() => {
                    if (gameStatus.innerText.includes("disappeared")) 
                        gameStatus.innerText = `Level ${level}: ${levelThresholds[level]?.description}`;
                }, 1500);
                draw();
            }
        }, 6000);
    }
    
    function updatePowerupUI() {
        if (activePowerups.speed) {
            speedCard.classList.add('active-speed');
            speedStatus.innerText = 'ACTIVE';
        } else {
            speedCard.classList.remove('active-speed');
            speedStatus.innerText = 'Inactive';
        }
        
        if (activePowerups.slow) {
            slowCard.classList.add('active-slow');
            slowStatus.innerText = 'ACTIVE';
        } else {
            slowCard.classList.remove('active-slow');
            slowStatus.innerText = 'Inactive';
        }
        
        if (activePowerups.shield) {
            shieldCard.classList.add('active-shield');
            shieldStatus.innerText = 'ACTIVE';
        } else {
            shieldCard.classList.remove('active-shield');
            shieldStatus.innerText = 'Inactive';
        }
    }
    
    function shrinkSnake() {
        if (snake.length > 3) {
            const removeCount = Math.floor(snake.length / 3);
            snake.splice(-removeCount);
            gameStatus.innerText = "🐍 Snake shrunk! 🐍";
            setTimeout(() => {
                if (gameStatus.innerText.includes("shrunk")) 
                    gameStatus.innerText = `Level ${level}: ${levelThresholds[level]?.description}`;
            }, 1500);
        } else {
            score -= 2;
            if (score < 0) score = 0;
            scoreSpan.innerText = score;
            gameStatus.innerText = "🐍 Too short! -2 points instead! 🐍";
            setTimeout(() => {
                if (gameStatus.innerText.includes("instead")) 
                    gameStatus.innerText = `Level ${level}: ${levelThresholds[level]?.description}`;
            }, 1500);
        }
    }
    
    function poisonLife() {
        lives--;
        livesSpan.innerText = lives;
        gameStatus.innerText = "💀 Poison! Lost a life! 💀";
        if (lives <= 0) {
            gameOver();
        }
        setTimeout(() => {
            if (gameStatus.innerText.includes("Poison")) 
                gameStatus.innerText = `Level ${level}: ${levelThresholds[level]?.description}`;
        }, 1500);
    }
    
    function loadLevelConfig() {
        const nextLevelPoints = getNextLevelPoints();
        nextLevelScoreSpan.innerText = nextLevelPoints;
        
        const prevThreshold = level === 1 ? 0 : levelThresholds[level - 1]?.pointsNeeded || 0;
        const currentThreshold = levelThresholds[level]?.pointsNeeded || 20;
        const pointsInLevel = score - prevThreshold;
        const pointsNeededForLevel = currentThreshold - prevThreshold;
        const progressPercent = Math.min(100, (pointsInLevel / pointsNeededForLevel) * 100);
        progressBar.style.width = `${progressPercent}%`;
        
        updateSpeedBasedOnLevel();
        
        obstacles = [];
        
        switch(level) {
            case 1: break;
            case 2:
                obstacles = [
                    {x: 5, y: 5}, {x: 5, y: 6}, {x: 5, y: 7},
                    {x: 14, y: 14}, {x: 14, y: 15}, {x: 14, y: 16}
                ];
                break;
            case 3:
                for (let i = 0; i < 3; i++) {
                    obstacles.push({x: 8, y: 3 + i}, {x: 12, y: 3 + i});
                    obstacles.push({x: 3, y: 12 + i}, {x: 16, y: 12 + i});
                }
                for (let i = 0; i < 6; i++) {
                    obstacles.push({x: 6 + i, y: 10}, {x: 6 + i, y: 9});
                }
                obstacles.push({x: 10, y: 5}, {x: 10, y: 6}, {x: 10, y: 7});
                break;
            case 4:
                for (let i = 0; i < 5; i++) {
                    obstacles.push({x: 4, y: 4 + i}, {x: 15, y: 10 + i});
                    obstacles.push({x: 7 + i, y: 17});
                }
                for (let i = 0; i < 4; i++) {
                    obstacles.push({x: 8 + i, y: 8}, {x: 8 + i, y: 11});
                }
                break;
            case 5:
                for (let i = 0; i < 8; i++) {
                    obstacles.push({x: 5, y: 2 + i}, {x: 14, y: 10 + i});
                    obstacles.push({x: 2 + i, y: 5}, {x: 10 + i, y: 14});
                }
                break;
            case 6:
                for (let i = 0; i < 8; i++) {
                    obstacles.push({x: 4, y: 3 + i}, {x: 15, y: 8 + i});
                    obstacles.push({x: 3 + i, y: 4}, {x: 9 + i, y: 15});
                }
                for (let i = 0; i < 5; i++) {
                    obstacles.push({x: 7 + i, y: 7}, {x: 7 + i, y: 12});
                }
                break;
            case 7:
                for (let i = 0; i < 10; i++) {
                    obstacles.push({x: 3, y: 2 + i}, {x: 16, y: 8 + i});
                    obstacles.push({x: 1 + i, y: 6}, {x: 8 + i, y: 16});
                }
                for (let i = 0; i < 6; i++) {
                    obstacles.push({x: 6 + i, y: 5}, {x: 6 + i, y: 14});
                }
                break;
            case 8:
            case 9:
            case 10:
            default:
                for (let i = 0; i < 12; i++) {
                    obstacles.push({x: 2, y: 1 + i}, {x: 17, y: 5 + i});
                    obstacles.push({x: 0 + i, y: 3}, {x: 5 + i, y: 18});
                }
                for (let i = 0; i < 8; i++) {
                    obstacles.push({x: 4 + i, y: 4}, {x: 4 + i, y: 15});
                    obstacles.push({x: 8, y: 6 + i}, {x: 11, y: 6 + i});
                }
                break;
        }
    }
    
    function checkLevelUp() {
        let newLevel = level;
        if (level === 1 && score >= 3) newLevel = 2;
        else if (level === 2 && score >= 6) newLevel = 3;
        else if (level === 3 && score >= 10) newLevel = 4;
        else if (level === 4 && score >= 15) newLevel = 5;
        else if (level === 5 && score >= 21) newLevel = 6;
        else if (level === 6 && score >= 28) newLevel = 7;
        else if (level === 7 && score >= 36) newLevel = 8;
        else if (level === 8 && score >= 45) newLevel = 9;
        else if (level === 9 && score >= 55) newLevel = 10;
        
        if (newLevel !== level) {
            level = newLevel;
            levelNumSpan.innerText = level;
            loadLevelConfig();
            gameStatus.innerText = `✨ LEVEL UP! Now Level ${level} ✨`;
            setTimeout(() => {
                if (gameStatus.innerText.includes("LEVEL UP")) {
                    gameStatus.innerText = `Level ${level}: ${levelThresholds[level]?.description}`;
                }
            }, 2000);
            generateNormalFood();
        }
        updateProgressBar();
    }
    
    function updateProgressBar() {
        const nextPoints = getNextLevelPoints();
        nextLevelScoreSpan.innerText = nextPoints;
        const prevThreshold = level === 1 ? 0 : levelThresholds[level - 1]?.pointsNeeded || 0;
        const currentThreshold = levelThresholds[level]?.pointsNeeded || 20;
        const pointsInLevel = score - prevThreshold;
        const pointsNeededForLevel = currentThreshold - prevThreshold;
        const progressPercent = Math.min(100, Math.max(0, (pointsInLevel / pointsNeededForLevel) * 100));
        progressBar.style.width = `${progressPercent}%`;
    }
    
    function randomPosition() {
        return { x: Math.floor(Math.random() * GRID_SIZE), y: Math.floor(Math.random() * GRID_SIZE) };
    }
    
    function isOccupied(x, y, includeSnake = true, includeObstacles = true) {
        if (includeSnake && snake.some(segment => segment.x === x && segment.y === y)) return true;
        if (includeObstacles && obstacles.some(obs => obs.x === x && obs.y === y)) return true;
        return false;
    }
    
    function generateNormalFood() {
        let newPos;
        do {
            newPos = randomPosition();
        } while (isOccupied(newPos.x, newPos.y, true, true));
        normalFood = newPos;
    }
    
    function trySpawnSpecialFood() {
        if (specialFood) return;
        if (Math.random() < 0.3) {
            generateSpecialFood();
            gameStatus.innerText = "✨ Special food appeared! (6 sec) ✨";
            setTimeout(() => {
                if (gameStatus.innerText.includes("Special food appeared")) 
                    gameStatus.innerText = `Level ${level}: ${levelThresholds[level]?.description}`;
            }, 2000);
        }
    }
    
    function applyPowerup(type) {
        if (powerupTimers[type]) clearTimeout(powerupTimers[type]);
        
        if (type === 'speed') {
            activePowerups.speed = true;
            currentSpeed = baseSpeed / 1.8;
            if (gameLoop) { clearInterval(gameLoop); gameLoop = setInterval(gameUpdate, currentSpeed); }
            powerupTimers.speed = setTimeout(() => {
                activePowerups.speed = false;
                currentSpeed = baseSpeed;
                if (isGameRunning && !isPaused) { clearInterval(gameLoop); gameLoop = setInterval(gameUpdate, currentSpeed); }
                updatePowerupUI();
                gameStatus.innerText = "⚡ Speed boost ended!";
                setTimeout(() => {
                    if (gameStatus.innerText.includes("ended")) 
                        gameStatus.innerText = `Level ${level}: ${levelThresholds[level]?.description}`;
                }, 1500);
            }, 6000);
        } 
        else if (type === 'slow') {
            activePowerups.slow = true;
            currentSpeed = baseSpeed * 2.2;
            if (gameLoop) { clearInterval(gameLoop); gameLoop = setInterval(gameUpdate, currentSpeed); }
            powerupTimers.slow = setTimeout(() => {
                activePowerups.slow = false;
                currentSpeed = baseSpeed;
                if (isGameRunning && !isPaused) { clearInterval(gameLoop); gameLoop = setInterval(gameUpdate, currentSpeed); }
                updatePowerupUI();
                gameStatus.innerText = "🐢 Slow time ended!";
                setTimeout(() => {
                    if (gameStatus.innerText.includes("ended")) 
                        gameStatus.innerText = `Level ${level}: ${levelThresholds[level]?.description}`;
                }, 1500);
            }, 6000);
        }
        else if (type === 'shield') {
            activePowerups.shield = true;
            powerupTimers.shield = setTimeout(() => {
                activePowerups.shield = false;
                updatePowerupUI();
                gameStatus.innerText = "🛡️ Shield expired!";
                setTimeout(() => {
                    if (gameStatus.innerText.includes("expired")) 
                        gameStatus.innerText = `Level ${level}: ${levelThresholds[level]?.description}`;
                }, 1500);
            }, 6000);
        }
        updatePowerupUI();
    }
    
    function draw() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Grid
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 0.5;
        for (let i = 0; i <= GRID_SIZE; i++) {
            ctx.beginPath();
            ctx.moveTo(i * CELL_SIZE, 0);
            ctx.lineTo(i * CELL_SIZE, canvas.height);
            ctx.stroke();
            ctx.moveTo(0, i * CELL_SIZE);
            ctx.lineTo(canvas.width, i * CELL_SIZE);
            ctx.stroke();
        }
        
        // Obstacles
        obstacles.forEach(obs => {
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(obs.x * CELL_SIZE, obs.y * CELL_SIZE, CELL_SIZE - 1, CELL_SIZE - 1);
        });
        
        // Snake
        snake.forEach((segment, index) => {
            const gradient = ctx.createLinearGradient(segment.x * CELL_SIZE, segment.y * CELL_SIZE, (segment.x + 1) * CELL_SIZE, (segment.y + 1) * CELL_SIZE);
            if (index === 0) {
                gradient.addColorStop(0, '#22c55e');
                gradient.addColorStop(1, '#16a34a');
            } else {
                gradient.addColorStop(0, '#4ade80');
                gradient.addColorStop(1, '#22c55e');
            }
            ctx.fillStyle = gradient;
            ctx.fillRect(segment.x * CELL_SIZE, segment.y * CELL_SIZE, CELL_SIZE - 1, CELL_SIZE - 1);
            if (index === 0) {
                ctx.fillStyle = 'white';
                ctx.fillRect(segment.x * CELL_SIZE + CELL_SIZE - 6, segment.y * CELL_SIZE + 5, 3, 3);
                ctx.fillRect(segment.x * CELL_SIZE + CELL_SIZE - 6, segment.y * CELL_SIZE + CELL_SIZE - 8, 3, 3);
            }
        });
        
        // Normal Food
        ctx.shadowBlur = 8;
        ctx.shadowColor = '#ef4444';
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(normalFood.x * CELL_SIZE + CELL_SIZE/2, normalFood.y * CELL_SIZE + CELL_SIZE/2, CELL_SIZE/2 - 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'white';
        ctx.font = `${CELL_SIZE - 8}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🍎', normalFood.x * CELL_SIZE + CELL_SIZE/2, normalFood.y * CELL_SIZE + CELL_SIZE/2);
        
        // Special Food
        if (specialFood) {
            ctx.shadowBlur = 8;
            ctx.shadowColor = specialFood.color;
            ctx.fillStyle = specialFood.color;
            ctx.beginPath();
            ctx.arc(specialFood.x * CELL_SIZE + CELL_SIZE/2, specialFood.y * CELL_SIZE + CELL_SIZE/2, CELL_SIZE/2 - 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
            ctx.fillStyle = 'white';
            ctx.font = `${CELL_SIZE - 8}px Arial`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(specialFood.emoji, specialFood.x * CELL_SIZE + CELL_SIZE/2, specialFood.y * CELL_SIZE + CELL_SIZE/2);
        }
        
        // Powerups
        ctx.shadowBlur = 0;
        powerups.forEach(pu => {
            let color = pu.type === 'speed' ? '#f59e0b' : (pu.type === 'slow' ? '#22c55e' : '#3b82f6');
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(pu.x * CELL_SIZE + CELL_SIZE/2, pu.y * CELL_SIZE + CELL_SIZE/2, CELL_SIZE/2 - 3, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'white';
            ctx.font = `${CELL_SIZE - 6}px Arial`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            let emoji = pu.type === 'speed' ? '⚡' : (pu.type === 'slow' ? '🐢' : '🛡️');
            ctx.fillText(emoji, pu.x * CELL_SIZE + CELL_SIZE/2, pu.y * CELL_SIZE + CELL_SIZE/2);
        });
    }
    
    // ===== FIXED: GAME UPDATE WITH LIVES =====
    function gameUpdate() {
        if (!isGameRunning || isPaused || isGameOver) return;
        
        direction = {...nextDirection};
        
        const head = snake[0];
        const newHead = { x: head.x + direction.x, y: head.y + direction.y };
        
        // ===== CHECK WALL COLLISION =====
        if (newHead.x < 0 || newHead.x >= GRID_SIZE || newHead.y < 0 || newHead.y >= GRID_SIZE) {
            // Check if shield is active
            if (activePowerups.shield) {
                // Shield saves you!
                activePowerups.shield = false;
                updatePowerupUI();
                gameStatus.innerText = "🛡️ Shield saved you from wall!";
                setTimeout(() => {
                    if (gameStatus.innerText.includes("saved you")) 
                        gameStatus.innerText = `Level ${level}: ${levelThresholds[level]?.description}`;
                }, 1500);
                return;
            }
            
            // ===== LOSE A LIFE =====
            loseLife();
            return;
        }
        
        // ===== CHECK OBSTACLE COLLISION =====
        if (obstacles.some(obs => obs.x === newHead.x && obs.y === newHead.y)) {
            if (activePowerups.shield) {
                activePowerups.shield = false;
                updatePowerupUI();
                gameStatus.innerText = "🛡️ Shield blocked obstacle!";
                setTimeout(() => {
                    if (gameStatus.innerText.includes("blocked")) 
                        gameStatus.innerText = `Level ${level}: ${levelThresholds[level]?.description}`;
                }, 1500);
                return;
            }
            
            // ===== LOSE A LIFE =====
            loseLife();
            return;
        }
        
        // ===== CHECK SELF COLLISION =====
        if (snake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
            if (activePowerups.shield) {
                activePowerups.shield = false;
                updatePowerupUI();
                gameStatus.innerText = "🛡️ Shield saved you from yourself!";
                setTimeout(() => {
                    if (gameStatus.innerText.includes("saved you")) 
                        gameStatus.innerText = `Level ${level}: ${levelThresholds[level]?.description}`;
                }, 1500);
                return;
            }
            
            // ===== LOSE A LIFE =====
            loseLife();
            return;
        }
        
        // ===== MOVE SNAKE =====
        snake.unshift(newHead);
        
        let ateFood = false;
        
        // Check normal food
        if (newHead.x === normalFood.x && newHead.y === normalFood.y) {
            score += 1;
            scoreSpan.innerText = score;
            gameStatus.innerText = "🍎 +1 point!";
            generateNormalFood();
            ateFood = true;
            trySpawnSpecialFood();
            
            if (score > bestScore) {
                bestScore = score;
                bestSpan.innerText = bestScore;
                localStorage.setItem('snakeBest', bestScore);
            }
            checkLevelUp();
            if (Math.random() < 0.2) generateNormalPowerup();
        }
        
        // Check special food
        if (specialFood && newHead.x === specialFood.x && newHead.y === specialFood.y) {
            if (specialFood.type === 'grape') {
                score += specialFood.points;
                scoreSpan.innerText = score;
                gameStatus.innerText = `🍇 GRAPE! +${specialFood.points} points! 🍇`;
            }
            else if (specialFood.type === 'poison') {
                poisonLife();
            }
            else if (specialFood.type === 'shrink') {
                if (snake.length > 3) {
                    const removeCount = Math.floor(snake.length / 3);
                    snake.splice(-removeCount);
                    gameStatus.innerText = "🐍 Snake shrunk! 🐍";
                } else {
                    score -= 2;
                    if (score < 0) score = 0;
                    scoreSpan.innerText = score;
                    gameStatus.innerText = "🐍 Too short! -2 points instead! 🐍";
                }
            }
            
            if (score > bestScore) {
                bestScore = score;
                bestSpan.innerText = bestScore;
                localStorage.setItem('snakeBest', bestScore);
            }
            
            if (specialFoodTimer) clearTimeout(specialFoodTimer);
            specialFood = null;
            ateFood = true;
            checkLevelUp();
        }
        
        if (!ateFood) {
            snake.pop();
        }
        
        // Check powerups
        for (let i = 0; i < powerups.length; i++) {
            if (newHead.x === powerups[i].x && newHead.y === powerups[i].y) {
                applyPowerup(powerups[i].type);
                gameStatus.innerText = `✨ ${powerups[i].type.toUpperCase()} POWER-UP! (6 sec) ✨`;
                setTimeout(() => {
                    if (gameStatus.innerText.includes("POWER-UP")) 
                        gameStatus.innerText = `Level ${level}: ${levelThresholds[level]?.description}`;
                }, 1500);
                powerups.splice(i, 1);
                
                if (powerupFoodTimer) clearTimeout(powerupFoodTimer);
                break;
            }
        }
        
        draw();
    }
    
    // ===== NEW: LOSE LIFE FUNCTION =====
    function loseLife() {
        lives--;
        livesSpan.innerText = lives;
        gameStatus.innerText = `💥 Collision! ${lives} lives remaining 💥`;
        
        // Reset snake position
        snake = [{x: 7, y: 7}];
        direction = {x: 1, y: 0};
        nextDirection = {x: 1, y: 0};
        
        // Clear powerups
        if (specialFoodTimer) clearTimeout(specialFoodTimer);
        specialFood = null;
        if (powerupFoodTimer) clearTimeout(powerupFoodTimer);
        powerups = [];
        
        // Reset food position
        generateNormalFood();
        
        // Check if game over
        if (lives <= 0) {
            gameOver();
        } else {
            // Show message and continue
            setTimeout(() => {
                if (!isGameOver) {
                    gameStatus.innerText = `Level ${level}: ${levelThresholds[level]?.description}`;
                }
            }, 1500);
            draw();
        }
    }
    
    // ===== FIXED: GAME OVER =====
    function gameOver() {
        isGameRunning = false;
        isGameOver = true;
        if (gameLoop) clearInterval(gameLoop);
        if (specialFoodTimer) clearTimeout(specialFoodTimer);
        if (powerupFoodTimer) clearTimeout(powerupFoodTimer);
        finalScoreSpan.innerText = score;
        finalLevelSpan.innerText = level;
        gameOverOverlay.style.display = 'flex';
        gameStatus.innerText = `💀 GAME OVER! Score: ${score}. Reached Level ${level}`;
        draw();
    }
    
    window.restartGameFromOverlay = function() {
        restartGame();
    };
    
    // ===== FIXED: RESTART GAME =====
    function restartGame() {
        if (gameLoop) clearInterval(gameLoop);
        if (specialFoodTimer) clearTimeout(specialFoodTimer);
        if (powerupFoodTimer) clearTimeout(powerupFoodTimer);
        
        // Reset all powerup timers
        Object.keys(powerupTimers).forEach(key => {
            if (powerupTimers[key]) {
                clearTimeout(powerupTimers[key]);
                powerupTimers[key] = null;
            }
        });
        
        // Reset game state
        snake = [{x: 7, y: 7}];
        direction = {x: 1, y: 0};
        nextDirection = {x: 1, y: 0};
        score = 0;
        level = 1;
        lives = 3;  // <- RESET LIVES TO 3
        specialFood = null;
        powerups = [];
        isGameOver = false;
        
        // Reset powerups
        Object.keys(activePowerups).forEach(key => {
            activePowerups[key] = false;
        });
        updatePowerupUI();
        
        // Reset UI
        scoreSpan.innerText = score;
        levelNumSpan.innerText = level;
        livesSpan.innerText = lives;
        
        loadLevelConfig();
        generateNormalFood();
        isGameRunning = true;
        isPaused = false;
        pauseBtn.innerText = '⏸️ PAUSE';
        pauseOverlay.style.display = 'none';
        gameOverOverlay.style.display = 'none';
        gameStatus.innerText = "Level 1: No walls - Slow Mode";
        gameLoop = setInterval(gameUpdate, currentSpeed);
        draw();
    }
    
    function togglePause() {
        if (!isGameRunning) return;
        isPaused = !isPaused;
        if (isPaused) {
            pauseBtn.innerText = '▶️ START';
            pauseOverlay.style.display = 'flex';
            gameStatus.innerText = "⏸️ PAUSED";
        } else {
            pauseBtn.innerText = '⏸️ PAUSE';
            pauseOverlay.style.display = 'none';
            gameStatus.innerText = `Level ${level}: ${levelThresholds[level]?.description}`;
        }
        draw();
    }
    
    function handleKey(e) {
        const keysToPrevent = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'W', 's', 'S', 'a', 'A', 'd', 'D', ' '];
        if (keysToPrevent.includes(e.key)) { e.preventDefault(); }
        if (!isGameRunning || isPaused || isGameOver) return;
        
        const key = e.key;
        const newDir = {...direction};
        
        if ((key === 'ArrowUp' || key === 'w' || key === 'W') && direction.y !== 1) {
            newDir.x = 0; newDir.y = -1;
        } else if ((key === 'ArrowDown' || key === 's' || key === 'S') && direction.y !== -1) {
            newDir.x = 0; newDir.y = 1;
        } else if ((key === 'ArrowLeft' || key === 'a' || key === 'A') && direction.x !== 1) {
            newDir.x = -1; newDir.y = 0;
        } else if ((key === 'ArrowRight' || key === 'd' || key === 'D') && direction.x !== -1) {
            newDir.x = 1; newDir.y = 0;
        } else { return; }
        nextDirection = newDir;
    }
    
    window.addEventListener('keydown', handleKey);
    window.addEventListener('keyup', function(e) {
        const keysToPrevent = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'W', 's', 'S', 'a', 'A', 'd', 'D', ' '];
        if (keysToPrevent.includes(e.key)) { e.preventDefault(); }
    });
    
    restartBtn.addEventListener('click', restartGame);
    pauseBtn.addEventListener('click', togglePause);
    
    // ===== RESIZE CANVAS ON WINDOW RESIZE =====
    window.addEventListener('resize', () => {
        resizeCanvas();
        draw();
    });
    
    // ===== TOUCH / SWIPE CONTROLS =====
    let touchStartX = 0, touchStartY = 0;
    let isSwiping = false;
    
    canvas.addEventListener('touchstart', (e) => {
        e.preventDefault();
        const touch = e.touches[0];
        const rect = canvas.getBoundingClientRect();
        touchStartX = touch.clientX - rect.left;
        touchStartY = touch.clientY - rect.top;
        isSwiping = true;
    }, { passive: false });
    
    canvas.addEventListener('touchmove', (e) => {
        e.preventDefault();
        if (!isSwiping || !isGameRunning || isPaused || isGameOver) return;
        
        const touch = e.touches[0];
        const rect = canvas.getBoundingClientRect();
        const x = touch.clientX - rect.left;
        const y = touch.clientY - rect.top;
        const deltaX = x - touchStartX;
        const deltaY = y - touchStartY;
        
        if (Math.abs(deltaX) < 15 && Math.abs(deltaY) < 15) return;
        
        isSwiping = false;
        
        const newDir = {...direction};
        if (Math.abs(deltaX) > Math.abs(deltaY)) {
            if (deltaX > 0 && direction.x !== -1) {
                newDir.x = 1; newDir.y = 0;
            } else if (deltaX < 0 && direction.x !== 1) {
                newDir.x = -1; newDir.y = 0;
            }
        } else {
            if (deltaY > 0 && direction.y !== -1) {
                newDir.x = 0; newDir.y = 1;
            } else if (deltaY < 0 && direction.y !== 1) {
                newDir.x = 0; newDir.y = -1;
            }
        }
        nextDirection = newDir;
    }, { passive: false });
    
    canvas.addEventListener('touchend', () => { 
        isSwiping = false; 
    });
    
    // ===== SPACE BAR FOR PAUSE =====
    window.addEventListener('keydown', (e) => {
        if (e.key === ' ' || e.key === 'Space') {
            e.preventDefault();
            togglePause();
        }
    });
    
    // Initialize
    loadLevelConfig();
    generateNormalFood();
    draw();
    gameStatus.innerText = "▶ Press RESTART to play!";
    updatePowerupUI();
})();