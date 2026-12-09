/**
 * Fiche d'objet « équipement » pour Engrenages (ApplicationV2)
 */
import { BaseItemSheet } from "./base-item-sheet.js";

export class EngrenagesEquipmentSheet extends BaseItemSheet {
    /** @override */
    static DEFAULT_OPTIONS = {
        classes: ["engrenages", "sheet", "item", "equipment"]
    };

    /** @override */
    static PARTS = {
        body: { template: "systems/engrenages/templates/items/equipment-sheet.html" }
    };

    /** @override */
    static TABS = {
        primary: {
            initial: "description",
            tabs: [{ id: "description" }, { id: "attributes" }]
        }
    };
}
