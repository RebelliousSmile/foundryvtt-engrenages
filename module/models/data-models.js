/**
 * Modèles de données pour le système Engrenages
 * Utilise l'approche moderne des TypeDataModel de Foundry VTT
 */

// Raccourci pour les champs de données Foundry
const fields = foundry.data.fields;


/**
 * Convertit un tableau (ancienne forme) en objet indexé par identifiant
 * @param {Array|Object} value - Tableau ou objet déjà indexé
 * @param {Function} [mapEntry] - Transformation d'une entrée
 * @returns {Object} Objet indexé
 */
function arrayToIndexed(value, mapEntry = e => e) {
    if (!Array.isArray(value)) return value;
    const indexed = {};
    value.forEach((entry, i) => {
        const id = (entry && typeof entry === "object" && entry.id) || `legacy${i}`;
        indexed[id] = mapEntry(entry);
    });
    return indexed;
}

/**
 * Migration commune aux acteurs : anciennes jauges `resources.*` et collections en tableau
 * @param {Object} source - Données source de l'acteur
 */
function migrateActorSource(source) {
    // Anciennes jauges (resources.physical / mental / social / occult) -> gauges
    const legacyGauges = { physical: "physique", mental: "mental", social: "social", occult: "occulte" };
    if (source.resources && !source.gauges) {
        const gauges = {};
        for (const [oldKey, newKey] of Object.entries(legacyGauges)) {
            const g = source.resources[oldKey];
            if (g && typeof g === "object") gauges[newKey] = { value: g.value, max: g.max };
        }
        if (Object.keys(gauges).length) source.gauges = gauges;
    }
    // Spécialisations : ancienne forme { list: [...] }
    if (source.specialisations) {
        if (Array.isArray(source.specialisations.list)) {
            source.specialisations = arrayToIndexed(source.specialisations.list);
        } else if (Array.isArray(source.specialisations)) {
            source.specialisations = arrayToIndexed(source.specialisations);
        }
    }
    return source;
}

/**
 * Classe de base pour tous les modèles de données d'acteurs
 * @extends {foundry.abstract.TypeDataModel}
 */
export class BaseActorDataModel extends foundry.abstract.TypeDataModel {
    /** @override */
    static defineSchema() {
        return {
            biography: new fields.HTMLField({
                required: false,
                blank: true,
                initial: ""
            }),
            notes: new fields.HTMLField({
                required: false,
                blank: true,
                initial: ""
            })
        };
    }

    /** @override */
    static migrateData(source) {
        migrateActorSource(source);
        return super.migrateData(source);
    }

    /**
     * Préparation des données de base
     */
    prepareBaseData() {
        // Préparation commune à tous les types d'acteurs
    }

    /**
     * Préparation des données dérivées
     */
    prepareDerivedData() {
        // Calculs communs à tous les types d'acteurs
    }
}

/**
 * Modèle de données pour les compétences
 * Cette fonction génère dynamiquement le schéma des compétences en fonction de la configuration TOML
 */
