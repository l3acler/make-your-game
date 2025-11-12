// js/ui/hud.js
export class HUD {
    update(player, enemy) {
        this.playerHP = player.health;
        this.enemyHP = enemy.health;
    }

    render(ctx) {
        ctx.fillStyle = "green";
        ctx.fillRect(50, 30, this.playerHP * 2, 20);
        ctx.fillStyle = "red";
        ctx.fillRect(650, 30, this.enemyHP * 2, 20);
    }
}
