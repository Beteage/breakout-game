// Game configuration
const API_KEY = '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'; // Kept for reference, logic moved to proxy
const API_URL = 'http://localhost:8000/chat'; // Local CORS proxy

// Game state
const game = {
    canvas: null,
    ctx: null,
    player: {
        x: 100,
        y: 100,
        width: 40,
        height: 60,
        speed: 3,
        health: 100,
        maxHealth: 100,
        health: 100,
        maxHealth: 100,
        image: null,
        hasGun: false, // Changed from true
        ammo: 0,
        maxAmmo: 30,
        isReloading: false,
        reloadTime: 0,
        coins: 0,
        hasUniform: false
    },
    gameMode: 'normal', // 'normal' or 'zombie_arena'
    currentLevel: 1,
    maxLevel: 4,
    levelData: {
        1: { name: "Cell Block", background: "prison_cells.jpg", objective: "Survive and find the door" },
        2: { name: "Cafeteria", background: "cafeteria.jpg", objective: "Talk to the Cook and survive" },
        3: { name: "Courtyard", background: "courtyard.jpg", objective: "Reach the transport truck" },
        4: { name: "The Gate", background: "prison_cells.jpg", objective: "Reach freedom!" }
    },
    quests: [
        { id: 1, name: "Talk to Steve", completed: false, level: 1 },
        { id: 2, name: "Enter the Door", completed: false, level: 1 },
        { id: 3, name: "Survive the Zombies", completed: false, level: 2 },
        { id: 4, name: "Reach the Truck", completed: false, level: 3 },
        { id: 5, name: "Final Escape", completed: false, level: 4 }
    ],
    suspicion: 0,
    keys: {},
    mouse: { x: 0, y: 0 }, // Track mouse position for aiming
    npcs: [],
    items: [],
    obstacles: [],
    particles: [], // For muzzle flash and effects
    bullets: [], // Active player bullets
    guardBullets: [], // Guard bullets
    currentQuest: null,
    dialogueActive: false,
    currentNPC: null,
    conversationHistory: {},
    images: {
        floor: null,
        prisoner: null,
        police: null,
        bars: null,
        zombie: null
    },
    door: { x: 700, y: 250, width: 50, height: 80 } // Door to zombie arena
};

// Initialize game
function init() {
    game.canvas = document.getElementById('gameCanvas');
    game.ctx = game.canvas.getContext('2d');

    // Ensure credits are hidden on load
    const credits = document.getElementById('credits');
    if (credits) credits.style.display = 'none';

    // Fullscreen handling
    function resize() {
        game.canvas.width = window.innerWidth;
        game.canvas.height = window.innerHeight;
    }
    window.addEventListener('resize', resize);
    resize(); // Initial resize

    // Load images
    game.player.image = new Image();
    game.player.image.src = 'brenton.png';

    game.images.floor = new Image();
    game.images.floor.src = 'prison_cells.jpg'; // Default background

    game.images.cafeteria = new Image();
    game.images.cafeteria.src = 'cafeteria.jpg'; // Level 2 background

    game.images.courtyard = new Image();
    game.images.courtyard.src = 'courtyard.jpg'; // Level 3 background

    game.images.prisoner = new Image();
    game.images.prisoner.src = 'prisoner.png';

    game.images.police = new Image();
    game.images.police.src = 'police.png';

    game.images.bars = new Image();
    game.images.bars.src = 'bars.png';

    game.images.zombie = new Image();
    game.images.zombie.src = 'zombie.png';

    game.images.boss = new Image(); // Load boss image
    game.images.boss.src = 'boss.jpg'; // Set boss image source

    // Free roam - no obstacles in normal mode
    // Obstacles will be added in zombie maze

    // Player starts in center
    game.player.x = 400;
    game.player.y = 280;

    // Create NPCs
    game.npcs.push({
        x: 400,
        y: 300,
        width: 30,
        height: 60,
        name: 'Steve',
        id: 'cellmate_steve',
        color: '#e74c3c',
        type: 'friendly',
        personality: `You are Steve, a veteran prisoner.
GAME CONTEXT: Prison escape game. Player starts with a gun.
KEY INFO:
- CONTROLS: WASD to move, E to talk, SPACE to shoot/attack.
- GUARDS: They are everywhere. Shoot them before they get you.
- ESCAPE: Go to the brown door to reach the Kitchen/Cafeteria.
YOU SHOULD:
- Tell them to head for the door.
- Warn them about the extra guards on patrol.
BE CONCISE.`
    });

    // Create guards (enemies) - Increased count
    const patrolPaths = [
        [{ x: 100, y: 100 }, { x: 700, y: 100 }],
        [{ x: 100, y: 500 }, { x: 700, y: 500 }],
        [{ x: 100, y: 100 }, { x: 100, y: 500 }],
        [{ x: 700, y: 100 }, { x: 700, y: 500 }],
        [{ x: 300, y: 200 }, { x: 500, y: 400 }]
    ];

    for (let i = 0; i < 5; i++) {
        game.npcs.push({
            x: patrolPaths[i][0].x,
            y: patrolPaths[i][0].y,
            width: 30,
            height: 60,
            name: (i === 4) ? 'Captain Guard' : 'Guard', // Last guard is Captain
            type: 'guard',
            health: 50,
            maxHealth: 50,
            patrolPoints: patrolPaths[i],
            currentPatrolIndex: 0,
            speed: 1.2,
            detectionRange: 200,
            attacking: false,
            hasKey: (i === 4) // Only Captain has key header
        });
    }

    // Level specific setup moved to nextLevel()
    // Initial setup is Level 1 (Prison) which uses default obstacles and settings

    // Create items - SHIV REMOVED as requested
    // game.items.push({...});
    game.items = [];

    // Event listeners
    document.addEventListener('keydown', (e) => {
        game.keys[e.key.toLowerCase()] = true;
        if (e.key.toLowerCase() === 'e') {
            interact();
        }
        if (e.key.toLowerCase() === 'i') alert('Inventory coming soon!');
    });

    document.addEventListener('keyup', (e) => {
        game.keys[e.key.toLowerCase()] = false;
    });

    // Mouse click to shoot
    game.canvas.addEventListener('click', (e) => {
        if (game.dialogueActive) return;
        if (game.player.hasGun) {
            shoot(game.mouse.x, game.mouse.y);
        }
    });

    // Track mouse position
    game.canvas.addEventListener('mousemove', (e) => {
        const rect = game.canvas.getBoundingClientRect();
        game.mouse.x = e.clientX - rect.left;
        game.mouse.y = e.clientY - rect.top;
    });

    // Start game loop
    gameLoop();
}

