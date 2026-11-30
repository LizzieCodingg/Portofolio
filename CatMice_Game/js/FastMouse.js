// FastMouse is een snelle, kleine muis. Het ERFT van Mouse, dus rennen, geraakt
// worden, doodgaan en kaas eten werkt al. We veranderen alleen wat anders is:
// sneller, kleiner, meer punten. Dat is het voordeel van overerving.
class FastMouse extends Mouse {

    constructor(x, y, speed) {
        // 1.5x zo snel als een gewone muis van dit level, maar nooit sneller dan 5.5.
        // super() maakt eerst een gewone muis, daarna passen we hem aan.
        super(x, y, Math.min(speed * 1.5, 5.5));

        this.size = 28;      // kleiner, dus ook een kleinere hitbox
        this.scale = 2;      // kleiner getekend dan een gewone muis (die heeft 3)
        this.points = 20;    // dubbele punten, want hij is moeilijker te raken
        this.emoji = "🐁";   // reserve-uiterlijk als de sprite niet laadt

        // Hier kun je later andere sprites voor de snelle muis invullen: verander
        // de bestandsnamen bij src. Dit zijn voorlopig dezelfde plaatjes als de
        // gewone muis, alleen rent hij met snellere pootjes (speed: 3 in plaats van 5).
        this.setAnimations({
            run:    { src: "img/MouseRun.png",    frames: 6, speed: 3, vertical: true },
            damage: { src: "img/MouseDamage.png", frames: 4, speed: 5, vertical: true, loop: false },
            die:    { src: "img/MouseDie.png",    frames: 6, speed: 6, vertical: true, loop: false },
            eat:    { src: "img/MouseEat.png",    frames: 5, speed: 6, vertical: true, loop: false }
        }, "run");
    }
}