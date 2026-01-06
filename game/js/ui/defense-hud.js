// js/ui/defense-hud.js
// ============================================================================
// DEFENSE SYSTEM HUD - Visual Feedback Components
// ============================================================================

import { DEFENSE_CONFIG, DEFENSE_STATE } from "../core/defense-system.js";

/**
 * Creates and manages the defense-related HUD elements
 * - Guard Meter bar
 * - Defense state indicators
 * - Perfect block / Parry feedback
 */
export class DefenseHUD {
  constructor(container, isPlayer = true) {
    this.container = container;
    this.isPlayer = isPlayer;
    this.elements = {};
    this.feedbackQueue = [];

    this.createElements();
    this.injectStyles();
  }

  createElements() {
    // Main defense HUD container
    this.elements.wrapper = document.createElement("div");
    this.elements.wrapper.className = `defense-hud ${
      this.isPlayer ? "player" : "enemy"
    }`;

    // Guard Meter
    this.elements.guardMeterContainer = document.createElement("div");
    this.elements.guardMeterContainer.className = "guard-meter-container";

    this.elements.guardMeterLabel = document.createElement("span");
    this.elements.guardMeterLabel.className = "guard-meter-label";
    this.elements.guardMeterLabel.textContent = "GUARD";

    this.elements.guardMeterOuter = document.createElement("div");
    this.elements.guardMeterOuter.className = "guard-meter-outer";

    this.elements.guardMeterInner = document.createElement("div");
    this.elements.guardMeterInner.className = "guard-meter-inner";

    this.elements.guardMeterValue = document.createElement("span");
    this.elements.guardMeterValue.className = "guard-meter-value";

    this.elements.guardMeterOuter.appendChild(this.elements.guardMeterInner);
    this.elements.guardMeterContainer.appendChild(
      this.elements.guardMeterLabel
    );
    this.elements.guardMeterContainer.appendChild(
      this.elements.guardMeterOuter
    );
    this.elements.guardMeterContainer.appendChild(
      this.elements.guardMeterValue
    );

    // Defense State Indicator
    this.elements.stateIndicator = document.createElement("div");
    this.elements.stateIndicator.className = "defense-state-indicator";

    // Feedback popup container
    this.elements.feedbackContainer = document.createElement("div");
    this.elements.feedbackContainer.className = "defense-feedback-container";

    // Cooldown indicators
    this.elements.cooldownContainer = document.createElement("div");
    this.elements.cooldownContainer.className = "cooldown-container";

    this.elements.backdashCooldown = this.createCooldownIcon("backdash", "⬅️");
    this.elements.rollCooldown = this.createCooldownIcon("roll", "🔄");
    this.elements.dodgeCooldown = this.createCooldownIcon("dodge", "💨");

    this.elements.cooldownContainer.appendChild(this.elements.backdashCooldown);
    this.elements.cooldownContainer.appendChild(this.elements.rollCooldown);
    this.elements.cooldownContainer.appendChild(this.elements.dodgeCooldown);

    // Assemble
    this.elements.wrapper.appendChild(this.elements.guardMeterContainer);
    this.elements.wrapper.appendChild(this.elements.stateIndicator);
    this.elements.wrapper.appendChild(this.elements.cooldownContainer);
    this.elements.wrapper.appendChild(this.elements.feedbackContainer);

    this.container.appendChild(this.elements.wrapper);
  }

  createCooldownIcon(type, emoji) {
    const icon = document.createElement("div");
    icon.className = `cooldown-icon cooldown-${type}`;
    icon.innerHTML = `<span class="cooldown-emoji">${emoji}</span><div class="cooldown-overlay"></div>`;
    return icon;
  }

