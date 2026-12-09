/**
 * Feuille de véhicule pour Engrenages
 * @extends {BaseActorSheet}
 */
import { BaseActorSheet } from "./base-actor-sheet.js";

export class EngrenagesVehicleSheet extends BaseActorSheet {
    /** @override */
    static DEFAULT_OPTIONS = {
        classes: ["engrenages", "sheet", "actor", "vehicle"],
        position: { width: 600, height: 600 },
        actions: {
            addEquipement: EngrenagesVehicleSheet.#onAddEquipement,
            deleteEquipement: EngrenagesVehicleSheet.#onDeleteEquipement
        }
    };

    /** @override */
    static PARTS = {
        body: { template: "systems/engrenages/templates/actors/vehicle-sheet.html" }
    };

    /** @override */
    async _prepareContext(options) {
        const context = await super._prepareContext(options);
        this._prepareVehicleData(context);
        return context;
    }

    /**
     * Prépare les données spécifiques aux véhicules
     * @param {Object} context - Contexte de la feuille
     * @private
     */
    _prepareVehicleData(context) {
        // Vous pouvez ajouter ici des calculs spécifiques pour l'affichage
        // Par exemple, calculer des modificateurs, des totaux, etc.
    }

    /**
     * Ajoute un équipement au véhicule.
     * @this {EngrenagesVehicleSheet}
     */
    static async #onAddEquipement() {
        await this.actor.update({
            [`system.equipements.${foundry.utils.randomID(16)}`]: { name: "Nouvel équipement", description: "" }
        });
    }

    /**
     * Supprime l'équipement de la ligne, après confirmation.
     * @this {EngrenagesVehicleSheet}
     * @param {PointerEvent} event - L'événement de clic
     * @param {HTMLElement} target - L'élément portant le `data-action`
     */
    static async #onDeleteEquipement(event, target) {
        const id = target.closest(".equipement-item")?.dataset.equipementId;
        if (!id) return;

        const confirme = await this._confirm("Supprimer l'équipement", "Êtes-vous sûr de vouloir supprimer cet équipement ?");
        if (!confirme) return;

        await this.actor.update({ [`system.equipements.${id}`]: _del });
    }
}
