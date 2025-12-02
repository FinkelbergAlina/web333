// ============================================
// NEXUS - Cyberpunk Platformer Game
// ============================================
// Created with ChatGPT & DeepSeek
// Development Time: ~2 hours
// ============================================

const canvas = document.getElementById("gameCanvas")
const ctx = canvas.getContext("2d")

// Установка размера канвас
canvas.width = 1200
canvas.height = 600

// ============================================
// GAME STATE
// ============================================
const gameState = {
  isRunning: false,
  isPaused: false,
  currentLevel: 1,
  score: 0,
  health: 100,
  crystalsCollected: 0,
  maxLevels: 3,
}

// ============================================
// VECTOR CLASS
// ============================================
class Vector {
  constructor(x = 0, y = 0) {
    this.x = x
    this.y = y
  }

  add(v) {
    return new Vector(this.x + v.x, this.y + v.y)
  }

  subtract(v) {
    return new Vector(this.x - v.x, this.y - v.y)
  }

  multiply(scalar) {
    return new Vector(this.x * scalar, this.y * scalar)
  }

  magnitude() {
    return Math.sqrt(this.x * this.x + this.y * this.y)
  }

  distance(v) {
    return this.subtract(v).magnitude()
  }
}

// ============================================
// PLAYER CLASS
// ============================================
class Player {
  constructor(x, y) {
    this.pos = new Vector(x, y)
    this.vel = new Vector(0, 0)
    this.acc = new Vector(0, 0)
    this.width = 30
    this.height = 40
    this.speed = 5
    this.jumpPower = 12
    this.isJumping = false
    this.isFacingRight = true
    this.animationFrame = 0
    this.health = 100
    this.invulnerableTime = 0
  }

  update() {
    // Гравитация
    this.acc.y = 0.6

    // Применение ускорения
    this.vel.x *= 0.9 // Трение
    this.vel = this.vel.add(this.acc)

    // Лимит скорости падения
    if (this.vel.y > 15) {
      this.vel.y = 15
    }

    // Обновление позиции
    this.pos = this.pos.add(this.vel)

    // Граница экрана
    if (this.pos.x < 0) this.pos.x = 0
    if (this.pos.x + this.width > canvas.width) {
      this.pos.x = canvas.width - this.width
    }

    // Падение с карты
    if (this.pos.y > canvas.height) {
      this.takeDamage(50)
      this.respawn()
    }

    // Инвулнерабельность
    if (this.invulnerableTime > 0) {
      this.invulnerableTime--
    }

    this.animationFrame = (this.animationFrame + 1) % 20
  }

  jump() {
    if (!this.isJumping) {
      this.vel.y = -this.jumpPower
      this.isJumping = true
    }
  }

  moveLeft() {
    this.vel.x = -this.speed
    this.isFacingRight = false
  }

  moveRight() {
    this.vel.x = this.speed
    this.isFacingRight = true
  }

  takeDamage(amount) {
    if (this.invulnerableTime === 0) {
      this.health -= amount
      this.invulnerableTime = 60 // 1 секунда инвулнерабельности
    }
  }

  respawn() {
    this.pos = new Vector(50, 100)
    this.vel = new Vector(0, 0)
  }

  draw() {
    const isBlinking = this.invulnerableTime > 0 && Math.floor(this.invulnerableTime / 5) % 2 === 0
    if (isBlinking) return

    // Тело
    ctx.fillStyle = "#00d9ff"
    ctx.shadowBlur = 20
    ctx.shadowColor = "rgba(0, 217, 255, 0.6)"
    ctx.fillRect(this.pos.x, this.pos.y, this.width, this.height)

    // Свечение
    ctx.strokeStyle = "rgba(0, 217, 255, 0.3)"
    ctx.lineWidth = 2
    ctx.strokeRect(this.pos.x - 2, this.pos.y - 2, this.width + 4, this.height + 4)

    // Глаза
    ctx.fillStyle = "#ff006e"
    const eyeY = this.pos.y + 12
    const eyeSize = 4
    if (this.isFacingRight) {
      ctx.fillRect(this.pos.x + 10, eyeY, eyeSize, eyeSize)
      ctx.fillRect(this.pos.x + 18, eyeY, eyeSize, eyeSize)
    } else {
      ctx.fillRect(this.pos.x + this.width - 18, eyeY, eyeSize, eyeSize)
      ctx.fillRect(this.pos.x + this.width - 10, eyeY, eyeSize, eyeSize)
    }

    ctx.shadowBlur = 0
  }

