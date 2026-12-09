/**
 * Fiche d'objet « jauge » pour Engrenages (ApplicationV2)
 */
import { BaseItemSheet } from "./base-item-sheet.js";

export class EngrenagesGaugeSheet extends BaseItemSheet {
    /** @override */
    static DEFAULT_OPTIONS = {
        classes: ["engrenages", "sheet", "item", "gauge"],
        position: { width: 450, height: 400 }
    };

    /** @override */
    static PARTS = {
        body: { template: "systems/engrenages/templates/items/gauge-sheet.html" }
    };

    /** @override */
    static TABS = {
        primary: {
            initial: "description",
            tabs: [{ id: "description" }, { id: "attributes" }]
        }
    };
}
