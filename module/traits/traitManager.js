/**
 * Gestionnaire des traits pour le système Engrenages
 * Permet d'appliquer les bonus et malus des traits lors des jets de dés
 */

import { EngrenagesRoll } from "../dice/roll.js";

export class TraitManager {
    /**
     * Initialise le gestionnaire de traits
     */
    static init() {
        // Enregistrement des hooks
        Hooks.on("preRollEngrenagesDice", TraitManager._onPreRollEngrenagesDice);
    }

    /**
     * Modifie le jet de dés pour inclure les bonus des traits
     * @param {Object} data - Les données du jet de dés
     * @private
     */
    static _onPreRollEngrenagesDice(data) {
        // Récupérer le bonus des traits depuis le formulaire
        const traitBonus = parseInt(document.querySelector("input[name=trait-bonus]")?.value) || 0;
        
        // Ajouter le bonus au jet
        if (traitBonus) {
            data.bonus = (data.bonus || 0) + traitBonus;
            data.flavor = `${data.flavor || ""} (${game.i18n.localize("ENGRENAGES.Trait.BonusApplied")}: +${traitBonus})`;
        }
    }

    /**
     * Applique un bonus de trait à un acteur pour un jet de dés spécifique
     * @param {Actor} actor - L'acteur concerné
     * @param {Item} trait - Le trait à appliquer
     * @param {boolean} isBonus - Indique s'il s'agit d'un bonus (true) ou d'un malus (false)
     * @deprecated Utilisez applyTraitForRoll à la place
     */
    static async appliquerTraitPourJet(actor, trait, isBonus = true) {
        return this.applyTraitForRoll(actor, trait, isBonus);
    }
    
    /**
     * Apply a trait bonus to an actor for a specific dice roll
     * @param {Actor} actor - The actor concerned
     * @param {Item} trait - The trait to apply
     * @param {boolean} isBonus - Indicates if it's a bonus (true) or a malus (false)
     */
    static async applyTraitForRoll(actor, trait, isBonus = true) {
        if (!actor || !trait) return;
        
        // Créer un dialogue pour demander quel jet effectuer avec ce trait
        const competences = [
            ...Object.keys(actor.system.physique || {}).filter(k => k !== "custom"),
            ...Object.keys(actor.system.mental || {}).filter(k => k !== "custom"),
            ...Object.keys(actor.system.social || {}).filter(k => k !== "custom"),
            ...Object.keys(actor.system.occulte || {}).filter(k => k !== "rituel" && k !== "mystere" && k !== "artefact" && k !== "nom")
        ];
        
        const options = competences.map(c => {
            let label = CONFIG.engrenages.config.competencesPhysiques[c] || 
                        CONFIG.engrenages.config.competencesMentales[c] || 
                        CONFIG.engrenages.config.competencesSociales[c] || c;
            
            if (typeof label === "string" && label.startsWith("ENGRENAGES.")) {
                label = game.i18n.localize(label);
            }
            
            return `<option value="${c}">${label}</option>`;
        }).join("");
        
        const sign = isBonus ? "+" : "-";
        const value = trait.system.value;
        const title = isBonus ? 
            game.i18n.format("ENGRENAGES.Trait.ApplyBonusTitle", {name: trait.name, value: value}) : 
            game.i18n.format("ENGRENAGES.Trait.ApplyMalusTitle", {name: trait.name, value: value});
        
        const content = `
            <form>
                <div class="form-group">
                    <label>${game.i18n.localize("ENGRENAGES.Competence.Select")}</label>
                    <select name="competence">
                        ${options}
                    </select>
                </div>
                <div class="form-group">
                    <label>${game.i18n.localize("ENGRENAGES.Trait.Modifier")}</label>
                    <div class="trait-modifier">
                        <span>${sign}${value}</span>
                    </div>
                </div>
            </form>
        `;
        
        foundry.applications.api.DialogV2.wait({
            window: { title },
            content,
            rejectClose: false,
            buttons: [
                {
                    action: "roll",
                    icon: "fas fa-dice",
                    label: game.i18n.localize("ENGRENAGES.Roll.Label"),
                    default: true,
                    callback: async (event, button) => {
                        const competence = button.form.elements.competence.value;
                        if (!competence) return;
                        
                        // Déterminer la catégorie de la compétence
                        let category = "";
                        if (actor.system.physique[competence]) category = "physique";
                        else if (actor.system.mental[competence]) category = "mental";
                        else if (actor.system.social[competence]) category = "social";
                        else if (actor.system.occulte[competence]) category = "occulte";
                        
                        if (!category) return;
                        
                        // Préparer les données pour le jet
                        const competenceData = actor.system[category][competence];
                        const label = CONFIG.engrenages.config[`competences${category.charAt(0).toUpperCase() + category.slice(1)}s`]?.[competence] || competence;
                        
                        // Détermination du bonus basé sur la formation
                        const formationBonus = competenceData.trained ? 2 : 0;
                        const valeur = parseInt(competenceData.value) || 0;
                        const total = valeur + formationBonus;
                        
                        // Ajouter le bonus ou malus du trait
                        const traitModifier = isBonus ? value : -value;
                        
                        // Lancer de dés
                        await EngrenagesRoll.rollCompetence(actor, {
                            category,
                            competence,
                            label: typeof label === "string" && label.startsWith("ENGRENAGES.") ? game.i18n.localize(label) : label,
                            value: total,
                            bonus: traitModifier,
                            flavor: `${trait.name} (${isBonus ? "Bonus" : "Malus"}: ${sign}${value})`
                        });
                    }
                },
                {
                    action: "cancel",
                    icon: "fas fa-times",
                    label: game.i18n.localize("Cancel")
                }
            ]
        });
    }
}
