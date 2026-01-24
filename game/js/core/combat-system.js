// js/core/defense-system.js
// ============================================================================
// PROFESSIONAL DEFENSE SYSTEM - 2D Fighting Game
// Inspired by Street Fighter, Mortal Kombat, Guilty Gear, and Tekken
// ============================================================================

/**
 * DEFENSE SYSTEM DESIGN DOCUMENT
 * ==============================
 *
 * SYSTEM OVERVIEW:
 * This defense system provides multiple layers of defensive options that
 * balance accessibility for casual players with depth for competitive play.
 *
 * CORE PRINCIPLES:
 * 1. Defense should be reactive, not passive
 * 2. Risk/reward must favor intelligent defense, not turtling
 * 3. Every defensive option has a counter
 * 4. Visual and audio feedback must be crystal clear
 */

// =============================================================================
// CONSTANTS & CONFIGURATION
// =============================================================================

export const DEFENSE_CONFIG = {
  // Block Charges Configuration
  BLOCK_CHARGES: {
    MAX_CHARGES: 3, // Maximum block charges
    HITS_TO_REGEN: 2, // Hits needed to regenerate 1 charge
  },

  // Blocking Configuration
  BLOCKING: {
    CHIP_DAMAGE_PERCENT: 0.15, // 15% chip damage
    PUSHBACK_NORMAL: 3, // Pushback distance for normal blocks
    PUSHBACK_HEAVY: 6, // Pushback for heavy attacks
    FRAME_ADVANTAGE_LIGHT: -2, // Frames after blocking light attack
    FRAME_ADVANTAGE_MEDIUM: -4, // Frames after blocking medium attack
    FRAME_ADVANTAGE_HEAVY: -8, // Frames after blocking heavy attack
  },

  // Perfect Block Configuration
  PERFECT_BLOCK: {
    WINDOW_FRAMES: 6, // 6 frames = ~100ms at 60fps
    WINDOW_MS: 100, // Milliseconds window
    CHIP_REDUCTION: 1.0, // 100% chip damage reduction
    RECOVERY_BONUS_FRAMES: 4, // Faster recovery
    FLASH_DURATION: 0.15, // Visual feedback duration
  },

  // Defensive Escape Options
  ESCAPE: {
    BACKDASH: {
      DISTANCE: 150,
      DURATION: 0.3, // 300ms total animation
      INVINCIBILITY_START: 0, // Invincible from frame 1
      INVINCIBILITY_END: 0.15, // Invincible for first 150ms
      RECOVERY_VULNERABLE: 0.12, // Last 120ms vulnerable
      COOLDOWN: 0.8, // 800ms between backdashes
    },
    ROLL: {
      DISTANCE: 200,
      DURATION: 0.5,
      INVINCIBILITY_START: 0.05,
      INVINCIBILITY_END: 0.35,
      RECOVERY_VULNERABLE: 0.15,
      COOLDOWN: 1.2,
      STAMINA_COST: 20,
    },
    SPOT_DODGE: {
      DURATION: 0.25,
      INVINCIBILITY_START: 0.02,
      INVINCIBILITY_END: 0.18,
      RECOVERY_VULNERABLE: 0.07,
      COOLDOWN: 0.6,
    },
  },

  // Anti-Turtling Mechanisms
  ANTI_TURTLE: {
    CONTINUOUS_BLOCK_PENALTY: {
      THRESHOLD_SECONDS: 3, // Start penalty after 3s blocking
      PUSHBACK_MULTIPLIER: 1.3, // 30% more pushback
    },
    THROW_BEATS_BLOCK: true, // Throws beat blocking
    UNBLOCKABLE_SETUP_TIME: 1.5, // Time to charge unblockable
  },

  // Visual & Audio Feedback
  FEEDBACK: {
    PERFECT_BLOCK_FREEZE: 0.05, // Slight hitfreeze on perfect block
  },
};

// =============================================================================
// ATTACK TYPES & HEIGHTS
// =============================================================================

