/**
 * Système Engrenages pour FoundryVTT
 * Un système de jeu générique avec de nombreuses règles optionnelles
 */

// Import des modules
import { EngrenagesConfig } from "./config.js";
import { EngrenagesSettings } from "./settings.js";
import { EngrenajesMigration } from "./migration.js";
// Import des modèles de données modernes
import { CharacterDataModel, NpcDataModel, VehicleDataModel, OrganizationDataModel } from "./models/data-models.js";
import { EquipmentDataModel, SkillDataModel, TraitDataModel, GaugeDataModel } from "./models/data-models.js";
// Import du gestionnaire de configuration TOML
import { ConfigurationEngrenages } from "./config/config-manager.js";
// Import du gestionnaire de modules
import { ModuleManager } from "./core/module-manager.js";
import { EngrenagesActor } from "./actors/actor.js";
import { EngrenagesItem } from "./items/item.js";
import { EngrenagesCharacterSheet } from "./actors/sheets/character.js";
import { EngrenagesNpcSheet } from "./actors/sheets/npc.js";
import { EngrenagesVehicleSheet } from "./actors/sheets/vehicle.js";
import { EngrenagesOrganizationSheet } from "./actors/sheets/organization.js";
import { EngrenagesTraitSheet } from "./items/sheets/trait.js";
import { EngrenagesEquipmentSheet } from "./items/sheets/equipment.js";
import { EngrenagesSkillSheet } from "./items/sheets/skill.js";
import { EngrenagesGaugeSheet } from "./items/sheets/gauge.js";
import { preloadHandlebarsTemplates } from "./utils/templates.js";
import { EngrenagesHelpers } from "./utils/helpers.js";
import { EngrenagesHooks } from "./utils/hooks.js";
import { EngrenagesRoll } from "./dice/roll.js";
import { TraitManager } from "./traits/traitManager.js";
import { EngrenagesTokenHUD } from "./utils/token-hud.js";
import { GaugeManager } from "./utils/gauge-manager.js";

/* -------------------------------------------- */
/*  Initialisation de Foundry VTT               */
/* -------------------------------------------- */

/**
 * Fonction d'internationalisation
 */
export function localize(key) {
    if (!game?.i18n?.localize) {
        console.error("Système d'internationalisation non disponible");
        return key;
    }
    return game.i18n.localize(key);
}

/**
 * Enregistrement des modèles de données
 */
function registerDataModels() {
    try {
        // Enregistrement des modèles de données d'acteurs
        CONFIG.Actor.dataModels = {
            character: CharacterDataModel,
            npc: NpcDataModel,
            vehicle: VehicleDataModel,
            organization: OrganizationDataModel
        };
        
        // Enregistrement des modèles de données d'objets
        CONFIG.Item.dataModels = {
            equipment: EquipmentDataModel,
            skill: SkillDataModel,
            trait: TraitDataModel,
            gauge: GaugeDataModel
        };
        
        console.log("Engrenages: Modèles de données enregistrés avec succès");
    } catch (error) {
        console.error("Engrenages: Erreur lors de l'enregistrement des modèles de données", error);
    }
}

/* -------------------------------------------- */
/*  Hooks Foundry VTT                           */
/* -------------------------------------------- */

Hooks.once("init", async function() {
    console.log("Engrenages | Initialisation du système Engrenages");
    
    // Paramètres d'abord : les modèles de données (véhicule, organisation) lisent les réglages des modules
    EngrenagesSettings.registerSettings();

    // Enregistrement des modèles de données
    registerDataModels();
    
    // Configuration du système
    game.engrenages = {
        EngrenagesActor,
        EngrenagesItem,
        EngrenagesRoll,
        config: EngrenagesConfig,
        configManager: ConfigurationEngrenages,
        moduleManager: ModuleManager,
        tokenHUD: EngrenagesTokenHUD,
        gaugeManager: GaugeManager,
        dailyRecoveryRegistered: false
    };
    
    // Enregistrement des classes de documents
    CONFIG.Actor.documentClass = EngrenagesActor;
    CONFIG.Item.documentClass = EngrenagesItem;
    
    // Libellés des types d'acteurs (clés TYPES.Actor.* de lang/*.json), lus par Actor.createDialog
    CONFIG.Actor.typeLabels = {
        character: "TYPES.Actor.character",
        npc: "TYPES.Actor.npc",
        vehicle: "TYPES.Actor.vehicle",
        organization: "TYPES.Actor.organization"
    };
    // Configuration du système : lue par les fiches (« config » du contexte) et le gestionnaire de traits
    CONFIG.engrenages = CONFIG.engrenages || {};
    CONFIG.engrenages.config = EngrenagesConfig;
    
    // Enregistrement des feuilles (ApplicationV2) : les fiches cœur v14 sont retirées
    foundry.documents.collections.Actors.unregisterSheet("core", foundry.applications.sheets.ActorSheetV2);
    foundry.documents.collections.Items.unregisterSheet("core", foundry.applications.sheets.ItemSheetV2);

    const fichesActeur = [
        [EngrenagesCharacterSheet, "character", "ENGRENAGES.SheetCharacter"],
        [EngrenagesNpcSheet, "npc", "ENGRENAGES.SheetNPC"],
        [EngrenagesVehicleSheet, "vehicle", "ENGRENAGES.SheetVehicle"],
        [EngrenagesOrganizationSheet, "organization", "ENGRENAGES.SheetOrganization"]
    ];
    for (const [classe, type, label] of fichesActeur) {
        foundry.documents.collections.Actors.registerSheet("engrenages", classe, { types: [type], makeDefault: true, label });
    }

    const fichesObjet = [
        [EngrenagesTraitSheet, "trait", "ENGRENAGES.SheetTrait"],
        [EngrenagesEquipmentSheet, "equipment", "ENGRENAGES.SheetEquipment"],
        [EngrenagesSkillSheet, "skill", "ENGRENAGES.SheetSkill"],
        [EngrenagesGaugeSheet, "gauge", "ENGRENAGES.SheetGauge"]
    ];
    for (const [classe, type, label] of fichesObjet) {
        foundry.documents.collections.Items.registerSheet("engrenages", classe, { types: [type], makeDefault: true, label });
    }

    // Préchargement des templates Handlebars
    preloadHandlebarsTemplates();
    
    // Initialisation des helpers Handlebars
    EngrenagesHelpers.init();
    
    // Initialisation des hooks
    EngrenagesHooks.init();
    
    // Initialisation du gestionnaire de traits
    TraitManager.init();
});

/**
 * Hook exécuté lorsque Foundry est prêt
 */
Hooks.once("ready", async function() {
    // Vérification des migrations
    await EngrenajesMigration.checkMigration();
    
    // Initialisation de la configuration TOML
    await ConfigurationEngrenages.init();
    
    // Initialisation du gestionnaire de modules
    ModuleManager.init();
    
    // Initialisation du HUD de token avec les 4 jauges
    EngrenagesTokenHUD.init();
    
    // Initialisation du gestionnaire de jauges
    GaugeManager.init();
});

/**
 * Hook pour les messages de chat
 */
Hooks.on("renderChatMessageHTML", (message, html) => {
    EngrenagesRoll.activateListeners(message, html);
});
