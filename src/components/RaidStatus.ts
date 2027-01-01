

export class RaidStatus {
    timer: number = 0;
    allyPokemonMaxHealth: number[] = [];
    allyPokemonDamage: number[] = [];
    enemyPokemonMaxHealth: number = 0;
    enemyPokemonDamage: number = 0;
    allyCooldown: number = 0;
    enemyCooldown: number = 0;
    enemyPrepPhase: boolean = false;
    enemyMoveHitIn: number | null = null;
    enemyMoveHasHit: boolean = false;
    enemyMoveHitAt: number | null = null;
    enemyMoveHitAtRealTime: number = 0;
    enemyMovePendingHit: boolean = false;
    
    allyEnergy: number[] = [];
    enemyEnergy: number = 0;

    allyActiveMove: {move: any, isCharged: boolean, isSecondCharged?: boolean} | null = null;
    enemyActiveMove: {move: any, isCharged: boolean, isAnnounced?: boolean} | null = null;

    activeAllyIndex: number = 0;

    allyCurrentMessage: {message: string, duration: number, color: string, damage: number} | null = null;
    enemyCurrentMessage: {message: string, duration: number, color: string, damage: number} | null = null;
    globalCurrentMessage: {message: string, duration: number, color: string} | null = null;
    enrageCurrentMessage: {message: string, duration: number, color: string} | null = null;

    allyDodgeTurn: number = 0;

    damageReduction: number = 1;

    enrage: boolean = false;
    timeout: boolean = false;

    targetDodgeWindow: boolean = false;

    isRelobby: number = 0;
    frozenTime: number = 0;

    dodgeWindowStart: number = 0;
    dodgeWindowEnd: number = 0;

    lastHitTime: number = 0;
    lastEnemyHitTime: number = 0;

    hasDodged = false;
    relobbyTimer: number = 0;

    isSubdued: boolean = false;
    prevWasCharged: boolean = false;

    nextEnergyGainTurn: number | null = null;
    nextEnergyGainAmount: number = 0;

    chargedMoveCooldown: number = 0;

    // Index 0 is fast, index 1 is charged, and index 2 is the second charged move.
    allyDamageValues: number[][] = [];
    allyDamageValuesEnraged: number[][] = [];
    enemyDamageValues: number[][] = [];
    enemyDamageValuesReduced: number[][] = [];
    enemyDamageValuesEnraged: number[][] = [];
    enemyDamageValuesEnragedReduced: number[][] = [];

    allyTDO: number[] = [];
    allyActiveTurns: number[] = [];

    chargedMoveEnd: boolean = true;
    enemyAttackWasDodged: boolean = false;
    lastEnemyDamageReceived: number = 0;
    lastAllyDamageDone: number = 0;
    lastEnemyMoveType: string | null = null;

    chargedMoveChance = 0.3;

    relobbyWasPerformed: boolean = false;

    simulationLog: {
        turn: number;
        activeAllyIndex: number;
        currentDPS: number;
        isRelobbying: boolean;
        allyHP: string;
        allyEnergy: string;
        enemyHP: string;
        hasUsedChargedMove: boolean;
        partyPowerWasUsed: boolean;
        allyMessage: string | null;
        enemyMessage: string | null;
        currentEnemySelectedType: string | null;
        landedMove: "f" | "c" | "d" | "fr" | "cr" | "dr" | "c2" | "c2r" | null;
        landedMoveIndex: number | null;
        receivedDodgedDamage: boolean;
        lastDamageReceivedFromEnemy: number;
        lastDamageDoneToEnemy: number;
        currentEnemyMoveId: string | null;
    }[] = [];

    rngSeed: number = 0;

    enemyAttackAmount: number = 0;
    partyPowerCounter: number = 0;
    partyPowerActivated: boolean = false;
    partyPowerWasUsed: boolean = false;
    enemyQuickAttackUses: number = 0;
    enemyChargedAttackUses: number = 0;
    lastEnemyMoveId: string | null = null;


    constructor(pokemonCount: number, relobbyTimer: number) {
        this.timer = 0;
        this.allyPokemonMaxHealth = new Array(pokemonCount).fill(0);
        this.allyPokemonDamage = new Array(pokemonCount).fill(0);
        this.enemyPokemonMaxHealth = 0;
        this.enemyPokemonDamage = 0;
        this.allyCooldown = 0;
        this.enemyCooldown = 0;
        this.enemyPrepPhase = false;
        this.allyEnergy = new Array(pokemonCount).fill(0);
        this.enemyEnergy = 0;
        this.allyActiveMove = null;
        this.enemyActiveMove = null;
        this.activeAllyIndex = 0;
        this.allyCurrentMessage = null;
        this.enemyCurrentMessage = null;
        this.allyDodgeTurn = 0;
        this.damageReduction = 1;
        this.enrage = false;
        this.timeout = false;
        this.targetDodgeWindow = false;
        this.relobbyTimer = relobbyTimer;
        this.nextEnergyGainTurn = null;
        this.allyTDO = new Array(pokemonCount).fill(0);
        this.allyActiveTurns = new Array(pokemonCount).fill(0);
        this.rngSeed = Date.now() >>> 0;
    }
}

export class RaidStatusSummary {
    logEntry: RaidStep[] = [];
}

export class RaidStep {
    activeAlly: number = 0;
    moveSequence: string[] = []; // f for fast, c for charged, d for dodge
}