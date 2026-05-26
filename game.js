const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    pixelArt: true,

    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 500 },
            debug: false
        }
    },

    scene: {
        preload,
        create,
        update
    }
};

const game = new Phaser.Game(config);

let player;
let stars;
let bombs;
let platforms;
let cursors;

let score = 0;
let scoreText;
let gameOver = false;

function preload() {

    this.load.image('sky', 'assets/sky.png');
    this.load.image('ground', 'assets/platform.png');
    this.load.image('star', 'assets/star.png');
    this.load.image('bomb', 'assets/bomb.png');

    this.load.audio('collect', 'assets/collect.mp3');

    this.load.spritesheet('dude',
        'assets/dude.png',
        {
            frameWidth: 32,
            frameHeight: 48
        }
    );
}

function create() {

    // Background
    // Background dipaksa memenuhi ukuran layar game
this.add.image(400, 300, 'sky').setDisplaySize(800, 600).setScrollFactor(0);

this.cameras.main.setBounds(0, 0, 800, 600);

    // Platforms
    platforms = this.physics.add.staticGroup();

    platforms.create(400, 568, 'ground')
        .setScale(2)
        .refreshBody();

    platforms.create(600, 400, 'ground');
    platforms.create(50, 250, 'ground');
    platforms.create(750, 220, 'ground');

    // Player
    player = this.physics.add.sprite(100, 450, 'dude');

    player.setBounce(0.2);
    player.setCollideWorldBounds(true);
    player.setScale(1.5);

    // Animation
    this.anims.create({
        key: 'left',
        frames: this.anims.generateFrameNumbers('dude', {
            start: 0,
            end: 3
        }),
        frameRate: 10,
        repeat: -1
    });

    this.anims.create({
        key: 'turn',
        frames: [{ key: 'dude', frame: 4 }],
        frameRate: 20
    });

    this.anims.create({
        key: 'right',
        frames: this.anims.generateFrameNumbers('dude', {
            start: 5,
            end: 8
        }),
        frameRate: 10,
        repeat: -1
    });

    // Keyboard
    cursors = this.input.keyboard.createCursorKeys();
    this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

    // Stars
    stars = this.physics.add.group({
        key: 'star',
        repeat: 11,
        setXY: {
            x: 12,
            y: 0,
            stepX: 70
        }
    });

    stars.children.iterate(function (child) {

        child.setBounceY(
            Phaser.Math.FloatBetween(0.4, 0.8)
        );

        child.setScale(3);

        child.angle = Phaser.Math.Between(0, 360);

    });

    // Bombs
    bombs = this.physics.add.group();

    // Score text
    scoreText = this.add.text(16, 16,
        '⭐ Score: 0',
        {
            fontSize: '32px',
            fill: '#ffffff',
            fontStyle: 'bold'
        }
    );

    scoreText.setScrollFactor(0);

    // Collider
    this.physics.add.collider(player, platforms);
    this.physics.add.collider(stars, platforms);
    this.physics.add.collider(bombs, platforms);

    // Overlap
    this.physics.add.overlap(
        player,
        stars,
        collectStar,
        null,
        this
    );

    this.physics.add.collider(
        player,
        bombs,
        hitBomb,
        null,
        this
    );

    // Camera
    this.cameras.main.startFollow(player, true, 0.08, 0.08);
}

function update() {

    if (gameOver) {
        if (Phaser.Input.Keyboard.JustDown(this.spaceKey)) {
            // Reset status variabel ke awal
            gameOver = false;
            score = 0; 
            
            // Perintah untuk memulai ulang Scene ini dari awal
            this.scene.restart();
        }
        return;
    }

    // Left
    if (cursors.left.isDown) {

        player.setVelocityX(-220);
        player.anims.play('left', true);

    }

    // Right
    else if (cursors.right.isDown) {

        player.setVelocityX(220);
        player.anims.play('right', true);

    }

    // Idle
    else {

        player.setVelocityX(0);
        player.anims.play('turn');

    }

    // Jump
    if (cursors.up.isDown &&
        player.body.touching.down) {

        player.setVelocityY(-450);

    }

    // Rotate stars
    stars.children.iterate(function (star) {

        star.angle += 1;

    });
}

function collectStar(player, star) {

    player.scene.sound.play('collect');

    player.scene.cameras.main.shake(100, 0.005);

    star.disableBody(true, true);

    score += 10;

    scoreText.setText(`⭐ Score: ${score}`);

    // WIN
    // WIN (Ubah batas skor agar bom sempat muncul di gelombang bintang berikutnya)
if (score >= 500) { // <--- Diubah dari 120 menjadi 240

    gameOver = true;

    // hentikan player
    player.setVelocityX(0);
    player.setVelocityY(0);

    // animasi diam
    player.anims.play('turn');

    player.scene.add.text(
        250,
        250,
        'YOU WIN!',
        {
            fontSize: '64px',
            fill: '#ffff00',
            fontStyle: 'bold'
        }
    ).setScrollFactor(0); // Tambahkan ini juga agar tulisan WIN mengikuti kamera
    player.scene.add.text(
    400,
    330,
    'Tekan SPACE untuk Main Lagi',
    {
        fontSize: '24px',
        fill: '#ffffff',
        fontStyle: 'bold'
    }
).setOrigin(0.5).setScrollFactor(0);
}

    // Respawn stars
    if (stars.countActive(true) === 0) {

        stars.children.iterate(function (child) {

            child.enableBody(
                true,
                child.x,
                0,
                true,
                true
            );

        });

        // Spawn bomb
        const x = (player.x < 400)
            ? Phaser.Math.Between(400, 800)
            : Phaser.Math.Between(0, 400);

        const bomb = bombs.create(x, 16, 'bomb');

        bomb.setBounce(1);
        bomb.setCollideWorldBounds(true);
        bomb.setVelocity(
            Phaser.Math.Between(-200, 200),
            20
        );
    }
}

function hitBomb(player, bomb) {

    this.physics.pause();

    player.setTint(0xff0000);

    player.anims.play('turn');

    gameOver = true;

    this.add.text(
        400,
        250,
        'GAME OVER',
        {
            fontSize: '64px',
            fill: '#ff0000',
            fontStyle: 'bold'
        }
    ).setOrigin(0.5);
    // Tambahkan teks instruksi di bawah tulisan GAME OVER
this.add.text(
    400,
    330,
    'Tekan SPACE untuk Main Lagi',
    {
        fontSize: '24px',
        fill: '#ffffff',
        fontStyle: 'bold'
    }
).setOrigin(0.5);

    this.cameras.main.shake(300, 0.02);
}