function defineCompetencesSchema() {
    // Fonction helper pour créer une compétence
    const createSkill = () => ({
        value: new fields.NumberField({ initial: 0, min: 0, max: 10 })
    });
    
    // Vérifier si les paramètres du système sont disponibles
    const useSystemSettings = game && game.settings && game.settings.get;
    
    // Obtenir la configuration des compétences depuis les paramètres du système
    let skillsConfig;
    try {
        if (useSystemSettings) {
            // Essayer de récupérer la configuration depuis les paramètres du système
            skillsConfig = game.settings.get("engrenages", "skills.config");
        }
    } catch (error) {
        console.warn("Engrenages | Impossible de récupérer la configuration des compétences, utilisation des valeurs par défaut");
    }
    
    // Configuration par défaut si aucune n'est trouvée
    const defaultConfig = {
        // Configuration par défaut des champs et compétences
        fields: {
            physique: {
                enabled: true,
                skills: ["athletisme", "conduite", "escrime", "pugilat", "tir"]
            },
            mental: {
                enabled: true,
                skills: ["citadin", "milieuRural", "sciences", "traumatologie", "custom"]
            },
            social: {
                enabled: true,
                skills: ["argutie", "creativite", "faconde", "maraude", "representation"]
            },
            occulte: {
                enabled: true,
                skills: ["rituel", "mystere", "artefact"]
            }
        },
        enableOcculte: true
    };
    
    // Générer le schéma des compétences en fonction de la configuration
    const schema = {};
    
    // Vérifier si nous avons une configuration TOML
    if (useSystemSettings && game.engrenages && game.engrenages.configManager && game.engrenages.configManager.configuration) {
        const tomlConfig = game.engrenages.configManager.configuration;
        
        // Convertir la configuration TOML en configuration de compétences
        if (tomlConfig.competences && tomlConfig.competences.domaines) {
            const newConfig = {
                fields: {},
                enableOcculte: tomlConfig.options && tomlConfig.options.occulteActif
            };
            
            // Convertir les domaines de compétences
            Object.entries(tomlConfig.competences.domaines).forEach(([domaineName, domaineConfig]) => {
                newConfig.fields[domaineName] = {
                    enabled: true,
                    skills: domaineConfig.competences || []
                };
            });
            
            // Mettre à jour la configuration (lecture seule : aucun effet de bord dans defineSchema)
            skillsConfig = newConfig;
        }
    }
    
    // Utiliser la configuration ou les valeurs par défaut
    // Un réglage d'une ancienne forme (sans « fields ») est ignoré au profit des valeurs par défaut
    const config = skillsConfig?.fields ? skillsConfig : defaultConfig;
    
    // Parcourir les champs de compétences
    Object.entries(config.fields || {}).forEach(([fieldName, fieldConfig]) => {
        // Vérifier si le champ est activé
        if (fieldName === "occulte" && !config.enableOcculte) {
            return; // Ignorer le champ occulte s'il est désactivé
        }
        
        if (fieldConfig.enabled) {
            // Créer un objet pour stocker les compétences de ce champ
            const fieldSkills = {};
            
            // Ajouter les compétences actives pour ce champ
            fieldConfig.skills.forEach(skillName => {
                // Utiliser directement le nom de la compétence comme identifiant
                // car les templates utilisent ces identifiants directement
                const skillSchema = createSkill();
                // La compétence libre porte un libellé saisi par le joueur
                if (skillName === "custom") {
                    skillSchema.name = new fields.StringField({ initial: "" });
                }
                fieldSkills[skillName] = new fields.SchemaField(skillSchema);
            });
            
            // Le champ occulte porte un libellé affiché sur la fiche
            if (fieldName === "occulte") {
                fieldSkills.nom = new fields.StringField({ initial: "" });
            }
            
            // Ajouter le champ au schéma
            schema[fieldName] = new fields.SchemaField(fieldSkills);
        }
    });
    
    return schema;
}

/**
 * Modèle de données pour les jauges
 */
function defineGaugesSchema() {
    const gauge = () => new fields.SchemaField({
        value: new fields.NumberField({ initial: 10, min: 0 }),
        max: new fields.NumberField({ initial: 10, min: 0 })
    });
    return {
        gauges: new fields.SchemaField({
            physique: gauge(),
            mental: gauge(),
            social: gauge(),
            occulte: gauge()
        })
    };
}

/**
 * Modèle de données pour les spécialisations
 */
function defineSpecialisationsSchema() {
    return {
        // Indexées par identifiant : suppression par `system.specialisations.<id> = _del`
        // Compétences libres ajoutées par le joueur dans une catégorie, indexées par identifiant
        competencesLibres: new fields.TypedObjectField(new fields.SchemaField({
            name: new fields.StringField({ initial: "" }),
            category: new fields.StringField({ initial: "" }),
            value: new fields.NumberField({ initial: 0, min: 0, max: 10 })
        })),
        specialisations: new fields.TypedObjectField(new fields.SchemaField({
            name: new fields.StringField({ initial: "" }),
            category: new fields.StringField({ initial: "" }),
            // Clé de la compétence à laquelle la spécialisation se rattache (vide : ancienne donnée sans rattachement)
            competence: new fields.StringField({ initial: "" }),
            value: new fields.NumberField({ initial: 1, min: 0, max: 10 })
        }))
    };
}

