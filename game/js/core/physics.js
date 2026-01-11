// apply gravity to entities
export function applyGravity(entity, dt) {
    const gravity = 30; // pixels per second squared
    entity.velocity.y += gravity * dt;
    entity.position.y += entity.velocity.y;
}

// check if entity is on the ground
export function checkGroundCollision(entity, groundLevel) {

    // Simple ground collision
    if (entity.position.y >= groundLevel) {
        entity.position.y = groundLevel;
        entity.velocity.y = 0;
        return true;
    }
    return false;
}

// simple AABB collision detection
export function isColliding(entityA, entityB) {
    // AABB collision detection
    return !(
        entityA.position.x + entityA.width < entityB.position.x ||
        entityA.position.x > entityB.position.x + entityB.width ||
        entityA.position.y + entityA.height < entityB.position.y ||
        entityA.position.y > entityB.position.y + entityB.height
    );
}