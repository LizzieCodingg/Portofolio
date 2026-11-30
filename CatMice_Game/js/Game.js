// Game is de "baas" van het spel: maakt objecten aan, luistert naar het
// toetsenbord, controleert botsingen, praat met het PHP-scorebord
// en draait de game loop.
class Game {

    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext("2d");

        // HTML-elementen voor het scorebord (staan in index.php)
        this.saveForm = document.getElementById("saveForm");
        this.nameInput = document.getElementById("nameInput");
        this.saveButton = document.getElementById("saveButton");
        this.scoreList = document.getElementById("scoreList");

        // De 4 plekken waar muizen binnenkomen (midden van elke rand)
        this.spawnPoints = [
            { x: 400, y: -20 },  // boven
            { x: 400, y: 620 },  // onder
            { x: -20, y: 300 },  // links
            { x: 820, y: 300 }   // rechts
        ];

        // Instellingen per level (de kat heeft speed 4).
        // Elk level heeft muizen-instellingen EN een Room (het uiterlijk).
        // spawnInterval = aantal frames tussen twee muizen (60 frames = 1 seconde)
        // killsNeeded = hoeveel muizen je moet verslaan om het level te halen
        this.levels = [
            {
                mouseSpeed: 2, spawnInterval: 90, killsNeeded: 50, fastChance: 0,
                room: new Room({
                    name: "Kitchen", pattern: "checker",
                    colorA: "#f3e6cc", colorB: "#e3b99a", holeColor: "#3a2418",
                    decorations: [
                        { emoji: "🍳", x: 730, y: 65,  size: 46 },
                        { emoji: "🥛", x: 70,  y: 540, size: 40 },
                        { emoji: "🍞", x: 735, y: 540, size: 40 },
                        { emoji: "🥫", x: 75,  y: 150, size: 36 }
                    ]
                })
            },
            {
                mouseSpeed: 2.5, spawnInterval: 75, killsNeeded: 75, fastChance: 0.1,
                room: new Room({
                    name: "Living Room", pattern: "planks",
                    colorA: "#c9a66b", colorB: "#bf9a5e", lineColor: "#a07f48",
                    holeColor: "#3a2418", rugColor: "#b5546a",
                    decorations: [
                        { emoji: "🪴", x: 735, y: 65,  size: 46 },
                        { emoji: "🛋️", x: 725, y: 540, size: 52 },
                        { emoji: "🧸", x: 70,  y: 540, size: 40 }
                    ]
                })
            },
            {
                mouseSpeed: 3, spawnInterval: 60, killsNeeded: 100, fastChance: 0.25,
                room: new Room({
                    name: "Attic", pattern: "planks",
                    colorA: "#8a7458", colorB: "#7d694f", lineColor: "#5f4e3a",
                    holeColor: "#241a10",
                    decorations: [
                        { emoji: "🕸️", x: 745, y: 55,  size: 48 },
                        { emoji: "📦", x: 725, y: 540, size: 46 },
                        { emoji: "🧳", x: 75,  y: 540, size: 42 }
                    ]
                })
            },
            {
                mouseSpeed: 3.5, spawnInterval: 60, killsNeeded: 150, fastChance: 0.5,
                room: new Room({
                    name: "Basement", pattern: "bricks",
                    colorA: "#6f7a86", colorB: "#5f6a76", lineColor: "#454e58",
                    holeColor: "#14181d",
                    decorations: [
                        { emoji: "🛢️", x: 735, y: 65,  size: 46 },
                        { emoji: "🍷", x: 70,  y: 540, size: 40 },
                        { emoji: "🪣", x: 735, y: 540, size: 42 }
                    ]
                })
            },
            {
                mouseSpeed: 4.5, spawnInterval: 120, killsNeeded: 200, fastChance: 0.75,
                room: new Room({
                    name: "Cheese Factory", pattern: "checker",
                    colorA: "#f6d44d", colorB: "#e8bd2e", holeColor: "#6b4a0a",
                    decorations: [
                        { emoji: "🧀", x: 735, y: 65,  size: 48 },
                        { emoji: "🧀", x: 70,  y: 540, size: 44 },
                        { emoji: "🧀", x: 735, y: 540, size: 52 },
                        { emoji: "🧀", x: 75,  y: 150, size: 38 }
                    ]
                })
            }
        ];