// Game loop
function gameLoop() {
    update();
    render();
    requestAnimationFrame(gameLoop);
}

// Update game state
function update() {
    if (game.dialogueActive) return;

    // Store old position
    const oldX = game.player.x;
    const oldY = game.player.y;

    // Player movement
    if (game.keys['w']) game.player.y -= game.player.speed;
    if (game.keys['s']) game.player.y += game.player.speed;
    if (game.keys['a']) game.player.x -= game.player.speed;
    if (game.keys['d']) game.player.x += game.player.speed;

    // Check obstacle collisions
    for (const obstacle of game.obstacles) {
        if (checkCollision(game.player, obstacle)) {
            game.player.x = oldX;
            game.player.y = oldY;
            break;
        }
    }

    // Boundaries
    game.player.x = Math.max(0, Math.min(game.canvas.width - game.player.width, game.player.x));
    game.player.y = Math.max(0, Math.min(game.canvas.height - game.player.height, game.player.y));

    // Suspicion decay
    if (game.suspicion > 0) {
        game.suspicion = Math.max(0, game.suspicion - 0.1);
        updateSuspicionBar();
    }

    // Reload timer
    if (game.player.isReloading) {
        game.player.reloadTime--;
        if (game.player.reloadTime <= 0) {
            game.player.isReloading = false;
            game.player.ammo = game.player.maxAmmo;
            updateAmmoDisplay();
        }
    }

    // Update NPCs based on game mode
    game.npcs.forEach(npc => {
        if (npc.type === 'guard') {
            updateGuard(npc);
        } else if (npc.type === 'zombie') {
            updateZombie(npc);
        } else if (npc.type === 'boss') {
            // Boss Instant Kill Logic
            if (isNear(game.player, npc, 60)) {
                triggerBossKillEffect();
            }
        }
    });

    // Update particles
    for (let i = game.particles.length - 1; i >= 0; i--) {
        const p = game.particles[i];
        p.life -= 1;
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= 0.02;

        if (p.life <= 0 || p.alpha <= 0) {
            game.particles.splice(i, 1);
        }
    }

    // Update bullets
    for (let i = game.bullets.length - 1; i >= 0; i--) {
        const bullet = game.bullets[i];
        bullet.x += bullet.vx;
        bullet.y += bullet.vy;
        bullet.distance += Math.sqrt(bullet.vx * bullet.vx + bullet.vy * bullet.vy);

        // Remove if out of bounds or traveled too far
        if (bullet.x < 0 || bullet.x > game.canvas.width ||
            bullet.y < 0 || bullet.y > game.canvas.height ||
            bullet.distance > 800) { // Increased distance for larger screens
            game.bullets.splice(i, 1);
            continue;
        }



        // Check collision with all NPCs
        for (let j = game.npcs.length - 1; j >= 0; j--) {
            const npc = game.npcs[j];
            if (bullet.x > npc.x && bullet.x < npc.x + npc.width &&
                bullet.y > npc.y && bullet.y < npc.y + npc.height) {

                // Blood particles for all NPCs
                for (let k = 0; k < 8; k++) {
                    game.particles.push({
                        x: bullet.x,
                        y: bullet.y,
                        vx: (Math.random() - 0.5) * 4,
                        vy: (Math.random() - 0.5) * 4,
                        size: Math.random() * 3 + 1,
                        color: '#8b0000',
                        alpha: 1,
                        life: 20
                    });
                }

                // Handle friendly NPCs (Steve) - invincible but gets mad
                if (npc.type === 'friendly') {
                    npc.angry = true;
                    npc.angryTime = 180; // 3 seconds
                    const panel = document.getElementById('questPanel');
                    panel.textContent = "Don't shoot the help!";
                    panel.style.background = 'rgba(231, 76, 60, 0.4)';
                    setTimeout(() => {
                        panel.textContent = game.currentQuest || 'No active quest';
                        panel.style.background = 'rgba(76, 175, 80, 0.2)';
                    }, 3000);
                } else {
                    npc.health -= bullet.damage;
                    if (npc.health <= 0) {
                        // Drop Key Card if holding it
                        if (npc.hasKey) {
                            game.items.push({
                                x: npc.x,
                                y: npc.y,
                                size: 10,
                                color: '#f1c40f',
                                type: 'keycard',
                                name: 'Key Card'
                            });
                            const panel = document.getElementById('questPanel');
                            panel.textContent = "Guard dropped a Key Card!";
                            panel.style.background = 'rgba(241, 196, 15, 0.4)';
                        }
                        // Drop Coin (Zombies)
                        if (npc.type === 'zombie') {
                            game.items.push({
                                x: npc.x,
                                y: npc.y,
                                size: 6,
                                color: '#ffd700', // Gold coin
                                type: 'coin',
                                name: 'Coin'
                            });
                        }

                        // BOSS DEATH
                        if (npc.type === 'boss') {
                            triggerBossDeathExplosion(npc.x, npc.y);
                            game.npcs.splice(j, 1);
                            return;
                        }

                        game.npcs.splice(j, 1);
                    }
                }

                game.bullets.splice(i, 1);
                break;
            }
        }
    }


    // Auto-pickup coins (Corrected Location)
    for (let i = game.items.length - 1; i >= 0; i--) {
        const item = game.items[i];
        if (item.type === 'coin') {
            const dx = game.player.x - item.x;
            const dy = game.player.y - item.y;
            if (Math.sqrt(dx * dx + dy * dy) < 50) {
                pickupItem(i);
            }
        }
    }

    // Update guard bullets
    for (let i = game.guardBullets.length - 1; i >= 0; i--) {
        const bullet = game.guardBullets[i];
        bullet.x += bullet.vx;
        bullet.y += bullet.vy;
        bullet.distance += Math.sqrt(bullet.vx * bullet.vx + bullet.vy * bullet.vy);

        // Remove if out of bounds
        if (bullet.x < 0 || bullet.x > game.canvas.width ||
            bullet.y < 0 || bullet.y > game.canvas.height ||
            bullet.distance > 800) {
            game.guardBullets.splice(i, 1);
            continue;
        }

        // Check collision with player
        if (bullet.x > game.player.x && bullet.x < game.player.x + game.player.width &&
            bullet.y > game.player.y && bullet.y < game.player.y + game.player.height) {
            attackPlayer(bullet.damage);
            game.guardBullets.splice(i, 1);
        }
    }
}

