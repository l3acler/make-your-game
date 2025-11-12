// js/ui/menu.js
export class Menu {
    constructor({ onContinue, onRestart }) {
        this.onContinue = onContinue;
        this.onRestart = onRestart;
        this.visible = false;
    }

    show() {
        this.visible = true;
    }

    hide() {
        this.visible = false;
    }

    render(ctx) {
        if (!this.visible) return;
        ctx.fillStyle = "rgba(0,0,0,0.6)";
        ctx.fillRect(0, 0, 960, 540);
        ctx.fillStyle = "white";
        ctx.font = "32px Arial";
        ctx.fillText("PAUSED", 400, 250);
    }
}