  injectStyles() {
    if (document.getElementById("defense-hud-styles")) return;

    const style = document.createElement("style");
    style.id = "defense-hud-styles";
    style.textContent = `
      .defense-hud {
        position: absolute;
        display: flex;
        flex-direction: column;
        gap: 5px;
        z-index: 10;
        pointer-events: none;
      }
      
      .defense-hud.player {
        left: 20px;
        top: 95px;
      }
      
      .defense-hud.enemy {
        right: 20px;
        top: 95px;
        align-items: flex-end;
      }
      
      /* Guard Meter */
      .guard-meter-container {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      
      .defense-hud.enemy .guard-meter-container {
        flex-direction: row-reverse;
      }
      
      .guard-meter-label {
        font-size: 0.65rem;
        font-weight: bold;
        color: #88ccff;
        text-shadow: 0 0 5px rgba(136, 204, 255, 0.5);
        letter-spacing: 1px;
      }
      
      .guard-meter-outer {
        width: 120px;
        height: 10px;
        background: linear-gradient(180deg, #1a1a2e 0%, #0f0f1a 100%);
        border: 2px solid #334;
        border-radius: 3px;
        overflow: hidden;
        box-shadow: inset 0 2px 4px rgba(0,0,0,0.5);
      }
      
      .guard-meter-inner {
        height: 100%;
        width: 100%;
        background: linear-gradient(180deg, #44aaff 0%, #2266cc 50%, #1144aa 100%);
        transition: width 0.15s ease-out, background 0.3s;
        box-shadow: 0 0 10px rgba(68, 170, 255, 0.5);
      }
      
      .guard-meter-inner.danger {
        background: linear-gradient(180deg, #ff4444 0%, #cc2222 50%, #aa1111 100%);
        animation: guard-danger-pulse 0.3s ease-in-out infinite;
        box-shadow: 0 0 15px rgba(255, 68, 68, 0.8);
      }
      
      .guard-meter-inner.broken {
        width: 0% !important;
        background: #333;
      }
      
      .guard-meter-value {
        font-size: 0.6rem;
        color: #aaa;
        min-width: 25px;
      }
      
      @keyframes guard-danger-pulse {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.6; }
      }
      
      /* Defense State Indicator */
      .defense-state-indicator {
        font-size: 0.7rem;
        font-weight: bold;
        text-transform: uppercase;
        letter-spacing: 1px;
        padding: 2px 8px;
        border-radius: 3px;
        opacity: 0;
        transition: opacity 0.15s, transform 0.15s;
      }
      
      .defense-state-indicator.active {
        opacity: 1;
      }
      
      .defense-state-indicator.blocking {
        background: rgba(68, 170, 255, 0.3);
        color: #88ccff;
        border: 1px solid #44aaff;
      }
      
      .defense-state-indicator.perfect-block {
        background: rgba(255, 215, 0, 0.4);
        color: #ffd700;
        border: 1px solid #ffd700;
        animation: perfect-glow 0.3s ease-out;
      }
      
      .defense-state-indicator.parry {
        background: rgba(0, 255, 255, 0.4);
        color: #00ffff;
        border: 1px solid #00ffff;
        animation: parry-glow 0.4s ease-out;
      }
      
      .defense-state-indicator.guard-broken {
        background: rgba(255, 0, 0, 0.5);
        color: #ff4444;
        border: 1px solid #ff0000;
        animation: broken-shake 0.5s ease-out;
      }
      
      .defense-state-indicator.invincible {
        background: rgba(255, 255, 255, 0.3);
        color: #ffffff;
        border: 1px solid #ffffff;
      }
      
      @keyframes perfect-glow {
        0% { transform: scale(1.3); box-shadow: 0 0 20px #ffd700; }
        100% { transform: scale(1); box-shadow: none; }
      }
      
      @keyframes parry-glow {
        0% { transform: scale(1.5); box-shadow: 0 0 30px #00ffff; }
        100% { transform: scale(1); box-shadow: none; }
      }
      
      @keyframes broken-shake {
        0%, 100% { transform: translateX(0); }
        20% { transform: translateX(-5px); }
        40% { transform: translateX(5px); }
        60% { transform: translateX(-3px); }
        80% { transform: translateX(3px); }
      }
      
      /* Cooldown Indicators */
      .cooldown-container {
        display: flex;
        gap: 5px;
      }
      
      .cooldown-icon {
        width: 24px;
        height: 24px;
        position: relative;
        border-radius: 4px;
        background: rgba(0, 0, 0, 0.5);
        border: 1px solid #444;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      
      .cooldown-emoji {
        font-size: 0.8rem;
        z-index: 1;
      }
      
      .cooldown-overlay {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.7);
        border-radius: 3px;
        transition: height 0.1s linear;
      }
      
      .cooldown-icon.ready .cooldown-overlay {
        height: 0%;
      }
      
      .cooldown-icon.ready {
        border-color: #4a4;
        box-shadow: 0 0 5px rgba(68, 170, 68, 0.5);
      }
      
      /* Feedback Popups */
      .defense-feedback-container {
        position: relative;
        height: 30px;
      }
      
      .defense-feedback {
        position: absolute;
        font-size: 1rem;
        font-weight: bold;
        text-shadow: 0 0 10px currentColor, 2px 2px 0 #000;
        animation: feedback-popup 0.6s ease-out forwards;
        white-space: nowrap;
      }
      
      .defense-feedback.perfect {
        color: #ffd700;
      }
      
      .defense-feedback.parry {
        color: #00ffff;
      }
      
      .defense-feedback.guard-broken {
        color: #ff4444;
        font-size: 1.2rem;
      }
      
      .defense-feedback.block {
        color: #88ccff;
        font-size: 0.8rem;
      }
      
      @keyframes feedback-popup {
        0% { 
          opacity: 1; 
          transform: translateY(0) scale(1.2); 
        }
        70% {
          opacity: 1;
          transform: translateY(-15px) scale(1);
        }
        100% { 
          opacity: 0; 
          transform: translateY(-25px) scale(0.8); 
        }
      }
      
      /* Fighter visual effects */
      .fighter.perfect-block-flash {
        filter: brightness(2) saturate(1.5) !important;
      }
      
      .fighter.parry-flash {
        filter: brightness(2) hue-rotate(180deg) !important;
      }
      
      .fighter.guard-broken {
        filter: brightness(0.5) saturate(0.5) !important;
        animation: guard-broken-stagger 0.1s ease-in-out infinite;
      }
      
      .fighter.invincible {
        opacity: 0.6;
        filter: brightness(1.5) contrast(1.2) !important;
      }
      
      @keyframes guard-broken-stagger {
        0%, 100% { transform: translateX(0); }
        50% { transform: translateX(2px); }
      }
    `;

    document.head.appendChild(style);
  }