/**
 * Modèle de données pour les traits
 */
function defineTraitsSchema() {
    return {
        personality: new fields.ArrayField(new fields.SchemaField({
            id: new fields.StringField({ required: true }),
            name: new fields.StringField({ required: true }),
            value: new fields.NumberField({ initial: 1, min: 1, max: 3 }),
            description: new fields.StringField({ initial: "" })
        })),
        background: new fields.ArrayField(new fields.SchemaField({
            id: new fields.StringField({ required: true }),
            name: new fields.StringField({ required: true }),
            value: new fields.NumberField({ initial: 1, min: 1, max: 3 }),
            description: new fields.StringField({ initial: "" })
        }))
    };
}

/**
 * Modèle de données pour les personnages joueurs
 * @extends {BaseActorDataModel}
 */
export class CharacterDataModel extends BaseActorDataModel {
    /** @override */
    static defineSchema() {
        const baseSchema = super.defineSchema();
        return {
            ...baseSchema,
            ...defineCompetencesSchema(),
            ...defineGaugesSchema(),
            ...defineSpecialisationsSchema(),
            ...defineTraitsSchema(),
            details: new fields.SchemaField({
                nom: new fields.StringField({ initial: "" }),
                joueur: new fields.StringField({ initial: "" }),
                univers: new fields.StringField({ initial: "" }),
                partie: new fields.StringField({ initial: "" })
            }),
            equipment: new fields.SchemaField({
                slot1: new fields.StringField({ initial: "" }),
                slot2: new fields.StringField({ initial: "" }),
                slot3: new fields.StringField({ initial: "" }),
                slot4: new fields.StringField({ initial: "" }),
                slot5: new fields.StringField({ initial: "" }),
                slot6: new fields.StringField({ initial: "" }),
                slot7: new fields.StringField({ initial: "" }),
                slot8: new fields.StringField({ initial: "" }),
                slot9: new fields.StringField({ initial: "" })
            })
        };
    }

    /** @override */
    prepareDerivedData() {
        super.prepareDerivedData();
        // Calculs spécifiques aux personnages joueurs
    }
}

/**
 * Modèle de données pour les PNJ
 * @extends {BaseActorDataModel}
 */
export class NpcDataModel extends BaseActorDataModel {
    /** @override */
    static defineSchema() {
        const baseSchema = super.defineSchema();
        // La fiche de PNJ ne porte qu'une valeur par champ (pas de compétences détaillées)
        const field = (extra = {}) => new fields.SchemaField({
            value: new fields.NumberField({ initial: 0, min: 0, max: 10 }),
            ...extra
        });
        return {
            ...baseSchema,
            physique: field(),
            mental: field(),
            social: field(),
            occulte: field({ nom: new fields.StringField({ initial: "" }) }),
            ...defineGaugesSchema(),
            details: new fields.SchemaField({
                nom: new fields.StringField({ initial: "" }),
                type: new fields.StringField({ initial: "" }),
                description: new fields.StringField({ initial: "" }),
                faction: new fields.StringField({ initial: "" }),
                role: new fields.StringField({ initial: "" }),
                threat: new fields.NumberField({ initial: 1, min: 1, max: 10 })
            }),
            // Ancien champ « capacités » : remplacé par des traits (objets), converti par la migration
            abilities: new fields.TypedObjectField(new fields.SchemaField({
                name: new fields.StringField({ initial: "" }),
                description: new fields.StringField({ initial: "" })
            })),
            gmNotes: new fields.HTMLField({ initial: "" })
        };
    }

    /** @override */
    prepareDerivedData() {
        super.prepareDerivedData();
        // Calculs spécifiques aux PNJ
    }
}

/**
 * Modèle de données pour les véhicules
 * @extends {BaseActorDataModel}
 */