  getRect() {
    return {
      x: this.pos.x,
      y: this.pos.y,
      width: this.width,
      height: this.height,
    }
  }
}

// ============================================
// PLATFORM CLASS
// ============================================
class Platform {
  constructor(x, y, width, height, type = "normal", color = "#8338ec") {
    this.x = x
    this.y = y
    this.width = width
    this.height = height
    this.type = type // 'normal', 'moving', 'breakable', 'spike'
    this.color = color
    this.moveSpeed = 2
    this.moveRange = 100
    this.originalX = x
    this.originalY = y
    this.direction = 1
    this.health = type === "breakable" ? 1 : 0
    this.broken = false
  }

  update() {
    if (this.type === "moving") {
      this.x += this.moveSpeed * this.direction
      if (this.x - this.originalX > this.moveRange || this.x - this.originalX < -this.moveRange) {
        this.direction *= -1
      }
    }
  }

  draw() {
    if (this.broken && this.type === "breakable") return

    ctx.fillStyle = this.color
    ctx.shadowBlur = 15
    ctx.shadowColor = `rgba(${this.getRGBFromColor()}, 0.5)`
    ctx.fillRect(this.x, this.y, this.width, this.height)

    // Граница
    ctx.strokeStyle = "rgba(255, 255, 255, 0.3)"
    ctx.lineWidth = 2
    ctx.strokeRect(this.x, this.y, this.width, this.height)

    // Линии деления
    if (this.width > 60) {
      ctx.strokeStyle = "rgba(255, 255, 255, 0.1)"
      ctx.lineWidth = 1
      for (let i = 30; i < this.width; i += 30) {
        ctx.beginPath()
        ctx.moveTo(this.x + i, this.y)
        ctx.lineTo(this.x + i, this.y + this.height)
        ctx.stroke()
      }
    }

    ctx.shadowBlur = 0
  }

  getRGBFromColor() {
    const hex = this.color.replace("#", "")
    const r = Number.parseInt(hex.substring(0, 2), 16)
    const g = Number.parseInt(hex.substring(2, 4), 16)
    const b = Number.parseInt(hex.substring(4, 6), 16)
    return `${r}, ${g}, ${b}`
  }

  getRect() {
    return {
      x: this.x,
      y: this.y,
      width: this.width,
      height: this.height,
    }
  }
}

// ============================================
// CRYSTAL CLASS (Предметы для сбора)
// ============================================
class Crystal {
  constructor(x, y) {
    this.x = x
    this.y = y
    this.size = 12
    this.rotation = 0
    this.collected = false
    this.pulse = 0
  }

  update() {
    this.rotation += 0.1
    this.pulse = Math.sin(Date.now() / 300) * 5
  }