// Guard AI
function updateGuard(guard) {
    // Patrol behavior
    if (!guard.attacking) {
        const target = guard.patrolPoints[guard.currentPatrolIndex];
        const dx = target.x - guard.x;
        const dy = target.y - guard.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist > 5) {
            guard.x += (dx / dist) * guard.speed;
            guard.y += (dy / dist) * guard.speed;
        } else {
            guard.currentPatrolIndex = (guard.currentPatrolIndex + 1) % guard.patrolPoints.length;
        }
    }

    // Player detection
    const playerDist = Math.sqrt(
        Math.pow(guard.x - game.player.x, 2) +
        Math.pow(guard.y - game.player.y, 2)
    );

    // Only attack if player has a gun or is already attacking
    // Conditions with Uniform:
    // 1. Guard spots player (in range)
    // 2. If Uniform On: Guard waits 3 seconds (180 frames) before attacking
    // 3. If Provoked (guard hurt) or Player Shooting: Attack immediately

    const provoked = guard.health < guard.maxHealth;
    const wearingUniform = game.player.hasUniform;

    if (playerDist < guard.detectionRange) {
        // Uniform Logic
        if (wearingUniform && !provoked && !guard.attacking) {
            // Visualize confusion ?
            guard.recognitionTimer = (guard.recognitionTimer || 0) + 1;

            // Show question mark or timer
            if (guard.recognitionTimer < 180) {
                return; // Ignore player for 3 seconds
            }
        }

        // Normal Attack Logic (if timer expired or no uniform or provoked)
        if (game.player.hasGun || provoked || guard.recognitionTimer >= 180) {
            game.suspicion = Math.min(100, game.suspicion + 0.5);
            updateSuspicionBar();

            // Chase and attack
            if (playerDist < 300) {
                guard.attacking = true;
                const dx = game.player.x - guard.x;
                const dy = game.player.y - guard.y;
                const dist = Math.sqrt(dx * dx + dy * dy);

                if (dist > 100) {
                    // Chase player
                    guard.x += (dx / dist) * (guard.speed * 2);
                    guard.y += (dy / dist) * (guard.speed * 2);
                } else {
                    // Stop and shoot
                    if (Math.random() < 0.02) { // 2% chance per frame to shoot
                        guardShoot(guard);
                    }
                }
            }
        } else {
            guard.attacking = false;
        }
    }
}

// Enter zombie arena (Level 2: Cafeteria)
function enterZombieArena() {
    // Level 2 transition
    game.currentLevel = 2;
    game.gameMode = 'zombie_arena';
    game.player.x = 100; // Start on left side
    game.player.y = 300;
    game.npcs = []; // Clear existing NPCs
    game.obstacles = []; // Clear level 1 obstacles

    // Change background
    game.images.floor = game.images.cafeteria;

    // Update quest
    completeQuest(2); // Enter the Door
    game.currentQuest = 'Talk to the Cook';

    // Create Kitchen Obstacles - CLEARED as requested
    // Walls are visual only in the background image
    game.obstacles = [];

    // Spawn The Cook NPC
    game.npcs.push({
        x: 700,
        y: 150,
        width: 35,
        height: 60,
        name: 'The Cook',
        id: 'npc_cook',
        type: 'friendly',
        color: '#ffffff', // White uniform
        personality: "I'm the cook. I know how to get to the courtyard.",
        health: 100,
        maxHealth: 100
    });

    // Spawn zombies
    for (let i = 0; i < 8; i++) {
        game.npcs.push({
            x: 400 + Math.random() * 200,
            y: 100 + Math.random() * 400,
            width: 35,
            height: 50,
            type: 'zombie',
            speed: 1.0 + Math.random() * 1.5,
            health: 30,
            maxHealth: 30,
            damage: 8,
            color: '#4a5568'
        });
    }

    // Add exit door for level 2
    game.door = { x: 750, y: 300, width: 50, height: 80 };

    updateQuest();
    updateLevelDisplay();
    const panel = document.getElementById('questPanel');
    panel.textContent = 'LEVEL 2: The Cafeteria - Find the Cook!';
    panel.style.background = 'rgba(231, 76, 60, 0.3)';
}
// Guard shooting
function guardShoot(guard) {
    const dx = game.player.x - guard.x;
    const dy = game.player.y - guard.y;
    const angle = Math.atan2(dy, dx);

    // Muzzle flash
    for (let i = 0; i < 10; i++) {
        game.particles.push({
            x: guard.x + guard.width / 2,
            y: guard.y + guard.height / 2,
            vx: (Math.random() - 0.5) * 6,
            vy: (Math.random() - 0.5) * 6,
            size: Math.random() * 3 + 1,
            color: ['#ff6b00', '#ffaa00'][Math.floor(Math.random() * 2)],
            alpha: 1,
            life: 10
        });
    }

    // Create bullet
    const bulletSpeed = 8;
    game.guardBullets.push({
        x: guard.x + guard.width / 2,
        y: guard.y + guard.height / 2,
        vx: Math.cos(angle) * bulletSpeed,
        vy: Math.sin(angle) * bulletSpeed,
        size: 3,
        damage: 15,
        distance: 0
    });
}

// Zombie AI - Simple chase behavior
function updateZombie(zombie) {
    const dx = game.player.x - zombie.x;
    const dy = game.player.y - zombie.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist > 30) {
        // Move toward player
        zombie.x += (dx / dist) * zombie.speed;
        zombie.y += (dy / dist) * zombie.speed;
    } else {
        // Attack player
        if (Math.random() < 0.03) {
            attackPlayer(zombie.damage || 8);
        }
    }
}