  /**
   * Update the defense HUD with current defense system state
   */
  update(defenseSystem) {
    if (!defenseSystem) return;

    this.updateGuardMeter(defenseSystem);
    this.updateStateIndicator(defenseSystem);
    this.updateCooldowns(defenseSystem);
    this.updateFeedback();
  }

  updateGuardMeter(ds) {
    const percent = ds.getGuardMeterPercent();
    const isDanger = ds.isGuardDanger();
    const isBroken = ds.isGuardBroken;

    this.elements.guardMeterInner.style.width = `${percent}%`;
    this.elements.guardMeterInner.classList.toggle(
      "danger",
      isDanger && !isBroken
    );
    this.elements.guardMeterInner.classList.toggle("broken", isBroken);
    this.elements.guardMeterValue.textContent = `${Math.ceil(percent)}%`;
  }

  updateStateIndicator(ds) {
    const indicator = this.elements.stateIndicator;
    indicator.className = "defense-state-indicator";

    let showIndicator = true;
    let stateClass = "";
    let stateText = "";

    switch (ds.state) {
      case DEFENSE_STATE.STANDING_BLOCK:
      case DEFENSE_STATE.CROUCHING_BLOCK:
        stateClass = "blocking";
        stateText = "BLOCKING";
        break;
      case DEFENSE_STATE.BLOCKSTUN:
        stateClass = "blocking";
        stateText = "BLOCKSTUN";
        break;
      case DEFENSE_STATE.PERFECT_BLOCK:
        stateClass = "perfect-block";
        stateText = "PERFECT!";
        break;
      case DEFENSE_STATE.PARRY_SUCCESS:
        stateClass = "parry";
        stateText = "PARRY!";
        break;
      case DEFENSE_STATE.PARRY_STARTUP:
      case DEFENSE_STATE.PARRY_ACTIVE:
        stateClass = "parry";
        stateText = "PARRYING...";
        break;
      case DEFENSE_STATE.PARRY_RECOVERY:
        stateClass = "blocking";
        stateText = "RECOVERY";
        break;
      case DEFENSE_STATE.GUARD_BROKEN:
        stateClass = "guard-broken";
        stateText = "GUARD BREAK!";
        break;
      case DEFENSE_STATE.BACKDASH:
      case DEFENSE_STATE.ROLL:
      case DEFENSE_STATE.SPOT_DODGE:
        if (ds.isInvincible) {
          stateClass = "invincible";
          stateText = "INVINCIBLE";
        } else {
          showIndicator = false;
        }
        break;
      default:
        showIndicator = false;
    }

    if (showIndicator) {
      indicator.classList.add("active", stateClass);
      indicator.textContent = stateText;
    }
  }