  draw() {
    if (this.collected) return

    ctx.save()
    ctx.translate(this.x, this.y)
    ctx.rotate(this.rotation)

    // Основной кристалл
    ctx.fillStyle = "#00d9ff"
    ctx.shadowBlur = 20
    ctx.shadowColor = "rgba(0, 217, 255, 0.8)"

    ctx.beginPath()
    for (let i = 0; i < 5; i++) {
      const angle = (i * 4 * Math.PI) / 5 - Math.PI / 2
      const x = Math.cos(angle) * (this.size + this.pulse)
      const y = Math.sin(angle) * (this.size + this.pulse)
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.closePath()
    ctx.fill()

    ctx.restore()
  }

  getRect() {
    return {
      x: this.x - this.size,
      y: this.y - this.size,
      width: this.size * 2,
      height: this.size * 2,
    }
  }
}

// ============================================
// ENEMY CLASS
// ============================================
class Enemy {
  constructor(x, y, patrolDistance = 150) {
    this.pos = new Vector(x, y)
    this.vel = new Vector(0, 0)
    this.acc = new Vector(0, 0)
    this.width = 25
    this.height = 25
    this.speed = 2
    this.patrolDistance = patrolDistance
    this.direction = 1
    this.originalX = x
    this.seeingDistance = 200
    this.seesPlayer = false
  }

  update(player) {
    // Гравитация
    this.acc.y = 0.6
    this.vel = this.vel.add(this.acc)

    if (this.vel.y > 15) {
      this.vel.y = 15
    }

    // Проверка видимости игрока
    const distToPlayer = this.pos.distance(player.pos)
    this.seesPlayer = distToPlayer < this.seeingDistance

    if (this.seesPlayer) {
      // Преследование
      if (player.pos.x > this.pos.x) {
        this.vel.x = this.speed
        this.direction = 1
      } else {
        this.vel.x = -this.speed
        this.direction = -1
      }
    } else {
      // Патрулирование
      this.vel.x = this.speed * this.direction

      if (this.pos.x - this.originalX > this.patrolDistance || this.pos.x - this.originalX < -this.patrolDistance) {
        this.direction *= -1
      }
    }

    this.pos = this.pos.add(this.vel)

    // Граница
    if (this.pos.x < 0) this.direction = 1
    if (this.pos.x + this.width > canvas.width) this.direction = -1
  }

  draw() {
    ctx.fillStyle = this.seesPlayer ? "#ff006e" : "#ff6b35"
    ctx.shadowBlur = 15
    ctx.shadowColor = this.seesPlayer ? "rgba(255, 0, 110, 0.6)" : "rgba(255, 107, 53, 0.6)"

    // Тело
    ctx.beginPath()
    ctx.moveTo(this.pos.x + this.width / 2, this.pos.y)
    ctx.lineTo(this.pos.x + this.width, this.pos.y + this.height / 2)
    ctx.lineTo(this.pos.x + this.width / 2, this.pos.y + this.height)
    ctx.lineTo(this.pos.x, this.pos.y + this.height / 2)
    ctx.closePath()
    ctx.fill()

    // Глаза
    ctx.fillStyle = "#ffd60a"
    ctx.beginPath()
    ctx.arc(this.pos.x + 10, this.pos.y + 10, 3, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(this.pos.x + this.width - 10, this.pos.y + 10, 3, 0, Math.PI * 2)
    ctx.fill()

    ctx.shadowBlur = 0
  }

  getRect() {
    return {
      x: this.pos.x,
      y: this.pos.y,
      width: this.width,
      height: this.height,
    }
  }
}

// ============================================
// PARTICLE CLASS
// ============================================
class Particle {
  constructor(x, y, vx, vy, life = 60, color = "#00d9ff") {
    this.x = x
    this.y = y
    this.vx = vx
    this.vy = vy
    this.life = life
    this.maxLife = life
    this.color = color
    this.size = 4
  }

  update() {
    this.x += this.vx
    this.y += this.vy
    this.vy += 0.2 // Гравитация
    this.life--
  }

  draw() {
    const alpha = this.life / this.maxLife
    ctx.fillStyle = this.color.replace(")", `, ${alpha})`).replace("rgb", "rgba")
    ctx.beginPath()
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2)
    ctx.fill()
  }

  isDead() {
    return this.life <= 0
  }
}

// ============================================
// LEVEL CLASS
// ============================================
class Level {
  constructor(levelNumber) {
    this.levelNumber = levelNumber
    this.platforms = []
    this.enemies = []
    this.crystals = []
    this.goal = null
    this.initialize()
  }