// Render game
function render() {
    const ctx = game.ctx;

    // Draw background image (stretch to fit)
    if (game.images.floor && game.images.floor.complete) {
        ctx.drawImage(game.images.floor, 0, 0, game.canvas.width, game.canvas.height);
    } else {
        // Fallback solid color
        ctx.fillStyle = '#1a1a2e';
        ctx.fillRect(0, 0, game.canvas.width, game.canvas.height);
    }

    // Draw obstacles (invisible - background shows walls)
    // Commented out - walls are visible in background
    /*
    game.obstacles.forEach(obstacle => {
        ctx.fillStyle = 'rgba(44, 62, 80, 0.3)';
        ctx.fillRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
    });
    */

    // Draw door (Always visible if set)
    if (game.door) {
        const door = game.door;

        // Uniform Scanning Door Text (Level 2)
        if (game.currentLevel === 2 && isNear(game.player, door, 100)) {
            ctx.fillStyle = game.player.hasUniform ? '#2ecc71' : '#e74c3c';
            ctx.font = 'bold 14px Arial';
            ctx.textAlign = 'center';
            const status = game.player.hasUniform ? '(Unlocked)' : '(Locked)';
            ctx.fillText(`Uniform Scanning Door ${status}`, door.x + door.width / 2, door.y - 15);
        }
        ctx.fillStyle = '#8b4513';
        ctx.fillRect(door.x, door.y, door.width, door.height);
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 3;
        ctx.strokeRect(door.x, door.y, door.width, door.height);

        // Door label
    }

    // Draw items (Restored Logic + Pickup Prompt)
    game.items.forEach(item => {
        ctx.fillStyle = item.color;
        ctx.beginPath();
        ctx.arc(item.x, item.y, item.size, 0, Math.PI * 2);
        ctx.fill();

        // Glow effect
        ctx.strokeStyle = 'rgba(255,255,255,0.5)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Pickup Prompt
        const dx = game.player.x - item.x;
        const dy = game.player.y - item.y;
        if (Math.sqrt(dx * dx + dy * dy) < 80) { // Visibility range matches pickup
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 12px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('[E] Pickup', item.x, item.y - 15);
        }
    });

    // Draw NPCs
    game.npcs.forEach(npc => {
        // Save context for angry effect
        if (npc.angry && npc.angryTime > 0) {
            ctx.save();
            ctx.globalAlpha = 0.7;
            // Removed filter effect as requested
            // ctx.filter = 'hue-rotate(180deg) brightness(1.3)';
            ctx.fillStyle = '#ff0000'; // Simply tint red instead of filter
            npc.angryTime--;
            if (npc.angryTime <= 0) {
                npc.angry = false;
            }
        }

        // Draw sprite based on type
        if (npc.type === 'friendly' && game.images.prisoner && game.images.prisoner.complete) {
            ctx.drawImage(game.images.prisoner, npc.x, npc.y, npc.width, npc.height);
        } else if (npc.type === 'guard' && game.images.police && game.images.police.complete) {
            ctx.drawImage(game.images.police, npc.x, npc.y, npc.width, npc.height);
        } else if (npc.type === 'boss' && game.images.boss && game.images.boss.complete) {
            // Draw boss image (Circle crop optional, but standard draw for now)
            ctx.drawImage(game.images.boss, npc.x, npc.y, npc.width, npc.height);
        } else if (npc.type === 'zombie' && game.images.zombie && game.images.zombie.complete) {
            ctx.drawImage(game.images.zombie, npc.x, npc.y, npc.width, npc.height);
        } else {
            // Fallback colored rectangle
            ctx.fillStyle = npc.color || (npc.type === 'boss' ? '#8e44ad' : '#e74c3c');
            ctx.fillRect(npc.x, npc.y, npc.width, npc.height);
        }

        // Draw Boss Text Bubble
        if (npc.type === 'boss' && npc.dialogueBubble) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
            ctx.beginPath();
            ctx.roundRect(npc.x - 60, npc.y - 50, 200, 40, 10);
            ctx.fill();

            ctx.fillStyle = '#000';
            ctx.font = 'bold 16px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(npc.dialogueBubble, npc.x + 40, npc.y - 25);

            // Triangle bit
            ctx.beginPath();
            ctx.moveTo(npc.x + 40, npc.y - 10);
            ctx.lineTo(npc.x + 30, npc.y - 2);
            ctx.lineTo(npc.x + 50, npc.y - 2);
            ctx.fill();
        }

        // Restore context if was angry
        if (npc.angry) {
            ctx.restore();
        }

        // Health bar for guards AND BOSS
        if ((npc.type === 'guard' || npc.type === 'boss') && npc.health < npc.maxHealth) {
            const barWidth = npc.width;
            const barHeight = npc.type === 'boss' ? 8 : 4;
            ctx.fillStyle = '#000';
            ctx.fillRect(npc.x, npc.y - 15, barWidth, barHeight);
            ctx.fillStyle = npc.type === 'boss' ? '#8e44ad' : '#e74c3c';
            ctx.fillRect(npc.x, npc.y - 15, barWidth * (npc.health / npc.maxHealth), barHeight);
        }

        // Attack Attack prompt for guards (Boss is automatic)
        if (npc.type === 'guard' && isNear(game.player, npc, 60)) {
            ctx.fillStyle = '#e74c3c';
            ctx.font = 'bold 14px Arial';
            ctx.fillText('[SPACE] Attack', npc.x + npc.width / 2, npc.y - 35);
        }

        // Steve Gun Prompt
        if (npc.id === 'cellmate_steve' && !game.player.hasGun && isNear(game.player, npc, 80)) {
            ctx.fillStyle = '#f1c40f'; // Gold text
            ctx.font = 'bold 12px Arial'; // Slightly smaller to fit
            ctx.textAlign = 'center';
            ctx.fillText('Click E to get prison made gun', npc.x + npc.width / 2, npc.y - 15);
        }
    });

    // BOSS AI LOGIC (Update loop injection)
    game.npcs.forEach(npc => {
        if (npc.type === 'boss') {
            // Always chase
            const dx = game.player.x - npc.x;
            const dy = game.player.y - npc.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist > 150) {
                npc.x += (dx / dist) * npc.speed;
                npc.y += (dy / dist) * npc.speed;
            }

            // Shoot
            npc.shootingTimer = (npc.shootingTimer || 0) + 1;
            if (npc.shootingTimer > 60) { // Shoot every second
                guardShoot(npc);
                npc.shootingTimer = 0;
            }
        }
    });

    // Draw player
    if (game.player.image && game.player.image.complete) {
        ctx.drawImage(game.player.image, game.player.x, game.player.y, game.player.width, game.player.height);
    } else {
        // Fallback to colored rectangle if image not loaded
        ctx.fillStyle = '#3498db';
        ctx.fillRect(game.player.x, game.player.y, game.player.width, game.player.height);
    }

    // Player name
    ctx.fillStyle = '#fff';
    ctx.font = '12px Arial';
    ctx.fillText('Rosco', game.player.x + game.player.width / 2, game.player.y - 5);

    // Draw gun in front of player (rotates to cursor)
    if (game.player.hasGun && !game.dialogueActive) {
        const playerCenterX = game.player.x + game.player.width / 2;
        const playerCenterY = game.player.y + game.player.height / 2;

        // Calculate angle to mouse
        const dx = game.mouse.x - playerCenterX;
        const dy = game.mouse.y - playerCenterY;
        const angle = Math.atan2(dy, dx);

        ctx.save();
        ctx.translate(playerCenterX, playerCenterY);
        ctx.rotate(angle);

        // Draw gun (black rectangle)
        ctx.fillStyle = '#000';
        ctx.fillRect(15, -3, 20, 6); // Gun body
        ctx.fillRect(10, -2, 5, 4);  // Handle

        ctx.restore();
    }

    // Draw particles (muzzle flash, etc)
    game.particles.forEach(p => {
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.globalAlpha = 1.0;

    // Draw bullets
    game.bullets.forEach(bullet => {
        ctx.fillStyle = '#ffdd00';
        ctx.beginPath();
        ctx.arc(bullet.x, bullet.y, bullet.size, 0, Math.PI * 2);
        ctx.fill();

        // Glow effect
        ctx.strokeStyle = 'rgba(255, 221, 0, 0.5)';
        ctx.lineWidth = 2;
        ctx.stroke();
    });

    // Draw guard bullets (red)
    game.guardBullets.forEach(bullet => {
        ctx.fillStyle = '#ff0000';
        ctx.beginPath();
        ctx.arc(bullet.x, bullet.y, bullet.size, 0, Math.PI * 2);
        ctx.fill();

        // Glow effect
        ctx.strokeStyle = 'rgba(255, 0, 0, 0.5)';
        ctx.lineWidth = 2;
        ctx.stroke();
    });

    // Draw cursor crosshair (at mouse position)
    if (game.player.hasGun && !game.dialogueActive) {
        ctx.strokeStyle = 'rgba(255, 0, 0, 0.8)';
        ctx.lineWidth = 2;

        // Crosshair at cursor
        ctx.beginPath();
        ctx.moveTo(game.mouse.x - 10, game.mouse.y);
        ctx.lineTo(game.mouse.x + 10, game.mouse.y);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(game.mouse.x, game.mouse.y - 10);
        ctx.lineTo(game.mouse.x, game.mouse.y + 10);
        ctx.stroke();

        // Circle around cursor
        ctx.beginPath();
        ctx.arc(game.mouse.x, game.mouse.y, 15, 0, Math.PI * 2);
        ctx.stroke();
    }
}

// Check distance
function isNear(obj1, obj2, distance) {
    const dx = (obj1.x + obj1.width / 2) - (obj2.x + obj2.width / 2);
    const dy = (obj1.y + obj1.height / 2) - (obj2.y + obj2.height / 2);
    return Math.sqrt(dx * dx + dy * dy) < distance;
}

// Check collision between two rectangles
function checkCollision(rect1, rect2) {
    return rect1.x < rect2.x + rect2.width &&
        rect1.x + rect1.width > rect2.x &&
        rect1.y < rect2.y + rect2.height &&
        rect1.y + rect1.height > rect2.y;
}

// Interaction
function interact() {
    // Check door
    if (isNear(game.player, game.door, 80)) {
        if (game.currentLevel === 1) {
            if (game.player.hasKey) {
                enterZombieArena(); // Go to level 2
            } else {
                alert("It's locked! You need a Key Card. One of the guards has it.");
            }
        } else if (game.currentLevel === 2) {
            // Check if quest active
            // Check if quest active
            if (game.player.hasUniform) {
                completeQuest(3); // Survive Zombies / Kitchen
                nextLevel(); // Go to level 3
            } else {
                alert("Access Denied: Uniform Required to pass scanner.");
            }
        } else if (game.currentLevel === 3) {
            nextLevel(); // Go to level 4
        } else if (game.currentLevel === 4) {
            // Check if boss defeated
            const bossAlive = game.npcs.some(npc => npc.name === 'Boss Guard');
            if (!bossAlive) {
                completeQuest(5); // Final escape
                winGame();
            } else {
                alert('Defeat the Boss Guard first!');
            }
        }
        return;
    }

    // Check NPCs (only friendly ones)
    for (const npc of game.npcs) {
        if (npc.type !== 'guard' && npc.type !== 'zombie' && isNear(game.player, npc, 60)) {
            startDialogue(npc);
            return;
        }
    }

    // Check items
    for (let i = 0; i < game.items.length; i++) {
        const item = game.items[i];
        const dx = game.player.x - item.x;
        const dy = game.player.y - item.y;
        if (Math.sqrt(dx * dx + dy * dy) < 60) { // Increased from 40
            pickupItem(i);
            return;
        }
    }
}

// Pickup item
function pickupItem(index) {
    const item = game.items[index];
    if (item.type !== 'coin') {
        alert(`Picked up: ${item.name}`);
    }
    game.items.splice(index, 1);

    // Check quest
    if (item.type === 'shiv') {
        completeQuest(2); // Find a Weapon
        game.currentQuest = 'Enter the Door';
        updateQuest();
    } else if (item.type === 'keycard') {
        game.player.hasKey = true;

        // Update quest if relevant
        if (game.currentQuest === 'Enter the Door') {
            // Optional: Update text to remind player to go to door
            const panel = document.getElementById('questPanel');
            panel.textContent = "Got the Key! Go to the brown door.";
        }
    } else if (item.type === 'coin') {
        game.player.coins = (game.player.coins || 0) + 1;
        // Optional: Float text or sound
        const panel = document.getElementById('questPanel');
        panel.textContent = `Coins: ${game.player.coins}`;
        setTimeout(() => updateQuest(), 1000);
    }
}

// Start dialogue
function startDialogue(npc) {
    game.dialogueActive = true;
    game.currentNPC = npc;

    const dialogue = document.getElementById('dialogue');
    const name = document.getElementById('dialogueName');
    const text = document.getElementById('dialogueText');
    const optionsDiv = document.getElementById('dialogueOptions');

    name.textContent = npc.name;

    // Custom greeting for Steve
    if (npc.id === 'cellmate_steve' && !game.player.hasGun) {
        text.textContent = 'Want a gun foo?';
    } else if (npc.id === 'npc_cook') {
        text.textContent = 'wanna buy a cop uniform foo';
    } else {
        text.textContent = 'What do you want?';
    }

    dialogue.classList.add('active');

    // Clear previous options
    optionsDiv.innerHTML = '';

    // Show Options
    const options = [];

    // Cook Shop Options
    if (npc.id === 'npc_cook') {
        if (game.player.hasUniform) {
            options.push("Thanks for the uniform");
        } else {
            options.push("Buy Uniform (5 coins)");
        }
        options.push("How do I escape?");
    }

    // Gun Quest Option (Steve)
    if (npc.id === 'cellmate_steve' && !game.player.hasGun) {
        options.push("gimme dat gun foo");

        // AUTO-TRIGGER as requested
        setTimeout(() => {
            sendMessage("gimme dat gun foo");
        }, 500); // Small delay to see the greeting
    } else {
        // General Options
        if (npc.id !== 'npc_cook') {
            options.push("Who are you?");
            options.push("How do I escape?");
            options.push("Bye");
        }
    }

    options.forEach(opt => {
        const btn = document.createElement('button');
        btn.textContent = opt;
        btn.style.padding = '8px 15px';
        btn.style.background = '#3498db';
        btn.style.border = 'none';
        btn.style.borderRadius = '5px';
        btn.style.color = 'white';
        btn.style.cursor = 'pointer';

        btn.onclick = () => {
            sendMessage(opt);
        };

        optionsDiv.appendChild(btn);
    });

    // Initialize conversation
    if (!game.conversationHistory[npc.id]) {
        game.conversationHistory[npc.id] = [];
    }
}

// Send message to AI (or handle local logic)
async function sendMessage(message) {
    const text = document.getElementById('dialogueText');
    const npc = game.currentNPC;

    // Handle Cook Shop
    if (npc.id === 'npc_cook') {
        if (message.includes('Buy Uniform')) {
            if (game.player.coins >= 5) {
                game.player.coins -= 5;
                game.player.hasUniform = true;

                // Grant 100 Extra Health
                game.player.maxHealth += 100;
                game.player.health += 100;
                updateHealthBar();

                text.textContent = "Good choice. Guards won't bother you now.";

                const panel = document.getElementById('questPanel');
                panel.textContent = "Purchased Cop Uniform!";
                panel.style.background = 'rgba(46, 204, 113, 0.5)';

                document.getElementById('dialogueOptions').innerHTML = '';
                return;
            } else {
                text.textContent = `You broke foo. You need 5 coins. You have ${game.player.coins}.`;
                return;
            }
        }

        if (message.includes('Thanks')) {
            text.textContent = "No problem. Just don't let the Warden see you.";
            game.dialogueActive = false;
            document.getElementById('dialogue').classList.remove('active');
            return;
        }

        if (message.includes('escape') || message.includes('How')) {
            // Updated response as requested
            text.textContent = "(no speaka english)";
            return;
        }
    }

    // Handle Gun Quest (Steve)
    if (npc.id === 'cellmate_steve' && message.toLowerCase() === 'gimme dat gun foo') {
        if (!game.player.hasGun) {
            game.player.hasGun = true;
            game.player.ammo = 30;
            updateAmmoDisplay();

            text.textContent = "Here. Don't do anything stupid with it.";

            // Mark quest complete
            completeQuest(1); // Talk to Steve / Get Gun
            if (game.currentQuest === null) {
                game.currentQuest = 'Enter the Door';
                updateQuest();
            }

            // Refresh options to remove the gun option
            document.getElementById('dialogueOptions').innerHTML = '';
            setTimeout(() => {
                game.dialogueActive = false;
                document.getElementById('dialogue').classList.remove('active');
            }, 2000);
            return;
        }
    }

    if (message === 'Bye') {
        game.dialogueActive = false;
        document.getElementById('dialogue').classList.remove('active');
        return;
    }

    text.textContent = 'Thinking...';

    // Try API first, but use fallback if it fails
    try {
        const history = game.conversationHistory[npc.id] || [];

        const messages = [
            { role: 'system', content: npc.personality },
            ...history.slice(-10),
            { role: 'user', content: message }
        ];

        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
                // Authorization handled by proxy
            },
            body: JSON.stringify({
                model: 'llama-3.1-sonar-small-128k-chat',
                messages: messages,
                max_tokens: 200,
                temperature: 0.7
            })
        });

        const data = await response.json();
        const reply = data.choices[0].message.content;

        text.textContent = reply;

        if (!game.conversationHistory[npc.id]) game.conversationHistory[npc.id] = [];
        game.conversationHistory[npc.id].push({ role: 'user', content: message });
        game.conversationHistory[npc.id].push({ role: 'assistant', content: reply });

        checkQuestTriggers(message);
    } catch (error) {
        console.log('API failed (CORS/Network), using local responses:', error);
        // Use local intelligent responses
        let reply;
        if (npc.id === 'npc_cook') {
            reply = getCookResponse(message);
        } else {
            reply = getLocalResponse(message);
        }

        text.textContent = reply;

        if (!game.conversationHistory[npc.id]) game.conversationHistory[npc.id] = [];
        game.conversationHistory[npc.id].push({ role: 'user', content: message });
        game.conversationHistory[npc.id].push({ role: 'assistant', content: reply });

        checkQuestTriggers(message);
    }
}