  updateCooldowns(ds) {
    this.updateCooldownIcon(
      this.elements.backdashCooldown,
      ds.backdashCooldown,
      DEFENSE_CONFIG.ESCAPE.BACKDASH.COOLDOWN
    );
    this.updateCooldownIcon(
      this.elements.rollCooldown,
      ds.rollCooldown,
      DEFENSE_CONFIG.ESCAPE.ROLL.COOLDOWN
    );
    this.updateCooldownIcon(
      this.elements.dodgeCooldown,
      ds.spotDodgeCooldown,
      DEFENSE_CONFIG.ESCAPE.SPOT_DODGE.COOLDOWN
    );
  }

  updateCooldownIcon(element, currentCooldown, maxCooldown) {
    const overlay = element.querySelector(".cooldown-overlay");
    const isReady = currentCooldown <= 0;

    element.classList.toggle("ready", isReady);

    if (!isReady) {
      const percent = (currentCooldown / maxCooldown) * 100;
      overlay.style.height = `${percent}%`;
    } else {
      overlay.style.height = "0%";
    }
  }

  /**
   * Show feedback popup for defense events
   */
  showFeedback(feedback) {
    if (!feedback) return;

    const popup = document.createElement("div");
    popup.className = `defense-feedback ${feedback.type.replace("_", "-")}`;
    popup.textContent = feedback.message;

    this.elements.feedbackContainer.appendChild(popup);

    // Remove after animation
    setTimeout(() => {
      popup.remove();
    }, 600);
  }

  updateFeedback() {
    // Process any queued feedback
    while (this.feedbackQueue.length > 0) {
      this.showFeedback(this.feedbackQueue.shift());
    }
  }

  queueFeedback(feedback) {
    this.feedbackQueue.push(feedback);
  }

  destroy() {
    if (this.elements.wrapper && this.elements.wrapper.parentNode) {
      this.elements.wrapper.parentNode.removeChild(this.elements.wrapper);
    }
  }
}

/**
 * Screen effects for major defense events
 */
export class DefenseScreenEffects {
  constructor(container) {
    this.container = container;
    this.createOverlay();
  }

  createOverlay() {
    this.overlay = document.createElement("div");
    this.overlay.className = "defense-screen-overlay";
    this.overlay.style.cssText = `
      position: absolute;
      inset: 0;
      pointer-events: none;
      z-index: 100;
    `;
    this.container.appendChild(this.overlay);

    // Add styles if not present
    if (!document.getElementById("defense-screen-effects-styles")) {
      const style = document.createElement("style");
      style.id = "defense-screen-effects-styles";
      style.textContent = `
        .defense-screen-overlay.perfect-flash {
          animation: screen-perfect-flash 0.15s ease-out;
        }
        
        .defense-screen-overlay.parry-flash {
          animation: screen-parry-flash 0.2s ease-out;
        }
        
        .defense-screen-overlay.guard-break-flash {
          animation: screen-guard-break 0.3s ease-out;
        }
        
        @keyframes screen-perfect-flash {
          0% { background: rgba(255, 215, 0, 0.4); }
          100% { background: transparent; }
        }
        
        @keyframes screen-parry-flash {
          0% { background: rgba(0, 255, 255, 0.5); }
          100% { background: transparent; }
        }
        
        @keyframes screen-guard-break {
          0% { background: rgba(255, 0, 0, 0.6); }
          50% { background: rgba(255, 0, 0, 0.3); }
          100% { background: transparent; }
        }
        
        .screen-shake {
          animation: screen-shake 0.2s ease-out;
        }
        
        @keyframes screen-shake {
          0%, 100% { transform: translate(0, 0); }
          20% { transform: translate(-5px, 2px); }
          40% { transform: translate(5px, -2px); }
          60% { transform: translate(-3px, 1px); }
          80% { transform: translate(3px, -1px); }
        }
      `;
      document.head.appendChild(style);
    }
  }

  triggerEffect(type) {
    this.overlay.className = "defense-screen-overlay";
    // Force reflow
    void this.overlay.offsetWidth;

    switch (type) {
      case "perfect_block":
        this.overlay.classList.add("perfect-flash");
        break;
      case "parry":
        this.overlay.classList.add("parry-flash");
        break;
      case "guard_break":
        this.overlay.classList.add("guard-break-flash");
        this.container.classList.add("screen-shake");
        setTimeout(() => this.container.classList.remove("screen-shake"), 200);
        break;
    }
  }

  destroy() {
    if (this.overlay && this.overlay.parentNode) {
      this.overlay.parentNode.removeChild(this.overlay);
    }
  }
}