  initialize() {
    if (this.levelNumber === 1) this.createLevel1()
    else if (this.levelNumber === 2) this.createLevel2()
    else if (this.levelNumber === 3) this.createLevel3()
  }

  createLevel1() {
    // Пол
    this.platforms.push(new Platform(0, 550, canvas.width, 50, "normal", "#8338ec"))

    // Платформы
    this.platforms.push(new Platform(100, 480, 120, 15, "normal", "#8338ec"))
    this.platforms.push(new Platform(300, 420, 100, 15, "normal", "#8338ec"))
    this.platforms.push(new Platform(500, 360, 120, 15, "normal", "#8338ec"))
    this.platforms.push(new Platform(750, 300, 100, 15, "normal", "#8338ec"))
    this.platforms.push(new Platform(950, 240, 120, 15, "normal", "#8338ec"))

    // Движущиеся платформы
    this.platforms.push(new Platform(200, 300, 100, 15, "moving", "#ff6b35"))

    // Кристаллы
    this.crystals.push(new Crystal(150, 450))
    this.crystals.push(new Crystal(350, 390))
    this.crystals.push(new Crystal(550, 330))
    this.crystals.push(new Crystal(800, 270))
    this.crystals.push(new Crystal(1000, 210))

    // Враги
    this.enemies.push(new Enemy(400, 420, 100))
    this.enemies.push(new Enemy(800, 300, 120))

    // Конец уровня
    this.goal = { x: 1050, y: 200, width: 100, height: 30 }
  }

  createLevel2() {
    // Пол
    this.platforms.push(new Platform(0, 550, canvas.width, 50, "normal", "#8338ec"))

    // Более сложная конфигурация
    this.platforms.push(new Platform(50, 480, 80, 15, "normal", "#8338ec"))
    this.platforms.push(new Platform(180, 420, 80, 15, "normal", "#8338ec"))
    this.platforms.push(new Platform(150, 350, 150, 15, "moving", "#ff6b35"))
    this.platforms.push(new Platform(400, 380, 100, 15, "normal", "#8338ec"))
    this.platforms.push(new Platform(600, 320, 100, 15, "moving", "#ff6b35"))
    this.platforms.push(new Platform(800, 280, 80, 15, "normal", "#8338ec"))
    this.platforms.push(new Platform(950, 200, 150, 15, "normal", "#8338ec"))

    // Кристаллы
    this.crystals.push(new Crystal(100, 450))
    this.crystals.push(new Crystal(230, 390))
    this.crystals.push(new Crystal(230, 320))
    this.crystals.push(new Crystal(450, 350))
    this.crystals.push(new Crystal(650, 290))
    this.crystals.push(new Crystal(830, 250))
    this.crystals.push(new Crystal(1020, 170))

    // Враги (больше)
    this.enemies.push(new Enemy(100, 480, 80))
    this.enemies.push(new Enemy(450, 380, 120))
    this.enemies.push(new Enemy(650, 320, 100))
    this.enemies.push(new Enemy(900, 280, 100))

    this.goal = { x: 1050, y: 170, width: 80, height: 30 }
  }