// Local fallback responses
function getLocalResponse(message) {
    const msg = message.toLowerCase();

    // Greetings
    if (msg.match(/^(hi|hello|hey|yo)/)) {
        return "Hey. Name's Steve. Been in this hellhole for 8 years. What do you need?";
    }

    // Who are you / About Steve
    if (msg.includes('who') && (msg.includes('you') || msg.includes('steve'))) {
        return "I'm Steve. Run the laundry detail here. Know this place inside and out. If you're smart, you'll listen to what I got to say.";
    }

    // How to escape / escape plan
    if (msg.includes('escape') || msg.includes('get out') || msg.includes('leave')) {
        return "Keep your voice down! There's three ways out: SEWERS - need a keycard and wire cutters. LAUNDRY TRUCK - need a uniform. ROOF - hardest, need multiple keycards. Old Man Jenkins knows more about the sewers.";
    }

    // Controls / how to play
    if (msg.includes('control') || msg.includes('how') && msg.includes('play') || msg.includes('move')) {
        return "Use WASD to move around. Press E to talk to people. SPACE to fight guards if you have to. Press I for your inventory.";
    }

    // Guards
    if (msg.includes('guard') || msg.includes('cop') || msg.includes('police')) {
        return "Guards patrol this place 24/7. They'll attack on sight if they spot you. Keep your suspicion low. Fight back if you must, but don't get caught.";
    }

    // Help / what to do
    if (msg.includes('help') || msg.includes('what') && (msg.includes('do') || msg.includes('first'))) {
        game.currentQuest = 'Find a Weapon';
        updateQuest();
        return "First thing - you need protection. Find yourself a weapon. There's a shiv around here somewhere. Then we can talk about the escape.";
    }

    // Suspicion
    if (msg.includes('suspicion') || msg.includes('meter')) {
        return "That's your heat level. Get spotted by guards, it goes up. Stay hidden, it drops. Too high and you're done for.";
    }

    // Items
    if (msg.includes('item') || msg.includes('find') || msg.includes('weapon')) {
        return "Look around. There's a shiv nearby - grey circle. Walk up to it and press E. You'll need tools and keycards for the escape too.";
    }

    // Prison / this place
    if (msg.includes('prison') || msg.includes('place') || msg.includes('here')) {
        return "Broken Rock Maximum Security. Been here 8 years for armed robbery. This place is tough, but not impossible to get out of.";
    }

    // Default
    return "Listen, I'll help you escape, but you gotta be smart about it. Ask me about the escape plan, guards, or what you should do first.";
}