export class VehicleDataModel extends BaseActorDataModel {
    /** @override */
    static defineSchema() {
        const baseSchema = super.defineSchema();
        return {
            ...baseSchema,
            details: new fields.SchemaField({
                nom: new fields.StringField({ initial: "" }),
                type: new fields.StringField({ initial: "" }),
                description: new fields.StringField({ initial: "" })
            }),
            stats: new fields.SchemaField({
                vitesse: new fields.NumberField({ initial: 5, min: 0, max: 10 }),
                maniabilite: new fields.NumberField({ initial: 5, min: 0, max: 10 }),
                robustesse: new fields.NumberField({ initial: 5, min: 0, max: 10 })
            }),
            etat: new fields.SchemaField({
                value: new fields.NumberField({ initial: 10, min: 0, max: 10 }),
                max: new fields.NumberField({ initial: 10, min: 0 })
            }),
            // Équipements indexés par identifiant
            equipements: new fields.TypedObjectField(new fields.SchemaField({
                name: new fields.StringField({ initial: "" }),
                description: new fields.StringField({ initial: "" })
            }))
        };
    }

    /** @override */
    static migrateData(source) {
        source.equipements = arrayToIndexed(source.equipements);
        return super.migrateData(source);
    }

    /** @override */
    prepareDerivedData() {
        super.prepareDerivedData();
        // Calculs spécifiques aux véhicules
    }
}

/**
 * Modèle de données pour les organisations
 * @extends {BaseActorDataModel}
 */
export class OrganizationDataModel extends BaseActorDataModel {
    /** @override */
    static defineSchema() {
        const baseSchema = super.defineSchema();
        return {
            ...baseSchema,
            details: new fields.SchemaField({
                nom: new fields.StringField({ initial: "" }),
                type: new fields.StringField({ initial: "" }),
                description: new fields.StringField({ initial: "" })
            }),
            influence: new fields.SchemaField({
                politique: new fields.NumberField({ initial: 0, min: 0, max: 10 }),
                economique: new fields.NumberField({ initial: 0, min: 0, max: 10 }),
                militaire: new fields.NumberField({ initial: 0, min: 0, max: 10 }),
                sociale: new fields.NumberField({ initial: 0, min: 0, max: 10 })
            }),
            ressources: new fields.SchemaField({
                finances: new fields.NumberField({ initial: 5, min: 0, max: 10 }),
                personnel: new fields.NumberField({ initial: 5, min: 0, max: 10 }),
                equipement: new fields.NumberField({ initial: 5, min: 0, max: 10 })
            }),
            membres: new fields.ArrayField(new fields.SchemaField({
                name: new fields.StringField({ initial: "" }),
                role: new fields.StringField({ initial: "" })
            }))
        };
    }

    /** @override */
    static migrateData(source) {
        // Anciens membres : simples chaînes
        if (Array.isArray(source.membres)) {
            source.membres = source.membres.map(m => typeof m === "string" ? { name: m, role: "" } : m);
        }
        return super.migrateData(source);
    }

    /** @override */
    prepareDerivedData() {
        super.prepareDerivedData();
        // Calculs spécifiques aux organisations
    }
}

/**
 * Classe de base pour tous les modèles de données d'objets
 * @extends {foundry.abstract.TypeDataModel}
 */
export class BaseItemDataModel extends foundry.abstract.TypeDataModel {
    /** @override */
    static defineSchema() {
        return {
            description: new fields.HTMLField({
                required: false,
                blank: true,
                initial: ""
            }),
            notes: new fields.HTMLField({
                required: false,
                blank: true,
                initial: ""
            })
        };
    }

    /**
     * Préparation des données de base
     */
    prepareBaseData() {
        // Préparation commune à tous les types d'objets
    }

    /**
     * Préparation des données dérivées
     */
    prepareDerivedData() {
        // Calculs communs à tous les types d'objets
    }
}

/**
 * Modèle de données pour l'équipement
 * @extends {BaseItemDataModel}
 */