        // true = ingedrukt, false = losgelaten
        // WASD = bewegen, pijltjestoetsen = schieten
        this.keys = {
            w: false, a: false, s: false, d: false,
            arrowup: false, arrowdown: false, arrowleft: false, arrowright: false
        };

        // Duur van de overgang tussen levels, in frames (60 frames = 1 seconde):
        // eerst naar zwart faden, dan het level-scherm laten zien, dan weer terug faden.
        this.fadeOutFrames = 30;   // naar zwart
        this.holdFrames = 90;      // zwart scherm met "Level 2" erop
        this.fadeInFrames = 30;    // van zwart terug naar het spel
        this.transition = null;    // null = geen overgang bezig

        this.setupControls();

        // Klikken op de Opslaan-knop slaat de score op
        this.saveButton.addEventListener("click", () => this.saveScore());

        this.reset();      // zet alle spelgegevens op beginwaarden
        this.loadScores(); // haal het scorebord op uit PHP
    }

    // Zet het spel terug naar het begin (bij opstarten en opnieuw spelen)
    reset() {
        this.cat = new Cat(400, 300);
        this.score = 0;
        this.gameOver = false;
        this.won = false;          // true als je alle 5 levels gehaald hebt
        this.scoreSaved = false;
        this.saveForm.hidden = true;
        this.startLevel(0);        // begin bij level 1 (index 0)

        // Het spel begint met het level-scherm: we starten de overgang meteen
        // bij het zwarte deel (time = fadeOutFrames), dus zonder eerst te faden.
        this.transition = { time: this.fadeOutFrames, nextLevel: 0, switched: true };
    }

    // Start een level: ruimt de kamer op en zet alles op de beginwaarden.
    // Zo gebruiken we dezelfde code voor het begin van het spel en voor elk volgend level.
    startLevel(index) {
        this.currentLevel = index;
        this.levelKills = 0;       // hoeveel muizen heb je in dit level verslagen
        this.yarnBalls = [];       // alle kluwens die nu in de lucht zijn
        this.mice = [];            // alle muizen die nu rondlopen
        this.cheeses = [];         // alle kaas op de vloer
        this.traps = [];           // alle vallen op de vloer
        this.trapTimer = 600;      // frames tot de eerste val (10 seconden)
        this.spawnTimer = 60;      // eerste muis na 1 seconde
        this.cat.x = 400;          // de kat begint weer in het midden
        this.cat.y = 300;
    }

    // Wordt aangeroepen als er een muis verslagen is (kluwen of val).
    // Alles wat bij een kill hoort staat op 1 plek: punten en de teller voor het level.
    registerKill() {
        this.score += 10;
        this.levelKills++;
    }

    // Heb je genoeg muizen verslagen? Dan naar het volgende level, of gewonnen.
    checkLevelComplete() {
        const level = this.levels[this.currentLevel];
        if (this.levelKills < level.killsNeeded) return;

        this.score += 100; // bonus voor het halen van het level

        if (this.currentLevel >= this.levels.length - 1) {
            this.winGame();
        } else {
            // Niet meteen wisselen: eerst naar zwart faden (zie advanceTransition)
            this.transition = { time: 0, nextLevel: this.currentLevel + 1, switched: false };
        }
    }

    // Alle levels gehaald! Extra punten voor elk leven dat je over hebt.
    winGame() {
        this.score += this.cat.lives * 50;
        this.won = true;
        this.gameOver = true; // hergebruikt het game-over-scherm en het naamveld
        this.showSaveForm();
    }

    setupControls() {
        window.addEventListener("keydown", (e) => {
            // Typen in het naamveld mag het spel niet beinvloeden.
            // Enter in het naamveld slaat de score op.
            if (e.target === this.nameInput) {
                if (e.key === "Enter" && !e.repeat) this.saveScore();
                return;
            }

            const key = e.key.toLowerCase();
            if (key in this.keys) {
                this.keys[key] = true;
                e.preventDefault(); // voorkomt scrollen met de pijltjes
            }

            // Enter start een nieuw spel, maar pas nadat de score is opgeslagen
            if (e.key === "Enter" && !e.repeat && this.gameOver && this.scoreSaved) {
                this.reset();
            }
        });

        window.addEventListener("keyup", (e) => {
            const key = e.key.toLowerCase();
            if (key in this.keys) this.keys[key] = false;
        });
    }

    start() {
        this.loop();
    }

    // De game loop: wordt ongeveer 60x per seconde uitgevoerd
    loop() {
        this.update();
        this.draw();
        requestAnimationFrame(() => this.loop());
    }

    // Maakt een muis aan op een willekeurig spawnpunt van de 4
    spawnMouse() {
        const level = this.levels[this.currentLevel];
        const index = Math.floor(Math.random() * this.spawnPoints.length);
        const point = this.spawnPoints[index];

        this.mice.push(new Mouse(point.x, point.y, level.mouseSpeed));
    }

    // 12% kans dat een dode muis kaas achterlaat (maximaal 3 stukken tegelijk)
    maybeDropCheese(x, y) {
        if (this.cheeses.length >= 3) return;
        if (Math.random() < 0.12) {
            // Begrens de plek, zodat de kaas niet half buiten beeld ligt
            const cx = Math.max(30, Math.min(770, x));
            const cy = Math.max(30, Math.min(570, y));
            this.cheeses.push(new Cheese(cx, cy));
        }
    }

    // Legt een val op een willekeurige plek, niet te dicht bij de kat (maximaal 2)
    spawnTrap() {
        if (this.traps.length >= 2) return;
        for (let tries = 0; tries < 20; tries++) {
            const x = 60 + Math.random() * 680;
            const y = 80 + Math.random() * 440;
            if (Math.hypot(x - this.cat.x, y - this.cat.y) > 150) {
                this.traps.push(new MouseTrap(x, y));
                return;
            }
        }
    }

    update() {
        // Bij game over staat alles stil
        if (this.gameOver) return;

        // Tijdens de overgang tussen levels staat het spel stil
        if (this.transition) {
            this.advanceTransition();
            return;
        }

        this.cat.update(this.keys);

        // Schietrichting uit de pijltjestoetsen (rechts min links, onder min boven)
        const dirX = (this.keys.arrowright ? 1 : 0) - (this.keys.arrowleft ? 1 : 0);
        const dirY = (this.keys.arrowdown ? 1 : 0) - (this.keys.arrowup ? 1 : 0);

        // shoot() geeft een YarnBall terug, of null als de kat niet kan schieten
        const yarn = this.cat.shoot(dirX, dirY);
        if (yarn) this.yarnBalls.push(yarn);

        for (const ball of this.yarnBalls) {
            ball.update();
        }

        // Muizen laten spawnen: elke frame gaat de timer omlaag,
        // bij 0 komt er een nieuwe muis en begint de timer opnieuw.
        this.spawnTimer--;
        if (this.spawnTimer <= 0) {
            this.spawnMouse();
            this.spawnTimer = this.levels[this.currentLevel].spawnInterval;
        }

        for (const mouse of this.mice) {
            mouse.update(this.cat);
        }

        // Elke 10 seconden een nieuwe val
        this.trapTimer--;
        if (this.trapTimer <= 0) {
            this.spawnTrap();
            this.trapTimer = 600;
        }
        for (const cheese of this.cheeses) cheese.update();
        for (const trap of this.traps) trap.update();

        this.checkCollisions();

        // Gooi kluwens weg die buiten beeld zijn
        this.yarnBalls = this.yarnBalls.filter(ball => !ball.isOffscreen());
    }

    // Controleert alle botsingen in het spel
    checkCollisions() {
        // 1. Kluwen raakt muis: de kluwen verdwijnt, de muis krijgt een hit
        for (const ball of this.yarnBalls) {
            for (const mouse of this.mice) {
                if (mouse.hp > 0 && ball.collidesWith(mouse)) {
                    ball.x = -9999; // buiten beeld, wordt zo weggegooid
                    // hit() geeft true terug als de muis hierdoor doodgaat
                    if (mouse.hit()) {
                        this.registerKill();
                        this.maybeDropCheese(mouse.x, mouse.y); // soms laat hij kaas vallen
                    }
                    break; // een kluwen kan maar 1 muis raken
                }
            }
        }

        // 2. Muis raakt kat: de muis verdwijnt ALTIJD bij aanraking.
        // takeHit() in Cat checkt zelf of de kat onkwetsbaar is.
        for (const mouse of this.mice) {
            if (mouse.hp > 0 && mouse.collidesWith(this.cat)) {
                this.cat.takeHit();
                mouse.hp = 0;
                mouse.removable = true; // direct weg, geen sterf-animatie
            }
        }

        // 3. Kaas: de kat pakt het (leven of punten), een muis eet het op
        for (const cheese of this.cheeses) {
            if (cheese.collidesWith(this.cat)) {
                // heal() geeft false terug als de kat al vol leven heeft: dan krijgt hij punten
                if (!this.cat.heal()) this.score += 25;
                cheese.removable = true;
                continue;
            }
            for (const mouse of this.mice) {
                if (mouse.hp > 0 && cheese.collidesWith(mouse)) {
                    mouse.eat();
                    cheese.removable = true;
                    break;
                }
            }
        }

        // 4. Vallen: op de kat = leven kwijt, op een muis = die gaat dood
        for (const trap of this.traps) {
            if (trap.collidesWith(this.cat)) {
                this.cat.takeHit();
                trap.removable = true;
                continue;
            }
            for (const mouse of this.mice) {
                if (mouse.hp > 0 && trap.collidesWith(mouse)) {
                    mouse.die();
                    this.registerKill();
                    trap.removable = true;
                    break;
                }
            }
        }

        // Een muis die doodgaat speelt eerst zijn animatie, pas daarna is hij removable
        this.mice = this.mice.filter(mouse => !mouse.removable);

        // Gooi opgepakte, opgegeten of verlopen kaas en vallen weg
        this.cheeses = this.cheeses.filter(c => !c.removable && !c.isExpired());
        this.traps = this.traps.filter(t => !t.removable && !t.isExpired());

        // Geen levens meer = game over. Omdat update() daarna stopt,
        // gebeurt dit maar 1x per spel.
        if (this.cat.lives <= 0) {
            this.gameOver = true;
            this.showSaveForm();
        } else {
            this.checkLevelComplete();
        }
    }

    // Toont het naamveld en zet de cursor erin
    showSaveForm() {
        this.saveForm.hidden = false;
        this.nameInput.value = "";
        this.nameInput.focus();
    }

    // Stuurt naam + score naar PHP (save_score.php) met fetch
    async saveScore() {
        if (this.scoreSaved) return; // voorkomt dubbel opslaan
        this.scoreSaved = true;

        try {
            await fetch("php/save_score.php", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name: this.nameInput.value, score: this.score })
            });
        } catch (error) {
            console.error("Score opslaan mislukt:", error);
        }

        this.saveForm.hidden = true;
        this.nameInput.blur(); // zodat Enter daarna het spel herstart
        this.loadScores();     // ververs het scorebord
    }

    // Haalt de top 10 op bij PHP (get_scores.php) en zet ze in de lijst
    async loadScores() {
        try {
            const response = await fetch("php/get_scores.php");
            const scores = await response.json();

            // Medailles voor de top 3, een pootje voor de rest
            const medals = ["🥇", "🥈", "🥉"];

            this.scoreList.innerHTML = "";
            scores.forEach((entry, index) => {
                const item = document.createElement("li");

                const name = document.createElement("span");
                name.textContent = (medals[index] || "🐾") + " " + entry.name;

                const points = document.createElement("span");
                points.className = "points";
                points.textContent = entry.score;

                item.appendChild(name);
                item.appendChild(points);
                this.scoreList.appendChild(item);
            });
        } catch (error) {
            console.error("Scorebord laden mislukt:", error);
        }
    }

    draw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // Eerst de kamer (vloer), dan vallen en kaas op de vloer,
        // daarna alles wat beweegt.
        this.levels[this.currentLevel].room.draw(this.ctx);
        for (const trap of this.traps) trap.draw(this.ctx);
        for (const cheese of this.cheeses) cheese.draw(this.ctx);

        for (const ball of this.yarnBalls) {
            ball.draw(this.ctx);
        }
        for (const mouse of this.mice) {
            mouse.draw(this.ctx);
        }
        this.cat.draw(this.ctx);

        this.drawHud();

        if (this.transition) {
            this.drawTransition();
        }

        if (this.gameOver) {
            this.drawGameOver();
        }
    }

    // Tekent score, levens en de naam van de kamer
    // (lichte tekst met donkere rand, zodat het op elke vloer leesbaar is)
    drawHud() {
        this.ctx.font = "28px Fredoka, Arial";
        this.ctx.textBaseline = "top";
        this.ctx.lineJoin = "round";
        this.ctx.lineWidth = 5;
        this.ctx.strokeStyle = "rgba(43, 27, 10, 0.85)";
        this.ctx.fillStyle = "#fff4de";

        this.ctx.textAlign = "left";
        this.ctx.strokeText("Score: " + this.score, 15, 12);
        this.ctx.fillText("Score: " + this.score, 15, 12);
        this.ctx.fillText("❤️".repeat(Math.max(0, this.cat.lives)), 15, 48);

        // Levelnaam rechtsboven
        const room = this.levels[this.currentLevel].room;
        const label = "Level " + (this.currentLevel + 1) + ": " + room.name;
        this.ctx.textAlign = "right";
        this.ctx.strokeText(label, 785, 12);
        this.ctx.fillText(label, 785, 12);

        // Voortgang van het level: verslagen muizen / benodigd
        const progress = "Mice: " + this.levelKills + "/" + this.levels[this.currentLevel].killsNeeded;
        this.ctx.strokeText(progress, 785, 48);
        this.ctx.fillText(progress, 785, 48);
    }

    // Telt de overgang een frame verder. Zodra het scherm helemaal zwart is,
    // wisselen we ongezien naar het nieuwe level (kamer, muizen, enzovoort).
    advanceTransition() {
        const t = this.transition;
        t.time++;

        if (!t.switched && t.time >= this.fadeOutFrames) {
            this.startLevel(t.nextLevel);
            t.switched = true;
        }

        // Klaar? Dan gaat het spel weer verder
        if (t.time >= this.fadeOutFrames + this.holdFrames + this.fadeInFrames) {
            this.transition = null;
        }
    }

    // Tekent het zwarte scherm met "Level 2" en de naam van de kamer.
    // alpha is hoe zwart het scherm is: 0 = niks te zien, 1 = helemaal zwart.
    drawTransition() {
        const t = this.transition;
        const holdEnd = this.fadeOutFrames + this.holdFrames;

        let alpha;
        if (t.time < this.fadeOutFrames) {
            alpha = t.time / this.fadeOutFrames;                   // naar zwart
        } else if (t.time < holdEnd) {
            alpha = 1;                                             // helemaal zwart
        } else {
            alpha = 1 - (t.time - holdEnd) / this.fadeInFrames;    // terug naar het spel
        }
        alpha = Math.max(0, Math.min(1, alpha));

        this.ctx.globalAlpha = alpha;
        this.ctx.fillStyle = "#000";
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // De tekst faadt mee met het zwart, en laat het level zien waar we naartoe gaan
        const room = this.levels[t.nextLevel].room;
        this.ctx.fillStyle = "#fff4de";
        this.ctx.textAlign = "center";
        this.ctx.textBaseline = "middle";
        this.ctx.font = "60px Fredoka, Arial";
        this.ctx.fillText("Level " + (t.nextLevel + 1), 400, 275);
        this.ctx.font = "36px Fredoka, Arial";
        this.ctx.fillText(room.name, 400, 335);

        this.ctx.globalAlpha = 1; // zet het terug, anders wordt alles daarna doorzichtig
    }

    // Donkere laag met tekst als het spel voorbij is
    drawGameOver() {
        this.ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        this.ctx.fillStyle = "#f2e8d5";
        this.ctx.textAlign = "center";
        this.ctx.textBaseline = "middle";
        this.ctx.font = "56px Fredoka, Arial";
        this.ctx.fillText(this.won ? "You win! 🎉" : "Game over", 400, 250);
        this.ctx.font = "30px Fredoka, Arial";
        this.ctx.fillText("Score: " + this.score, 400, 310);

        // De tekst eronder hangt af van of de score al is opgeslagen
        if (this.scoreSaved) {
            this.ctx.fillText("Press Enter to play again", 400, 360);
        } else {
            this.ctx.fillText("Enter your name below and press Enter", 400, 360);
        }
    }
}