// Get response for The Cook (Level 2)
function getCookResponse(message) {
    const msg = message.toLowerCase();

    if (game.currentQuest === 'Talk to the Cook') {
        completeQuest(99); // No specific ID needed for intermediate step
        game.currentQuest = 'Escape through the Kitchen Door';
        updateQuest();
        return "You made it! Listen, the zombies are everywhere. The only way out is through the back door in the kitchen. It leads to the COURTYARD. Go now!";
    }

    return "Head to the back door! Get to the Courtyard! I'll hold them off!";
}

function checkQuestTriggers(message) {
    const msg = message.toLowerCase();
    if ((msg.includes('help') || msg.includes('what') && msg.includes('do')) && !game.currentQuest) {
        setTimeout(() => {
            game.currentQuest = 'Find a Weapon';
            updateQuest();
        }, 1000);
    }
}

// Update UI
function updateHealthBar() {
    const bar = document.getElementById('healthBar');
    const percent = (game.player.health / game.player.maxHealth) * 100;
    bar.style.width = percent + '%';
    bar.textContent = Math.round(percent) + '%';
}

function updateSuspicionBar() {
    const bar = document.getElementById('suspicionBar');
    const percent = Math.min(100, game.suspicion);
    bar.style.width = percent + '%';
    bar.textContent = Math.round(percent) + '%';
}