export const ATTACK_HEIGHT = {
  HIGH: "high", // Must stand block
  MID: "mid", // Blocked while standing
  LOW: "low", // Low attack
  OVERHEAD: "overhead", // Must stand block
  UNBLOCKABLE: "unblockable",
};

export const ATTACK_TYPE = {
  LIGHT: "light",
  MEDIUM: "medium",
  HEAVY: "heavy",
};

// =============================================================================
// DEFENSE STATE MACHINE
// =============================================================================

export const DEFENSE_STATE = {
  NEUTRAL: "neutral",
  STANDING_BLOCK: "standing_block",
  PERFECT_BLOCK: "perfect_block",
  BACKDASH: "backdash",
  ROLL: "roll",
  SPOT_DODGE: "spot_dodge",
  ESCAPE_RECOVERY: "escape_recovery",
};

// =============================================================================
// DEFENSE SYSTEM CLASS
// =============================================================================

export class DefenseSystem {
  constructor(fighter) {
    this.fighter = fighter;

    // Defense State
    this.state = DEFENSE_STATE.NEUTRAL;
    this.stateTimer = 0;

    // Block Charges
    this.blockCharges = DEFENSE_CONFIG.BLOCK_CHARGES.MAX_CHARGES;
    this.hitCounter = 0; // Tracks hits landed to regenerate charges

    // Perfect Block
    this.blockInputTime = 0;
    this.lastPerfectBlock = false;
    this.perfectBlockFlashTimer = 0;

    // Escape Options
    this.backdashCooldown = 0;
    this.rollCooldown = 0;
    this.spotDodgeCooldown = 0;
    this.escapeTimer = 0;
    this.isInvincible = false;

    // Anti-Turtle Tracking
    this.continuousBlockTime = 0;
    this.lastBlockDirection = null;

    // Statistics (for balancing/feedback)
    this.stats = {
      blocksTotal: 0,
      perfectBlocks: 0,
      escapesUsed: 0,
    };

    // Visual feedback elements
    this.visualEffects = [];
  }

  // ===========================================================================
  // MAIN UPDATE LOOP
  // ===========================================================================

  update(dt, input) {
    this.updateTimers(dt);
    this.updateState(dt);
    this.updateVisualEffects(dt);
    this.processInput(input, dt);
  }

  updateTimers(dt) {
    if (this.backdashCooldown > 0) this.backdashCooldown -= dt;
    if (this.rollCooldown > 0) this.rollCooldown -= dt;
    if (this.spotDodgeCooldown > 0) this.spotDodgeCooldown -= dt;
    if (this.escapeTimer > 0) this.escapeTimer -= dt;
    if (this.perfectBlockFlashTimer > 0) this.perfectBlockFlashTimer -= dt;
  }

  updateState(dt) {
    this.stateTimer += dt;

    switch (this.state) {
      case DEFENSE_STATE.BACKDASH:
      case DEFENSE_STATE.ROLL:
      case DEFENSE_STATE.SPOT_DODGE:
        this.updateEscapeState(dt);
        break;
    }
  }

  updateEscapeState(dt) {
    const config = this.getEscapeConfig();
    if (!config) return;

    // Update invincibility window
    const elapsed = this.stateTimer;
    this.isInvincible =
      elapsed >= config.INVINCIBILITY_START &&
      elapsed <= config.INVINCIBILITY_END;

    // Check if escape is complete
    if (elapsed >= config.DURATION) {
      this.isInvincible = false;
      this.setState(DEFENSE_STATE.NEUTRAL);
    }
  }

  getEscapeConfig() {
    switch (this.state) {
      case DEFENSE_STATE.BACKDASH:
        return DEFENSE_CONFIG.ESCAPE.BACKDASH;
      case DEFENSE_STATE.ROLL:
        return DEFENSE_CONFIG.ESCAPE.ROLL;
      case DEFENSE_STATE.SPOT_DODGE:
        return DEFENSE_CONFIG.ESCAPE.SPOT_DODGE;
      default:
        return null;
    }
  }

