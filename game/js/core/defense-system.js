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
  // Guard Meter Configuration
  GUARD_METER: {
    MAX_VALUE: 100,
    DEPLETION_RATE: {
      LIGHT_ATTACK: 5,
      MEDIUM_ATTACK: 10,
      HEAVY_ATTACK: 15,
      SPECIAL_ATTACK: 20,
    },
    REGEN_RATE: 8, // Points per second when not blocking
    REGEN_DELAY: 1.5, // Seconds before regeneration starts
    BREAK_STUN_DURATION: 1.2, // Seconds of stun when guard breaks
    DANGER_THRESHOLD: 25, // Visual warning threshold
  },

  // Blocking Configuration
  BLOCKING: {
    CHIP_DAMAGE_PERCENT: 0.15, // 15% chip damage on special moves
    PUSHBACK_NORMAL: 3, // Pushback distance for normal blocks
    PUSHBACK_HEAVY: 6, // Pushback for heavy attacks
    FRAME_ADVANTAGE_LIGHT: -2, // Frames after blocking light attack
    FRAME_ADVANTAGE_MEDIUM: -4, // Frames after blocking medium attack
    FRAME_ADVANTAGE_HEAVY: -8, // Frames after blocking heavy attack
    BLOCKSTUN_LIGHT: 0.1, // Seconds of blockstun
    BLOCKSTUN_MEDIUM: 0.15,
    BLOCKSTUN_HEAVY: 0.25,
  },

  // Perfect Block / Just Guard Configuration
  PERFECT_BLOCK: {
    WINDOW_FRAMES: 6, // 6 frames = ~100ms at 60fps
    WINDOW_MS: 100, // Milliseconds window
    CHIP_REDUCTION: 1.0, // 100% chip damage reduction
    GUARD_METER_REDUCTION: 0.5, // 50% less guard meter usage
    RECOVERY_BONUS_FRAMES: 4, // Faster recovery
    METER_REWARD: 5, // Super meter reward
    FLASH_DURATION: 0.15, // Visual feedback duration
  },

  // Parry System Configuration
  PARRY: {
    WINDOW_FRAMES: 4, // Stricter than perfect block
    WINDOW_MS: 66, // ~66ms window
    RECOVERY_FRAMES_SUCCESS: 0, // Instant recovery on success
    RECOVERY_FRAMES_FAIL: 24, // Punishable on whiff (400ms)
    ADVANTAGE_ON_SUCCESS: 12, // +12 frame advantage
    METER_REWARD: 10, // Super meter reward
    DAMAGE_NEGATION: 1.0, // 100% damage negation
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
    GUARD_CRUSH_DAMAGE: 25, // Damage on guard break
    CONTINUOUS_BLOCK_PENALTY: {
      THRESHOLD_SECONDS: 3, // Start penalty after 3s blocking
      GUARD_DRAIN_MULTIPLIER: 1.5, // 50% faster guard drain
      PUSHBACK_MULTIPLIER: 1.3, // 30% more pushback
    },
    THROW_BEATS_BLOCK: true, // Throws beat blocking
    UNBLOCKABLE_SETUP_TIME: 1.5, // Time to charge unblockable
  },

  // Visual & Audio Feedback
  FEEDBACK: {
    PERFECT_BLOCK_FREEZE: 0.05, // Slight hitfreeze on perfect block
    GUARD_BREAK_FREEZE: 0.2, // Longer freeze on guard break
    SCREEN_SHAKE_GUARD_BREAK: 10, // Pixels of screen shake
  },
};

// =============================================================================
// ATTACK TYPES & HEIGHTS
// =============================================================================

export const ATTACK_HEIGHT = {
  HIGH: "high", // Must stand block or duck under
  MID: "mid", // Blocked standing or crouching
  LOW: "low", // Must crouch block
  OVERHEAD: "overhead", // Must stand block (unblockable crouching)
  UNBLOCKABLE: "unblockable",
};

