/**
 * Feuille de PNJ pour Engrenages
 * @extends {BaseActorSheet}
 */
import { BaseActorSheet } from "./base-actor-sheet.js";

export class EngrenagesNpcSheet extends BaseActorSheet {
    /** @override */
    static DEFAULT_OPTIONS = {
        classes: ["engrenages", "sheet", "actor", "npc"],
        position: { width: 860, height: 680 }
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
}