  setState(newState) {
    if (this.state !== newState) {
      this.state = newState;
      this.stateTimer = 0;
    }
  }

  // ===========================================================================
  // INPUT PROCESSING
  // ===========================================================================

  processInput(input, dt) {
    if (!input) return;

    // Can't input during escape animations
    if (this.isInEscapeState()) return;

    const now = performance.now();

    // Track block input timing for perfect block
    if (input.justPressed && input.justPressed("block")) {
      this.blockInputTime = now;
    }

    // Escape options
    if (input.justPressed) {
      if (input.justPressed("backdash") && this.canBackdash()) {
        this.executeBackdash();
      } else if (input.justPressed("roll") && this.canRoll()) {
        this.executeRoll();
      } else if (input.justPressed("dodge") && this.canSpotDodge()) {
        this.executeSpotDodge();
      }
    }
  }

  // ===========================================================================
  // BLOCKING SYSTEM
  // ===========================================================================

  /**
   * Attempts to block an incoming attack
   * @returns {Object} Block result with damage, type, and feedback info
   */
  attemptBlock(attack, isStanding = true) {
    const result = {
      blocked: false,
      perfectBlock: false,
      damage: attack.damage,
      chipDamage: 0,
      pushback: 0,
      frameAdvantage: 0,
      feedback: null,
      blockBroken: false,
    };

    // Check if we have block charges remaining
    if (this.blockCharges <= 0) {
      result.feedback = { type: "no_blocks", message: "NO BLOCKS!" };
      return result;
    }

    // Check if block direction matches attack height
    const canBlock = this.canBlockAttack(attack, true, false);
    if (!canBlock) {
      result.feedback = { type: "wrong_block", message: "WRONG BLOCK!" };
      return result;
    }

    // Check for perfect block
    const isPerfectBlock = this.checkPerfectBlock();

    // Calculate block result
    result.blocked = true;
    result.perfectBlock = isPerfectBlock;

    if (isPerfectBlock) {
      result.damage = 0;
      result.chipDamage = 0;
      result.frameAdvantage =
        DEFENSE_CONFIG.PERFECT_BLOCK.RECOVERY_BONUS_FRAMES;
      result.feedback = {
        type: "perfect_block",
        message: "PERFECT!",
      };
      this.stats.perfectBlocks++;
      this.lastPerfectBlock = true;
      this.perfectBlockFlashTimer = DEFENSE_CONFIG.PERFECT_BLOCK.FLASH_DURATION;
    } else {
      result.damage = 0;
      result.chipDamage = 0;
      result.frameAdvantage = this.getFrameAdvantage(attack.type);
      result.feedback = { type: "block", message: "BLOCKED" };
    }

    // Calculate pushback
    result.pushback =
      attack.type === ATTACK_TYPE.HEAVY
        ? DEFENSE_CONFIG.BLOCKING.PUSHBACK_HEAVY
        : DEFENSE_CONFIG.BLOCKING.PUSHBACK_NORMAL;

    // Apply anti-turtle penalty
    if (
      this.continuousBlockTime >
      DEFENSE_CONFIG.ANTI_TURTLE.CONTINUOUS_BLOCK_PENALTY.THRESHOLD_SECONDS
    ) {
      result.pushback *=
        DEFENSE_CONFIG.ANTI_TURTLE.CONTINUOUS_BLOCK_PENALTY.PUSHBACK_MULTIPLIER;
    }

    // Set blocking state
    this.setState(
      result.perfectBlock
        ? DEFENSE_STATE.PERFECT_BLOCK
        : DEFENSE_STATE.STANDING_BLOCK
    );

    // Consume a block charge (perfect blocks don't consume charges)
    if (!result.perfectBlock) {
      this.blockCharges--;
      if (this.blockCharges <= 0) {
        result.blockBroken = true;
        result.feedback = { type: "block_broken", message: "BLOCK BROKEN!" };
      }
    }

    // Update tracking
    this.stats.blocksTotal++;

    return result;
  }