  createLevel3() {
    // Пол
    this.platforms.push(new Platform(0, 550, canvas.width, 50, "normal", "#8338ec"))

    // Очень сложный уровень
    this.platforms.push(new Platform(30, 480, 60, 15, "normal", "#8338ec"))
    this.platforms.push(new Platform(130, 430, 70, 15, "moving", "#ff6b35"))
    this.platforms.push(new Platform(250, 380, 60, 15, "normal", "#8338ec"))
    this.platforms.push(new Platform(200, 310, 100, 15, "moving", "#ff6b35"))
    this.platforms.push(new Platform(400, 350, 80, 15, "normal", "#8338ec"))
    this.platforms.push(new Platform(550, 280, 100, 15, "moving", "#ff6b35"))
    this.platforms.push(new Platform(720, 340, 70, 15, "normal", "#8338ec"))
    this.platforms.push(new Platform(850, 260, 100, 15, "normal", "#8338ec"))
    this.platforms.push(new Platform(1000, 200, 70, 15, "moving", "#ff6b35"))

    // Много кристаллов
    const crystalPositions = [
      [80, 450],
      [180, 400],
      [300, 350],
      [250, 280],
      [450, 320],
      [600, 250],
      [770, 310],
      [900, 230],
      [1050, 170],
    ]
    crystalPositions.forEach((pos) => {
      this.crystals.push(new Crystal(pos[0], pos[1]))
    })

    // Много врагов
    this.enemies.push(new Enemy(80, 480, 70))
    this.enemies.push(new Enemy(200, 430, 100))
    this.enemies.push(new Enemy(350, 350, 120))
    this.enemies.push(new Enemy(550, 280, 100))
    this.enemies.push(new Enemy(750, 340, 100))
    this.enemies.push(new Enemy(900, 260, 100))

    this.goal = { x: 1040, y: 170, width: 70, height: 30 }
  }

  update(player) {
    this.platforms.forEach((p) => p.update())
    this.enemies.forEach((e) => e.update(player))
    this.crystals.forEach((c) => c.update())
  }