export const ATTACK_TYPE = {
  LIGHT: "light",
  MEDIUM: "medium",
  HEAVY: "heavy",
  SPECIAL: "special",
};

// =============================================================================
// DEFENSE STATE MACHINE
// =============================================================================

export const DEFENSE_STATE = {
  NEUTRAL: "neutral",
  STANDING_BLOCK: "standing_block",
  CROUCHING_BLOCK: "crouching_block",
  BLOCKSTUN: "blockstun",
  PERFECT_BLOCK: "perfect_block",
  PARRY_STARTUP: "parry_startup",
  PARRY_ACTIVE: "parry_active",
  PARRY_SUCCESS: "parry_success",
  PARRY_RECOVERY: "parry_recovery",
  GUARD_BROKEN: "guard_broken",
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

    // Guard Meter
    this.guardMeter = DEFENSE_CONFIG.GUARD_METER.MAX_VALUE;
    this.maxGuardMeter = DEFENSE_CONFIG.GUARD_METER.MAX_VALUE;
    this.guardRegenTimer = 0;
    this.isGuardBroken = false;
    this.guardBrokenTimer = 0;

    // Defense State
    this.state = DEFENSE_STATE.NEUTRAL;
    this.stateTimer = 0;
    this.blockstunRemaining = 0;

    // Perfect Block
    this.blockInputTime = 0;
    this.lastPerfectBlock = false;
    this.perfectBlockFlashTimer = 0;

    // Parry
    this.parryInputTime = 0;
    this.parryActive = false;
    this.parrySuccessTimer = 0;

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
      parriesAttempted: 0,
      parriesSuccessful: 0,
      guardBreaks: 0,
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
    this.updateGuardMeter(dt);
    this.updateState(dt);
    this.updateVisualEffects(dt);
    this.processInput(input, dt);
  }

  updateTimers(dt) {
    if (this.blockstunRemaining > 0) this.blockstunRemaining -= dt;
    if (this.backdashCooldown > 0) this.backdashCooldown -= dt;
    if (this.rollCooldown > 0) this.rollCooldown -= dt;
    if (this.spotDodgeCooldown > 0) this.spotDodgeCooldown -= dt;
    if (this.escapeTimer > 0) this.escapeTimer -= dt;
    if (this.guardBrokenTimer > 0) this.guardBrokenTimer -= dt;
    if (this.parrySuccessTimer > 0) this.parrySuccessTimer -= dt;
    if (this.perfectBlockFlashTimer > 0) this.perfectBlockFlashTimer -= dt;
  }

  updateGuardMeter(dt) {
    // Guard broken state
    if (this.isGuardBroken) {
      if (this.guardBrokenTimer <= 0) {
        this.isGuardBroken = false;
        this.guardMeter = this.maxGuardMeter * 0.3; // Recover to 30%
        this.setState(DEFENSE_STATE.NEUTRAL);
      }
      return;
    }

    // Regeneration when not blocking
    if (!this.isBlocking() && this.guardMeter < this.maxGuardMeter) {
      this.guardRegenTimer += dt;
      if (this.guardRegenTimer >= DEFENSE_CONFIG.GUARD_METER.REGEN_DELAY) {
        this.guardMeter = Math.min(
          this.maxGuardMeter,
          this.guardMeter + DEFENSE_CONFIG.GUARD_METER.REGEN_RATE * dt
        );
      }
    } else {
      this.guardRegenTimer = 0;
    }
  }

  updateState(dt) {
    this.stateTimer += dt;

    switch (this.state) {
      case DEFENSE_STATE.BLOCKSTUN:
        if (this.blockstunRemaining <= 0) {
          this.setState(DEFENSE_STATE.NEUTRAL);
        }
        break;

      case DEFENSE_STATE.PARRY_STARTUP:
        if (this.stateTimer >= DEFENSE_CONFIG.PARRY.WINDOW_MS / 1000) {
          this.setState(DEFENSE_STATE.PARRY_RECOVERY);
        }
        break;

      case DEFENSE_STATE.PARRY_SUCCESS:
        if (this.parrySuccessTimer <= 0) {
          this.setState(DEFENSE_STATE.NEUTRAL);
        }
        break;

      case DEFENSE_STATE.PARRY_RECOVERY:
        const recoveryTime = DEFENSE_CONFIG.PARRY.RECOVERY_FRAMES_FAIL / 60;
        if (this.stateTimer >= recoveryTime) {
          this.setState(DEFENSE_STATE.NEUTRAL);
        }
        break;

      case DEFENSE_STATE.GUARD_BROKEN:
        if (this.guardBrokenTimer <= 0) {
          this.setState(DEFENSE_STATE.NEUTRAL);
        }
        break;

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
    if (!input || this.isGuardBroken || this.blockstunRemaining > 0) return;

    // Can't input during escape animations
    if (this.isInEscapeState()) return;

    const now = performance.now();

    // Track block input timing for perfect block
    if (input.justPressed && input.justPressed("block")) {
      this.blockInputTime = now;
    }

    // Track parry input
    if (input.justPressed && input.justPressed("parry")) {
      this.attemptParry();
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
  attemptBlock(attack, isStanding, isCrouching) {
    const result = {
      blocked: false,
      perfectBlock: false,
      damage: attack.damage,
      chipDamage: 0,
      guardDamage: 0,
      pushback: 0,
      blockstun: 0,
      frameAdvantage: 0,
      feedback: null,
    };

    // Can't block if guard is broken
    if (this.isGuardBroken) {
      result.feedback = { type: "guard_broken", message: "GUARD BROKEN!" };
      return result;
    }

    // Check if block direction matches attack height
    const canBlock = this.canBlockAttack(attack, isStanding, isCrouching);
    if (!canBlock) {
      result.feedback = { type: "wrong_guard", message: "WRONG GUARD!" };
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
      result.guardDamage =
        this.calculateGuardDamage(attack) *
        (1 - DEFENSE_CONFIG.PERFECT_BLOCK.GUARD_METER_REDUCTION);
      result.blockstun = this.getBlockstun(attack.type) * 0.5;
      result.frameAdvantage =
        DEFENSE_CONFIG.PERFECT_BLOCK.RECOVERY_BONUS_FRAMES;
      result.feedback = {
        type: "perfect_block",
        message: "PERFECT!",
        meterReward: DEFENSE_CONFIG.PERFECT_BLOCK.METER_REWARD,
      };
      this.stats.perfectBlocks++;
      this.lastPerfectBlock = true;
      this.perfectBlockFlashTimer = DEFENSE_CONFIG.PERFECT_BLOCK.FLASH_DURATION;
    } else {
      result.damage = 0;
      result.chipDamage = attack.isSpecial
        ? attack.damage * DEFENSE_CONFIG.BLOCKING.CHIP_DAMAGE_PERCENT
        : 0;
      result.guardDamage = this.calculateGuardDamage(attack);
      result.blockstun = this.getBlockstun(attack.type);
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
      result.guardDamage *=
        DEFENSE_CONFIG.ANTI_TURTLE.CONTINUOUS_BLOCK_PENALTY.GUARD_DRAIN_MULTIPLIER;
      result.pushback *=
        DEFENSE_CONFIG.ANTI_TURTLE.CONTINUOUS_BLOCK_PENALTY.PUSHBACK_MULTIPLIER;
    }

    // Apply guard damage
    this.applyGuardDamage(result.guardDamage);

    // Enter blockstun
    this.blockstunRemaining = result.blockstun;
    this.setState(
      result.perfectBlock
        ? DEFENSE_STATE.PERFECT_BLOCK
        : DEFENSE_STATE.BLOCKSTUN
    );

    // Update tracking
    this.stats.blocksTotal++;
    this.continuousBlockTime += result.blockstun;

    return result;
  }

  canBlockAttack(attack, isStanding, isCrouching) {
    switch (attack.height) {
      case ATTACK_HEIGHT.HIGH:
        return isStanding; // Must stand block
      case ATTACK_HEIGHT.MID:
        return isStanding || isCrouching; // Either works
      case ATTACK_HEIGHT.LOW:
        return isCrouching; // Must crouch block
      case ATTACK_HEIGHT.OVERHEAD:
        return isStanding; // Must stand block
      case ATTACK_HEIGHT.UNBLOCKABLE:
        return false; // Cannot be blocked
      default:
        return isStanding || isCrouching;
    }
  }

  checkPerfectBlock() {
    const now = performance.now();
    const timeSinceBlockInput = now - this.blockInputTime;
    return timeSinceBlockInput <= DEFENSE_CONFIG.PERFECT_BLOCK.WINDOW_MS;
  }

  calculateGuardDamage(attack) {
    const baseGuardDamage = DEFENSE_CONFIG.GUARD_METER.DEPLETION_RATE;
    switch (attack.type) {
      case ATTACK_TYPE.LIGHT:
        return baseGuardDamage.LIGHT_ATTACK;
      case ATTACK_TYPE.MEDIUM:
        return baseGuardDamage.MEDIUM_ATTACK;
      case ATTACK_TYPE.HEAVY:
        return baseGuardDamage.HEAVY_ATTACK;
      case ATTACK_TYPE.SPECIAL:
        return baseGuardDamage.SPECIAL_ATTACK;
      default:
        return baseGuardDamage.MEDIUM_ATTACK;
    }
  }

  getBlockstun(attackType) {
    switch (attackType) {
      case ATTACK_TYPE.LIGHT:
        return DEFENSE_CONFIG.BLOCKING.BLOCKSTUN_LIGHT;
      case ATTACK_TYPE.MEDIUM:
        return DEFENSE_CONFIG.BLOCKING.BLOCKSTUN_MEDIUM;
      case ATTACK_TYPE.HEAVY:
        return DEFENSE_CONFIG.BLOCKING.BLOCKSTUN_HEAVY;
      default:
        return DEFENSE_CONFIG.BLOCKING.BLOCKSTUN_MEDIUM;
    }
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

  applyGuardDamage(amount) {
    this.guardMeter = Math.max(0, this.guardMeter - amount);

    if (this.guardMeter <= 0) {
      this.triggerGuardBreak();
    }
  }

  triggerGuardBreak() {
    this.isGuardBroken = true;
    this.guardBrokenTimer = DEFENSE_CONFIG.GUARD_METER.BREAK_STUN_DURATION;
    this.guardMeter = 0;
    this.setState(DEFENSE_STATE.GUARD_BROKEN);
    this.stats.guardBreaks++;

    // Create visual effect
    this.addVisualEffect({
      type: "guard_break",
      duration: DEFENSE_CONFIG.FEEDBACK.GUARD_BREAK_FREEZE,
      screenShake: DEFENSE_CONFIG.FEEDBACK.SCREEN_SHAKE_GUARD_BREAK,
    });

    return {
      guardBroken: true,
      stunDuration: this.guardBrokenTimer,
      damage: DEFENSE_CONFIG.ANTI_TURTLE.GUARD_CRUSH_DAMAGE,
    };
  }

  // ===========================================================================
  // PARRY SYSTEM
  // ===========================================================================

  attemptParry() {
    if (this.state !== DEFENSE_STATE.NEUTRAL) return false;
    if (this.isInEscapeState() || this.isGuardBroken) return false;

    this.parryInputTime = performance.now();
    this.parryActive = true;
    this.setState(DEFENSE_STATE.PARRY_STARTUP);
    this.stats.parriesAttempted++;

    return true;
  }

  /**
   * Checks if a parry attempt is successful against an incoming attack
   */
  checkParry(attack) {
    if (!this.parryActive) return null;
    if (
      this.state !== DEFENSE_STATE.PARRY_STARTUP &&
      this.state !== DEFENSE_STATE.PARRY_ACTIVE
    )
      return null;

    const now = performance.now();
    const timeSinceParryInput = now - this.parryInputTime;

    if (timeSinceParryInput <= DEFENSE_CONFIG.PARRY.WINDOW_MS) {
      // Successful parry!
      this.parryActive = false;
      this.parrySuccessTimer = DEFENSE_CONFIG.PARRY.ADVANTAGE_ON_SUCCESS / 60;
      this.setState(DEFENSE_STATE.PARRY_SUCCESS);
      this.stats.parriesSuccessful++;

      this.addVisualEffect({
        type: "parry_success",
        duration: 0.2,
        flashColor: "#00ffff",
      });

      return {
        success: true,
        damageNegated: attack.damage * DEFENSE_CONFIG.PARRY.DAMAGE_NEGATION,
        advantageFrames: DEFENSE_CONFIG.PARRY.ADVANTAGE_ON_SUCCESS,
        meterReward: DEFENSE_CONFIG.PARRY.METER_REWARD,
        feedback: { type: "parry", message: "PARRY!" },
      };
    }

    return null;
  }

  // ===========================================================================
  // ESCAPE OPTIONS
  // ===========================================================================

  canBackdash() {
    return (
      this.backdashCooldown <= 0 &&
      this.state === DEFENSE_STATE.NEUTRAL &&
      !this.isGuardBroken
    );
  }

  canRoll() {
    return (
      this.rollCooldown <= 0 &&
      this.state === DEFENSE_STATE.NEUTRAL &&
      !this.isGuardBroken &&
      (this.fighter.stamina === undefined ||
        this.fighter.stamina >= DEFENSE_CONFIG.ESCAPE.ROLL.STAMINA_COST)
    );
  }

  canSpotDodge() {
    return (
      this.spotDodgeCooldown <= 0 &&
      this.state === DEFENSE_STATE.NEUTRAL &&
      !this.isGuardBroken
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
      this.state === DEFENSE_STATE.CROUCHING_BLOCK ||
      this.state === DEFENSE_STATE.BLOCKSTUN ||
      this.state === DEFENSE_STATE.PERFECT_BLOCK
    );
  }

  isInBlockstun() {
    return this.blockstunRemaining > 0;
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
    return (
      this.state === DEFENSE_STATE.NEUTRAL &&
      !this.isGuardBroken &&
      this.blockstunRemaining <= 0
    );
  }

  isVulnerable() {
    // Check if in vulnerable recovery frames
    if (this.isInEscapeState()) {
      const config = this.getEscapeConfig();
      if (config && this.stateTimer > config.INVINCIBILITY_END) {
        return true;
      }
    }
    return this.isGuardBroken || this.state === DEFENSE_STATE.PARRY_RECOVERY;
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

  getGuardMeterPercent() {
    return (this.guardMeter / this.maxGuardMeter) * 100;
  }

  isGuardDanger() {
    return this.guardMeter <= DEFENSE_CONFIG.GUARD_METER.DANGER_THRESHOLD;
  }

  getDefenseStats() {
    return { ...this.stats };
  }

  // ===========================================================================
  // RESET
  // ===========================================================================

  reset() {
    this.guardMeter = this.maxGuardMeter;
    this.guardRegenTimer = 0;
    this.isGuardBroken = false;
    this.guardBrokenTimer = 0;
    this.state = DEFENSE_STATE.NEUTRAL;
    this.stateTimer = 0;
    this.blockstunRemaining = 0;
    this.blockInputTime = 0;
    this.lastPerfectBlock = false;
    this.perfectBlockFlashTimer = 0;
    this.parryInputTime = 0;
    this.parryActive = false;
    this.parrySuccessTimer = 0;
    this.backdashCooldown = 0;
    this.rollCooldown = 0;
    this.spotDodgeCooldown = 0;
    this.escapeTimer = 0;
    this.isInvincible = false;
    this.continuousBlockTime = 0;
    this.visualEffects = [];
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
    isSpecial: options.isSpecial || false,
    hitstun: options.hitstun || 0.2,
    blockstun: options.blockstun || null, // Uses default if null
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

  // Special attacks
  FIREBALL: createAttack({
    damage: 15,
    type: ATTACK_TYPE.SPECIAL,
    height: ATTACK_HEIGHT.MID,
    isSpecial: true,
    name: "Fireball",
  }),
  DRAGON_PUNCH: createAttack({
    damage: 20,
    type: ATTACK_TYPE.SPECIAL,
    height: ATTACK_HEIGHT.HIGH,
    isSpecial: true,
    name: "Dragon Punch",
  }),
  SPINNING_KICK: createAttack({
    damage: 18,
    type: ATTACK_TYPE.SPECIAL,
    height: ATTACK_HEIGHT.MID,
    isSpecial: true,
    name: "Spinning Kick",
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
 * 3. Parry system provides high-risk/high-reward option for skilled players
 * 4. Guard meter prevents infinite blocking and encourages offensive play
 * 5. Escape options provide counterplay against pressure
 * 6. Anti-turtle mechanics ensure matches stay dynamic
 *
 * SYSTEM WEAKNESSES (By Design):
 * ==============================
 * 1. Blocking consumes guard meter - can't block forever
 * 2. Wrong block direction = full damage
 * 3. Failed parry = heavily punishable
 * 4. Escape options have cooldowns and vulnerable frames
 * 5. Guard break leads to free damage
 *
 * EXAMPLE COMBAT SCENARIOS:
 * ========================
 *
 * Scenario 1: Pressure Defense
 * - Attacker throws jab > jab > heavy kick string
 * - Defender blocks standing for jabs (light guard damage)
 * - Defender must read the heavy kick and either:
 *   a) Continue blocking (takes chip + heavy guard damage)
 *   b) Perfect block (no chip, reduced guard damage, +frames)
 *   c) Parry (full punish opportunity, risky)
 *   d) Backdash (escape pressure, reset neutral)
 *
 * Scenario 2: Mixup Defense
 * - Attacker has frame advantage after blocked attack
 * - Attacker can go: overhead (must stand block) or low (must crouch block)
 * - Defender must guess correctly or take damage
 * - Option: Spot dodge on read (invincible, but punishable if read)
 *
 * Scenario 3: Guard Break Setup
 * - Defender's guard meter is at 20% (danger zone, flashing red)
 * - Attacker knows one more blocked special will break guard
 * - Defender options:
 *   a) Roll through attack (escape, but costs stamina + cooldown)
 *   b) Parry (risky, but resets situation if successful)
 *   c) Let guard break and accept the punish
 *   d) Try to interrupt with own attack (risky read)
 *
 * BALANCING CONSIDERATIONS:
 * ========================
 *
 * For Casual Players:
 * - Basic blocking is intuitive (hold back/down-back)
 * - Guard meter regenerates, allowing recovery from mistakes
 * - Backdash has generous invincibility for escaping pressure
 * - Visual feedback (flashing, colors) clearly communicates state
 *
 * For Competitive Players:
 * - Perfect block timing is tight but rewarding
 * - Parry timing is frame-tight, punishes whiffs heavily
 * - Anti-turtle mechanics prevent stalling
 * - Frame advantage system rewards knowledge
 *
 * Tuning Variables:
 * - PERFECT_BLOCK.WINDOW_MS: Increase for accessibility, decrease for depth
 * - GUARD_METER.REGEN_RATE: Lower = more offensive game
 * - PARRY.RECOVERY_FRAMES_FAIL: Higher = more risk for parry attempts
 * - ESCAPE cooldowns: Shorter = more defensive options
 * - ANTI_TURTLE thresholds: Tune based on average match pacing
 */