function updateQuest() {
    const panel = document.getElementById('questPanel');
    panel.textContent = game.currentQuest || 'No active quest';
}

function completeQuest(questId) {
    const quest = game.quests.find(q => q.id === questId);
    if (quest && !quest.completed) {
        quest.completed = true;
        // Reward player
        game.player.health = Math.min(game.player.maxHealth, game.player.health + 20);
        game.player.ammo = Math.min(game.player.maxAmmo, game.player.ammo + 10);
        updateHealthBar();
        updateAmmoDisplay();

        // Visual notification
        const panel = document.getElementById('questPanel');
        panel.style.background = 'rgba(46, 204, 113, 0.5)'; // Green flash
        setTimeout(() => panel.style.background = 'rgba(76, 175, 80, 0.2)', 1000);
    }
}

// Next level transition
function nextLevel() {
    if (game.currentLevel >= game.maxLevel) {
        winGame();
        return;
    }

    game.currentLevel++;
    game.player.x = 100;
    game.player.y = 280;
    game.npcs = [];
    game.obstacles = [];
    game.gameMode = 'normal';

    // Level specific setup
    if (game.currentLevel === 3) {
        // Courtyard setup
        game.images.floor = game.images.courtyard;
        game.currentQuest = "Reach the Transport Truck";

        // Spawn guards - MORE GUARDS
        for (let i = 0; i < 8; i++) {
            game.npcs.push({
                x: 100 + Math.random() * 600,
                y: 100 + Math.random() * 400,
                width: 30,
                height: 60,
                name: 'Yard Guard',
                type: 'guard',
                health: 50,
                maxHealth: 50,
                patrolPoints: [
                    { x: 100 + Math.random() * 600, y: 100 + Math.random() * 400 },
                    { x: 100 + Math.random() * 600, y: 100 + Math.random() * 400 }
                ],
                currentPatrolIndex: 0,
                speed: 1.5,
                detectionRange: 300,
                attacking: false
            });
        }

        // Add fences/obstacles - CLEARED as requested
        game.obstacles = []; // No walls in courtyard

        // Boundary fences (optional: keep outer bounds or remove completely?)
        // Keeping outer bounds so player doesn't walk into void
        // Boundary fences REMOVED as requested for free roam
        // game.obstacles remains empty

        game.door = { x: 750, y: 300, width: 50, height: 100 };

        const panel = document.getElementById('questPanel');
        panel.textContent = 'LEVEL 3: The Courtyard - Run!';
        panel.style.background = 'rgba(231, 76, 60, 0.3)';
    } else if (game.currentLevel === 4) {
        // Final Level - BOSS FIGHT
        game.images.floor = null; // Black background
        game.currentQuest = "Defeat the Boss";

        // Spawn BOSS
        game.npcs.push({
            x: 600,
            y: 300,
            width: 80,
            height: 80,
            name: 'Warden',
            type: 'boss',
            health: 500, // 10x normal health
            maxHealth: 500,
            speed: 2.5,
            angry: true,
            angryTime: 99999, // Always angry
            dialogueBubble: "So we meet again...",
            shootingTimer: 0
        });

        const panel = document.getElementById('questPanel');
        panel.textContent = 'FINAL LEVEL: DEFEAT THE WARDEN';
        panel.style.background = 'rgba(142, 68, 173, 0.5)';

        updateQuest();
    }

    updateLevelDisplay();
}