  draw() {
    this.platforms.forEach((p) => p.draw())
    this.crystals.forEach((c) => c.draw())
    this.enemies.forEach((e) => e.draw())

    // Рисование цели
    ctx.fillStyle = "#10b981"
    ctx.shadowBlur = 20
    ctx.shadowColor = "rgba(16, 185, 129, 0.6)"
    ctx.fillRect(this.goal.x, this.goal.y, this.goal.width, this.goal.height)

    // Флаг на цели
    ctx.strokeStyle = "#10b981"
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(this.goal.x + this.goal.width / 2, this.goal.y)
    ctx.lineTo(this.goal.x + this.goal.width / 2, this.goal.y - 20)
    ctx.stroke()

    ctx.fillStyle = "#ffd60a"
    ctx.beginPath()
    ctx.moveTo(this.goal.x + this.goal.width / 2, this.goal.y - 20)
    ctx.lineTo(this.goal.x + this.goal.width / 2 + 15, this.goal.y - 15)
    ctx.lineTo(this.goal.x + this.goal.width / 2, this.goal.y - 10)
    ctx.closePath()
    ctx.fill()

    ctx.shadowBlur = 0
  }
}

// ============================================
// COLLISION SYSTEM
// ============================================
function rectanglesColliding(rect1, rect2) {
  return (
    rect1.x < rect2.x + rect2.width &&
    rect1.x + rect1.width > rect2.x &&
    rect1.y < rect2.y + rect2.height &&
    rect1.y + rect1.height > rect2.y
  )
}

function checkPlayerPlatformCollision(player, platforms) {
  platforms.forEach((platform) => {
    const playerRect = player.getRect()
    const platformRect = platform.getRect()

    if (rectanglesColliding(playerRect, platformRect)) {
      // Падение на платформу сверху
      if (player.vel.y >= 0 && playerRect.y + playerRect.height - player.vel.y <= platformRect.y + 5) {
        player.pos.y = platformRect.y - playerRect.height
        player.vel.y = 0
        player.isJumping = false

        // Звуковой эффект приземления
        playSound("land")
      }
      // Удар в голову
      else if (player.vel.y < 0 && playerRect.y + player.vel.y >= platformRect.y + platformRect.height - 5) {
        player.vel.y = 0
      }
    }
  })
}

function checkCrystalCollection(player, crystals) {
  crystals.forEach((crystal) => {
    if (!crystal.collected && rectanglesColliding(player.getRect(), crystal.getRect())) {
      crystal.collected = true
      gameState.score += 100
      gameState.crystalsCollected++

      // Частицы
      for (let i = 0; i < 10; i++) {
        const angle = (i / 10) * Math.PI * 2
        const speed = 3
        particles.push(
          new Particle(crystal.x, crystal.y, Math.cos(angle) * speed, Math.sin(angle) * speed, 40, "#00d9ff"),
        )
      }

      playSound("collect")
    }
  })
}

function checkEnemyCollision(player, enemies) {
  enemies.forEach((enemy) => {
    if (rectanglesColliding(player.getRect(), enemy.getRect())) {
      player.takeDamage(10)
      playSound("hit")
    }
  })
}

function checkGoalCollision(player, goal) {
  if (rectanglesColliding(player.getRect(), goal)) {
    return true
  }
  return false
}

// ============================================
// SOUND SYSTEM
// ============================================
const sounds = {
  collect: null,
  jump: null,
  hit: null,
  land: null,
}

function playSound(soundName) {
  // В реальной игре здесь была бы логика воспроизведения звука
  // Пока оставляем пустой для демонстрации
}

// ============================================
// GAME MANAGER
// ============================================
let player
let currentLevel
let particles = []
const inputHandler = {
  keys: {},
}

document.addEventListener("keydown", (e) => {
  inputHandler.keys[e.key.toLowerCase()] = true

  if (e.key === " ") {
    e.preventDefault()
    if (gameState.isRunning && !gameState.isPaused) {
      player.jump()
      playSound("jump")
    }
  }

  if (e.key === "p" || e.key === "P") {
    if (gameState.isRunning) {
      gameState.isPaused = !gameState.isPaused
      updatePauseMenu()
    }
  }
})

document.addEventListener("keyup", (e) => {
  inputHandler.keys[e.key.toLowerCase()] = false
})

function updateInput() {
  if (gameState.isRunning && !gameState.isPaused) {
    if (inputHandler.keys["a"] || inputHandler.keys["arrowleft"]) {
      player.moveLeft()
    }
    if (inputHandler.keys["d"] || inputHandler.keys["arrowright"]) {
      player.moveRight()
    }
  }
}

function startGame() {
  gameState.isRunning = true
  gameState.isPaused = false
  gameState.currentLevel = 1
  gameState.score = 0
  gameState.health = 100
  gameState.crystalsCollected = 0

  loadLevel(1)
  updateHUD()

  document.getElementById("mainMenu").classList.remove("active")
  document.getElementById("pauseMenu").classList.remove("active")
  document.getElementById("levelComplete").classList.remove("active")
  document.getElementById("gameOver").classList.remove("active")
}

function loadLevel(levelNumber) {
  gameState.currentLevel = levelNumber
  currentLevel = new Level(levelNumber)
  player = new Player(50, 100)
  particles = []
  updateHUD()
}

function updateHUD() {
  document.getElementById("score").textContent = gameState.score
  document.getElementById("level").textContent = gameState.currentLevel
  document.getElementById("health").textContent = gameState.health
}

function updatePauseMenu() {
  if (gameState.isPaused) {
    document.getElementById("pauseMenu").classList.add("active")
  } else {
    document.getElementById("pauseMenu").classList.remove("active")
  }
}

function showLevelComplete() {
  gameState.isRunning = false
  document.getElementById("completeScore").textContent = gameState.score
  document.getElementById("completeCrystals").textContent = gameState.crystalsCollected
  document.getElementById("levelComplete").classList.add("active")
}

function showGameOver() {
  gameState.isRunning = false
  document.getElementById("finalScore").textContent = gameState.score
  document.getElementById("gameOver").classList.add("active")
}

// ============================================
// MAIN GAME LOOP
// ============================================
function update() {
  if (!gameState.isRunning || gameState.isPaused) return

  updateInput()

  player.update()
  currentLevel.update(player)

  // Проверка коллизий
  checkPlayerPlatformCollision(player, currentLevel.platforms)
  checkCrystalCollection(player, currentLevel.crystals)
  checkEnemyCollision(player, currentLevel.enemies)

  // Обновление частиц
  particles = particles.filter((p) => !p.isDead())
  particles.forEach((p) => p.update())

  // Проверка здоровья
  if (player.health <= 0) {
    showGameOver()
    return
  }

  // Проверка цели
  if (checkGoalCollision(player, currentLevel.goal)) {
    if (gameState.currentLevel < gameState.maxLevels) {
      showLevelComplete()
    } else {
      // Финальная победа
      gameState.score += 500 // Бонус за завершение
      showGameOver()
    }
  }

  gameState.health = player.health
  updateHUD()
}

function draw() {
  // Очистка канваса
  ctx.fillStyle = "#0a0e27"
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  // Фоновый эффект сетки
  ctx.strokeStyle = "rgba(0, 217, 255, 0.05)"
  ctx.lineWidth = 1
  for (let i = 0; i < canvas.width; i += 40) {
    ctx.beginPath()
    ctx.moveTo(i, 0)
    ctx.lineTo(i, canvas.height)
    ctx.stroke()
  }
  for (let i = 0; i < canvas.height; i += 40) {
    ctx.beginPath()
    ctx.moveTo(0, i)
    ctx.lineTo(canvas.width, i)
    ctx.stroke()
  }

  if (gameState.isRunning) {
    currentLevel.draw()
    player.draw()
    particles.forEach((p) => p.draw())

    // Информация об уровне
    ctx.fillStyle = "rgba(255, 255, 255, 0.5)"
    ctx.font = '12px "Courier New"'
    ctx.fillText(`Level ${gameState.currentLevel}`, 20, 30)
  }
}

function gameLoop() {
  update()
  draw()
  requestAnimationFrame(gameLoop)
}

// ============================================
// UI EVENTS
// ============================================
document.getElementById("startBtn").addEventListener("click", () => {
  startGame()
})

document.getElementById("creditsBtn").addEventListener("click", () => {
  document.getElementById("mainMenu").classList.remove("active")
  document.getElementById("creditsScreen").classList.add("active")
})

document.getElementById("backFromCreditsBtn").addEventListener("click", () => {
  document.getElementById("creditsScreen").classList.remove("active")
  document.getElementById("mainMenu").classList.add("active")
})

document.getElementById("resumeBtn").addEventListener("click", () => {
  gameState.isPaused = false
  updatePauseMenu()
})

document.getElementById("restartBtn").addEventListener("click", () => {
  gameState.isPaused = false
  updatePauseMenu()
  loadLevel(gameState.currentLevel)
  gameState.isRunning = true
})

document.getElementById("mainMenuBtn").addEventListener("click", () => {
  gameState.isRunning = false
  gameState.isPaused = false
  updatePauseMenu()
  document.getElementById("pauseMenu").classList.remove("active")
  document.getElementById("mainMenu").classList.add("active")
})

document.getElementById("nextLevelBtn").addEventListener("click", () => {
  document.getElementById("levelComplete").classList.remove("active")
  if (gameState.currentLevel < gameState.maxLevels) {
    loadLevel(gameState.currentLevel + 1)
    gameState.isRunning = true
  } else {
    document.getElementById("mainMenu").classList.add("active")
  }
})

document.getElementById("restartGameBtn").addEventListener("click", () => {
  document.getElementById("gameOver").classList.remove("active")
  startGame()
})

document.getElementById("mainMenuBtn2").addEventListener("click", () => {
  document.getElementById("gameOver").classList.remove("active")
  document.getElementById("mainMenu").classList.add("active")
})

// ============================================
// ИНИЦИАЛИЗАЦИЯ
// ============================================
window.addEventListener("load", () => {
  // Показываем главное меню
  document.getElementById("mainMenu").classList.add("active")

  // Запускаем игровой цикл
  gameLoop()
})