  canBlockAttack(attack, isStanding = true) {
    switch (attack.height) {
      case ATTACK_HEIGHT.HIGH:
        return isStanding; // Must stand block
      case ATTACK_HEIGHT.MID:
        return isStanding; // Standing block works
      case ATTACK_HEIGHT.LOW:
        return isStanding; // Can block low attacks standing
      case ATTACK_HEIGHT.OVERHEAD:
        return isStanding; // Must stand block
      case ATTACK_HEIGHT.UNBLOCKABLE:
        return false; // Cannot be blocked
      default:
        return isStanding;
    }
  }

  checkPerfectBlock() {
    const now = performance.now();
    const timeSinceBlockInput = now - this.blockInputTime;
    return timeSinceBlockInput <= DEFENSE_CONFIG.PERFECT_BLOCK.WINDOW_MS;
  }

  getFrameAdvantage(attackType) {
    switch (attackType) {
      case ATTACK_TYPE.LIGHT:
        return DEFENSE_CONFIG.BLOCKING.FRAME_ADVANTAGE_LIGHT;
      case ATTACK_TYPE.MEDIUM:
        return DEFENSE_CONFIG.BLOCKING.FRAME_ADVANTAGE_MEDIUM;
      case ATTACK_TYPE.HEAVY:
        return DEFENSE_CONFIG.BLOCKING.FRAME_ADVANTAGE_HEAVY;
      default:
        return DEFENSE_CONFIG.BLOCKING.FRAME_ADVANTAGE_MEDIUM;
    }
  }

  // ===========================================================================
  // ESCAPE OPTIONS
  // ===========================================================================

  canBackdash() {
    return (
      this.backdashCooldown <= 0 &&
      this.state === DEFENSE_STATE.NEUTRAL
    );
  }

  canRoll() {
    return (
      this.rollCooldown <= 0 &&
      this.state === DEFENSE_STATE.NEUTRAL &&
      (this.fighter.stamina === undefined ||
        this.fighter.stamina >= DEFENSE_CONFIG.ESCAPE.ROLL.STAMINA_COST)
    );
  }

  canSpotDodge() {
    return (
      this.spotDodgeCooldown <= 0 &&
      this.state === DEFENSE_STATE.NEUTRAL
    );
  }

  executeBackdash() {
    if (!this.canBackdash()) return false;

    const config = DEFENSE_CONFIG.ESCAPE.BACKDASH;
    this.setState(DEFENSE_STATE.BACKDASH);
    this.backdashCooldown = config.COOLDOWN;
    this.isInvincible = true;
    this.stats.escapesUsed++;

    // Apply movement
    const direction = this.fighter.facing * -1; // Opposite facing direction
    this.fighter.velocity.x = (config.DISTANCE / config.DURATION) * direction;

    this.addVisualEffect({
      type: "backdash",
      duration: config.DURATION,
      trail: true,
    });

    return true;
  }

  executeRoll() {
    if (!this.canRoll()) return false;

    const config = DEFENSE_CONFIG.ESCAPE.ROLL;
    this.setState(DEFENSE_STATE.ROLL);
    this.rollCooldown = config.COOLDOWN;
    this.isInvincible = false; // Will become invincible after startup
    this.stats.escapesUsed++;

    // Consume stamina if applicable
    if (this.fighter.stamina !== undefined) {
      this.fighter.stamina -= config.STAMINA_COST;
    }

    // Apply movement (rolls forward through opponent)
    const direction = this.fighter.facing;
    this.fighter.velocity.x = (config.DISTANCE / config.DURATION) * direction;

    this.addVisualEffect({
      type: "roll",
      duration: config.DURATION,
      blur: true,
    });

    return true;
  }

