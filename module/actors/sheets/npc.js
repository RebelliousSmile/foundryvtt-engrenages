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
            rollCompetence: EngrenagesNpcSheet.#onRollCompetence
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
            tabs: [{ id: "competences" }, { id: "traits" }, { id: "background" }]
        }
    };

    /** @override */
    async _prepareContext(options) {
        const context = await super._prepareContext(options);
        // Le domaine occulte est une option du monde (réglage « skills.config »)
        context.occulteActif = game.settings.get("engrenages", "skills.config")?.enableOcculte ?? true;
        return context;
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
}
