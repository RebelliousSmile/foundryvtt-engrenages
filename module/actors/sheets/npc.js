/**
 * Feuille de PNJ pour Engrenages
 * @extends {BaseActorSheet}
 */
import { EngrenagesRoll } from "../../dice/roll.js";
import { BaseActorSheet } from "./base-actor-sheet.js";

export class EngrenagesNpcSheet extends BaseActorSheet {
    /** @override */
    static DEFAULT_OPTIONS = {
        classes: ["engrenages", "sheet", "actor", "npc"],
        position: { width: 860, height: 680 },
        actions: {
            rollCompetence: EngrenagesNpcSheet.#onRollCompetence,
            addAbility: EngrenagesNpcSheet.#onAddAbility,
            deleteAbility: EngrenagesNpcSheet.#onDeleteAbility
        }
    };

    /** @override */
    static PARTS = {
        body: { template: "systems/engrenages/templates/actors/npc-sheet.html" }
    };

    /** @override */
    static TABS = {
        primary: {
            initial: "competences",
            tabs: [{ id: "competences" }, { id: "capacites" }, { id: "background" }]
        }
    };

    /** @override */
    async _prepareContext(options) {
        const context = await super._prepareContext(options);
        // Le domaine occulte est une option du monde (réglage « skills.config »)
        context.occulteActif = game.settings.get("engrenages", "skills.config")?.enableOcculte ?? true;
        this._prepareNpcData(context);
        return context;
    }

    /**
     * Prépare les données spécifiques aux PNJ
     * @param {Object} context - Contexte de la feuille
     * @private
     */
    _prepareNpcData(context) {
        // Vous pouvez ajouter ici des calculs spécifiques pour l'affichage
        // Par exemple, calculer des modificateurs, des totaux, etc.
        
        // S'assurer que la structure des capacités existe
        if (!context.system.abilities) {
            context.system.abilities = {};
        }
    }

    /**
     * Lance les dés pour la catégorie de la ligne.
     * @this {EngrenagesNpcSheet}
     * @param {PointerEvent} event - L'événement de clic
     * @param {HTMLElement} target - L'élément portant le `data-action`
     */
    static async #onRollCompetence(event, target) {
        const category = target.dataset.category;
        if (!category) return;

        await EngrenagesRoll.rollCompetence(this.actor, {
            category,
            label: game.i18n.localize(`ENGRENAGES.Fields.${category.charAt(0).toUpperCase()}${category.slice(1)}`),
            value: parseInt(this.actor.system[category]?.value) || 0
        });
    }

    /**
     * Ajoute une capacité au PNJ.
     * @this {EngrenagesNpcSheet}
     */
    static async #onAddAbility() {
        await this.actor.update({
            [`system.abilities.${foundry.utils.randomID(16)}`]: { name: "Nouvelle capacité", description: "" }
        });
    }

    /**
     * Supprime la capacité de la ligne, après confirmation.
     * @this {EngrenagesNpcSheet}
     * @param {PointerEvent} event - L'événement de clic
     * @param {HTMLElement} target - L'élément portant le `data-action`
     */
    static async #onDeleteAbility(event, target) {
        const id = target.closest(".ability-item")?.dataset.abilityId;
        if (!id) return;

        const confirme = await this._confirm("Supprimer la capacité", "Êtes-vous sûr de vouloir supprimer cette capacité ?");
        if (!confirme) return;

        await this.actor.update({ [`system.abilities.${id}`]: _del });
    }
}