// Boss Kill Effect
function triggerBossKillEffect() {
    // Massive particle explosion
    for (let i = 0; i < 200; i++) {
        const speed = Math.random() * 10 + 5;
        const angle = Math.random() * Math.PI * 2;
        game.particles.push({
            x: game.player.x + game.player.width / 2,
            y: game.player.y + game.player.height / 2,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            size: Math.random() * 8 + 4,
            color: ['#ff0000', '#8b0000', '#000000', '#ffffff'][Math.floor(Math.random() * 4)],
            alpha: 1,
            life: 60
        });
    }

    // Screen shake (simulated by offsetting canvas momentarily if we had a camera system, 
    // but for now we'll just kill the player after a split second to show the effect)

    setTimeout(() => {
        attackPlayer(1000); // Instant death
    }, 200);
}

// Boss Death Explosion (Victory)
function triggerBossDeathExplosion(x, y) {
    // Massive particle explosion
    for (let i = 0; i < 300; i++) {
        const speed = Math.random() * 12 + 6;
        const angle = Math.random() * Math.PI * 2;
        game.particles.push({
            x: x + 40, // Center of boss (approx)
            y: y + 40,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            size: Math.random() * 8 + 5,
            color: ['#8e44ad', '#9b59b6', '#ffffff', '#ffd700'][Math.floor(Math.random() * 4)], // Purple/Gold theme for boss
            alpha: 1,
            life: 100
        });
    }

    setTimeout(() => winGame(), 1500); // Delay win to show explosion
}

function updateLevelDisplay() {
    const display = document.getElementById('levelDisplay');
    if (display) {
        const name = game.levelData[game.currentLevel].name;
        display.textContent = `Level ${game.currentLevel}: ${name}`;
    }
}

// Win game
function winGame() {
    const credits = document.getElementById('credits');
    credits.style.display = 'flex'; // Show credits
}

// Shooting mechanics
function shoot(targetX, targetY) {
    // Unlimited Ammo - No decrement

    const playerCenterX = game.player.x + game.player.width / 2;
    const playerCenterY = game.player.y + game.player.height / 2;

    // Calculate angle to target
    const dx = targetX - playerCenterX;
    const dy = targetY - playerCenterY;
    const angle = Math.atan2(dy, dx);

    // Calculate gun tip position (offset from player center)
    const gunLength = 35;
    const gunTipX = playerCenterX + Math.cos(angle) * gunLength;
    const gunTipY = playerCenterY + Math.sin(angle) * gunLength;

    // Create bullet
    const bulletSpeed = 10;
    game.bullets.push({
        x: gunTipX,
        y: gunTipY,
        vx: Math.cos(angle) * bulletSpeed,
        vy: Math.sin(angle) * bulletSpeed,
        size: 3,
        damage: 10, // Reduced damage
        distance: 0
    });

    // Muzzle flash particles at gun tip
    for (let i = 0; i < 15; i++) {
        const spread = (Math.random() - 0.5) * 0.5;
        game.particles.push({
            x: gunTipX,
            y: gunTipY,
            vx: Math.cos(angle + spread) * (Math.random() * 6 + 4),
            vy: Math.sin(angle + spread) * (Math.random() * 6 + 4),
            size: Math.random() * 4 + 2,
            color: ['#ff6b00', '#ffaa00', '#fff'][Math.floor(Math.random() * 3)],
            alpha: 1,
            life: 15
        });
    }
}

function updateAmmoDisplay() {
    const display = document.getElementById('ammoDisplay');
    if (display) {
        if (game.player.hasGun) {
            display.textContent = 'Ammo: ∞';
        } else {
            display.textContent = '';
        }
    }
}

// Attack nearby guard
function attackNearbyGuard() {
    for (const npc of game.npcs) {
        if (npc.type === 'guard' && isNear(game.player, npc, 60)) {
            const damage = 15;
            npc.health = Math.max(0, npc.health - damage);

            // Visual feedback
            // Removed filter effect as requested
            // const canvas = game.canvas;
            // canvas.style.filter = 'brightness(1.2)';
            // setTimeout(() => canvas.style.filter = 'brightness(1)', 100);

            if (npc.health <= 0) {
                // Guard defeated
                const index = game.npcs.indexOf(npc);
                game.npcs.splice(index, 1);

                // Check quests
                if (game.currentQuest === 'Defeat the Guard') {
                    completeQuest(2);
                    game.currentQuest = 'Enter the Door';
                    updateQuest();
                }
            }
            return;
        }
    }
}

// Global Event Listeners for Escape and Space
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && game.dialogueActive) {
        document.getElementById('dialogue').classList.remove('active');
        game.dialogueActive = false;
        game.currentNPC = null;
    }

    // Attack with Space
    if (e.key === ' ' && !game.dialogueActive) {
        e.preventDefault();
        attackNearbyGuard();
    }
});

// Player takes damage
function attackPlayer(damage) {
    game.player.health = Math.max(0, game.player.health - damage);
    updateHealthBar();

    // Screen flash - removed
    // const canvas = game.canvas;
    // canvas.style.filter = 'brightness(0.7) sepia(1) hue-rotate(-50deg)';
    // setTimeout(() => canvas.style.filter = 'brightness(1)', 150);

    if (game.player.health <= 0) {
        alert('You were captured! Game Over.');
        location.reload();
    }
}

// Start game when page loads
window.onload = init;
