// Cheese is een power-up. Het ERFT van Entity, dus animatie en tekenen
// zijn al geregeld. Hier staat alleen wat specifiek is voor kaas.
class Cheese extends Entity {

    constructor(x, y) {
        super(x, y, 30, 0, "🧀"); // speed 0: kaas beweegt niet
        this.scale = 2;
        this.anchorX = 16;
        this.anchorY = 16;
        this.lifetime = 600;     // frames dat de kaas blijft liggen (10 seconden)
        this.age = 0;            // telt omhoog, voor het op-en-neer bewegen
        this.removable = false;  // true = Game mag deze kaas weggooien

        // Kaas heeft maar 1 plaatje
        this.setAnimations({
            idle: { src: "img/Cheese.png", frames: 1, speed: 1, vertical: true }
        }, "idle");
    }

    update() {
        this.age++;
        this.lifetime--;
    }

    // Is de kaas te lang blijven liggen?
    isExpired() {
        return this.lifetime <= 0;
    }

    // OVERSCHRIJFT draw(): de kaas zweeft een beetje op en neer en knippert
    // in de laatste 2 seconden, zodat je ziet dat hij bijna weg is.
    draw(ctx) {
        if (this.lifetime < 120 && Math.floor(this.lifetime / 6) % 2 === 0) return;

        const baseY = this.y;
        this.y += Math.sin(this.age / 10) * 3; // schuif tijdelijk omhoog/omlaag
        super.draw(ctx);
        this.y = baseY;                        // zet hem weer terug voor de botsingen
    }
}