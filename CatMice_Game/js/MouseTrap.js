// MouseTrap is een val op de vloer. Het ERFT van Entity.
// De kat verliest een leven als hij erop stapt, een muis gaat er dood aan.
class MouseTrap extends Entity {

    constructor(x, y) {
        super(x, y, 30, 0, "🪤");
        this.scale = 2;
        this.anchorX = 16;
        this.anchorY = 16;
        this.lifetime = 900;     // blijft 15 seconden liggen
        this.removable = false;  // true = de val is dichtgeklapt of verlopen

        this.setAnimations({
            idle: { src: "img/MouseTrap.png", frames: 1, speed: 1, vertical: true }
        }, "idle");
    }

    update() {
        this.lifetime--;
    }

    isExpired() {
        return this.lifetime <= 0;
    }

    // Knippert in de laatste 2 seconden, daarna verdwijnt hij
    draw(ctx) {
        if (this.lifetime < 120 && Math.floor(this.lifetime / 6) % 2 === 0) return;
        super.draw(ctx);
    }
}