export class EquipmentDataModel extends BaseItemDataModel {
    /** @override */
    static defineSchema() {
        const baseSchema = super.defineSchema();
        return {
            ...baseSchema,
            equipmentType: new fields.StringField({
                initial: "gear",
                choices: ["weapon", "armor", "gear", "consumable"]
            }),
            value: new fields.NumberField({ initial: 0, min: 0 }),
            weight: new fields.NumberField({ initial: 0, min: 0 }),
            quantity: new fields.NumberField({ initial: 1, min: 0, integer: true }),
            damage: new fields.StringField({ initial: "" }),
            protection: new fields.NumberField({ initial: 0, min: 0 })
        };
    }

    /** @override */
    static migrateData(source) {
        // Ancienne forme : type, price, weapon.damage, armor.protection
        if (source.type && !source.equipmentType) {
            const known = ["weapon", "armor", "consumable"];
            source.equipmentType = known.includes(source.type) ? source.type : "gear";
        }
        if (source.price !== undefined && source.value === undefined) source.value = source.price;
        if (source.weapon?.damage && source.damage === undefined) source.damage = source.weapon.damage;
        if (source.armor?.protection !== undefined && source.protection === undefined) source.protection = source.armor.protection;
        return super.migrateData(source);
    }

    /** @override */
    prepareDerivedData() {
        super.prepareDerivedData();
        // Calculs spécifiques à l'équipement
    }
}

/**
 * Modèle de données pour les compétences
 * @extends {BaseItemDataModel}
 */
export class SkillDataModel extends BaseItemDataModel {
    /** @override */
    static defineSchema() {
        const baseSchema = super.defineSchema();
        return {
            ...baseSchema,
            category: new fields.StringField({
                initial: "physique",
                choices: ["physique", "mental", "social", "occulte"]
            }),
            value: new fields.NumberField({ initial: 0, min: 0, max: 10 }),
            // Spécialisations indexées par identifiant
            specializations: new fields.TypedObjectField(new fields.SchemaField({
                name: new fields.StringField({ initial: "" }),
                value: new fields.NumberField({ initial: 1, min: 0, max: 10 })
            }))
        };
    }

    /** @override */
    static migrateData(source) {
        // Ancienne forme : champ, rank
        if (source.champ && !source.category) source.category = source.champ;
        if (source.rank !== undefined && source.value === undefined) source.value = source.rank;
        return super.migrateData(source);
    }

    /** @override */
    prepareDerivedData() {
        super.prepareDerivedData();
        // Calculs spécifiques aux compétences
    }
}

/**
 * Modèle de données pour les traits
 * @extends {BaseItemDataModel}
 */
export class TraitDataModel extends BaseItemDataModel {
    /** @override */
    static defineSchema() {
        const baseSchema = super.defineSchema();
        return {
            ...baseSchema,
            traitType: new fields.StringField({
                initial: "personality",
                choices: ["personality", "background", "goal", "flaw", "bond"]
            }),
            value: new fields.NumberField({ initial: 1, min: 1, max: 3 }),
            effect: new fields.StringField({ initial: "" }),
            bonusExamples: new fields.StringField({ initial: "" }),
            malusExamples: new fields.StringField({ initial: "" })
        };
    }

    /** @override */
    static migrateData(source) {
        // Anciens types retirés (physical, social) : rattachés à la personnalité
        if (["physical", "social"].includes(source.traitType)) source.traitType = "personality";
        return super.migrateData(source);
    }

    /** @override */
    prepareDerivedData() {
        super.prepareDerivedData();
        // Calculs spécifiques aux traits
    }
}

/**
 * Modèle de données pour les jauges (objet)
 * @extends {BaseItemDataModel}
 */
export class GaugeDataModel extends BaseItemDataModel {
    /** @override */
    static defineSchema() {
        const baseSchema = super.defineSchema();
        return {
            ...baseSchema,
            value: new fields.NumberField({ initial: 10, min: 0 }),
            max: new fields.NumberField({ initial: 10, min: 0 })
        };
    }
}