  executeSpotDodge() {
    if (!this.canSpotDodge()) return false;

    const config = DEFENSE_CONFIG.ESCAPE.SPOT_DODGE;
    this.setState(DEFENSE_STATE.SPOT_DODGE);
    this.spotDodgeCooldown = config.COOLDOWN;
    this.isInvincible = false;
    this.stats.escapesUsed++;

    this.addVisualEffect({
      type: "spot_dodge",
      duration: config.DURATION,
      fade: true,
    });

    return true;
  }

  // ===========================================================================
  // STATE QUERIES
  // ===========================================================================

  isBlocking() {
    return (
      this.state === DEFENSE_STATE.STANDING_BLOCK ||
      this.state === DEFENSE_STATE.PERFECT_BLOCK
    );
  }

  isInEscapeState() {
    return (
      this.state === DEFENSE_STATE.BACKDASH ||
      this.state === DEFENSE_STATE.ROLL ||
      this.state === DEFENSE_STATE.SPOT_DODGE ||
      this.state === DEFENSE_STATE.ESCAPE_RECOVERY
    );
  }

  canAct() {
    return this.state === DEFENSE_STATE.NEUTRAL;
  }

  isVulnerable() {
    // Check if in vulnerable recovery frames
    if (this.isInEscapeState()) {
      const config = this.getEscapeConfig();
      if (config && this.stateTimer > config.INVINCIBILITY_END) {
        return true;
      }
    }
    return false;
  }

  // ===========================================================================
  // VISUAL EFFECTS
  // ===========================================================================

  addVisualEffect(effect) {
    effect.startTime = performance.now();
    effect.elapsed = 0;
    this.visualEffects.push(effect);
  }

  updateVisualEffects(dt) {
    this.visualEffects = this.visualEffects.filter((effect) => {
      effect.elapsed += dt;
      return effect.elapsed < effect.duration;
    });
  }

  getActiveEffects() {
    return this.visualEffects;
  }

  // ===========================================================================
  // UI DATA
  // ===========================================================================

  getDefenseStats() {
    return { ...this.stats };
  }

  // ===========================================================================
  // RESET
  // ===========================================================================

  reset() {
    this.state = DEFENSE_STATE.NEUTRAL;
    this.stateTimer = 0;
    this.blockCharges = DEFENSE_CONFIG.BLOCK_CHARGES.MAX_CHARGES;
    this.hitCounter = 0;
    this.blockInputTime = 0;
    this.lastPerfectBlock = false;
    this.perfectBlockFlashTimer = 0;
    this.backdashCooldown = 0;
    this.rollCooldown = 0;
    this.spotDodgeCooldown = 0;
    this.escapeTimer = 0;
    this.isInvincible = false;
    this.continuousBlockTime = 0;
    this.visualEffects = [];
  }

  // ===========================================================================
  // BLOCK CHARGE REGENERATION
  // ===========================================================================

  /**
   * Called when this fighter lands a hit on the opponent
   * Tracks hits to regenerate block charges
   */
  registerHit() {
    this.hitCounter++;
    if (this.hitCounter >= DEFENSE_CONFIG.BLOCK_CHARGES.HITS_TO_REGEN) {
      this.hitCounter = 0;
      if (this.blockCharges < DEFENSE_CONFIG.BLOCK_CHARGES.MAX_CHARGES) {
        this.blockCharges++;
      }
    }
  }

  /**
   * Get current block charges
   */
  getBlockCharges() {
    return this.blockCharges;
  }

  /**
   * Get max block charges
   */
  getMaxBlockCharges() {
    return DEFENSE_CONFIG.BLOCK_CHARGES.MAX_CHARGES;
  }

  /**
   * Get hits until next block charge
   */
  getHitsUntilRegen() {
    return DEFENSE_CONFIG.BLOCK_CHARGES.HITS_TO_REGEN - this.hitCounter;
  }
}

// =============================================================================
// HELPER FUNCTIONS FOR ATTACK CREATION
// =============================================================================

