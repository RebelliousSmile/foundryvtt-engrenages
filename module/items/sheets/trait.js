/**
 * Fiche d'objet « trait » pour Engrenages (ApplicationV2)
 */
import { BaseItemSheet } from "./base-item-sheet.js";

export class EngrenagesTraitSheet extends BaseItemSheet {
    /** @override */
    static DEFAULT_OPTIONS = {
        classes: ["engrenages", "sheet", "item", "trait"]
    };

    /** @override */
    static PARTS = {
        body: { template: "systems/engrenages/templates/items/trait-sheet.html" }
    };

    /** @override */
    static TABS = {
        primary: {
            initial: "description",
            tabs: [{ id: "description" }, { id: "effects" }]
        }
    };
}