/**
 * Creates an attack object with proper defense system properties
 */
export function createAttack(options = {}) {
  return {
    damage: options.damage || 10,
    type: options.type || ATTACK_TYPE.MEDIUM,
    height: options.height || ATTACK_HEIGHT.MID,
    pushback: options.pushback || null,
    name: options.name || "Attack",
  };
}

/**
 * Pre-defined attack templates
 */
export const ATTACK_TEMPLATES = {
  // Light attacks
  JAB: createAttack({
    damage: 5,
    type: ATTACK_TYPE.LIGHT,
    height: ATTACK_HEIGHT.HIGH,
    name: "Jab",
  }),
  LOW_KICK: createAttack({
    damage: 5,
    type: ATTACK_TYPE.LIGHT,
    height: ATTACK_HEIGHT.LOW,
    name: "Low Kick",
  }),

  // Medium attacks
  STRAIGHT: createAttack({
    damage: 10,
    type: ATTACK_TYPE.MEDIUM,
    height: ATTACK_HEIGHT.MID,
    name: "Straight",
  }),
  SIDE_KICK: createAttack({
    damage: 12,
    type: ATTACK_TYPE.MEDIUM,
    height: ATTACK_HEIGHT.MID,
    name: "Side Kick",
  }),

  // Heavy attacks
  HOOK: createAttack({
    damage: 18,
    type: ATTACK_TYPE.HEAVY,
    height: ATTACK_HEIGHT.HIGH,
    name: "Hook",
  }),
  SWEEP: createAttack({
    damage: 15,
    type: ATTACK_TYPE.HEAVY,
    height: ATTACK_HEIGHT.LOW,
    name: "Sweep",
  }),
  OVERHEAD_SLAM: createAttack({
    damage: 20,
    type: ATTACK_TYPE.HEAVY,
    height: ATTACK_HEIGHT.OVERHEAD,
    name: "Overhead Slam",
  }),
};

// =============================================================================
// DESIGN DOCUMENTATION
// =============================================================================

/**
 * SYSTEM STRENGTHS:
 * ================
 * 1. Multi-layered defense creates depth without overwhelming complexity
 * 2. Perfect block rewards reaction time and game knowledge
 * 3. Escape options provide counterplay against pressure
 * 4. Anti-turtle mechanics ensure matches stay dynamic
 *
 * SYSTEM WEAKNESSES (By Design):
 * ==============================
 * 1. Wrong block direction = full damage
 * 2. Escape options have cooldowns and vulnerable frames
 *
 * EXAMPLE COMBAT SCENARIOS:
 * ========================
 *
 * Scenario 1: Pressure Defense
 * - Attacker throws jab > jab > heavy kick string
 * - Defender blocks standing for jabs
 * - Defender must read the heavy kick and either:
 *   a) Continue blocking (takes chip damage)
 *   b) Perfect block (no chip, +frames)
 *   c) Backdash (escape pressure, reset neutral)
 *
 * Scenario 2: Mixup Defense
 * - Attacker has frame advantage after blocked attack
 * - Attacker can go: overhead or low attacks
 * - Defender must block or take damage
 * - Option: Spot dodge on read (invincible, but punishable if read)
 *
 * BALANCING CONSIDERATIONS:
 * ========================
 *
 * For Casual Players:
 * - Basic blocking is intuitive (hold back/down-back)
 * - Backdash has generous invincibility for escaping pressure
 * - Visual feedback (flashing, colors) clearly communicates state
 *
 * For Competitive Players:
 * - Perfect block timing is tight but rewarding
 * - Anti-turtle mechanics prevent stalling
 * - Frame advantage system rewards knowledge
 *
 * Tuning Variables:
 * - PERFECT_BLOCK.WINDOW_MS: Increase for accessibility, decrease for depth
 * - ESCAPE cooldowns: Shorter = more defensive options
 * - ANTI_TURTLE thresholds: Tune based on average match pacing
 */
