/**
 * Feuille de véhicule pour Engrenages
 * @extends {BaseActorSheet}
 */
import { BaseActorSheet } from "./base-actor-sheet.js";

export class EngrenagesVehicleSheet extends BaseActorSheet {
    /** @override */
    static DEFAULT_OPTIONS = {
        classes: ["engrenages", "sheet", "actor", "vehicle"],
        position: { width: 600, height: 600 }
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

    /** @override */
    async _onRender(context, options) {
        await super._onRender(context, options);

        // Tout ce qui suit nécessite que la feuille soit modifiable
        if (!this.isEditable) return;

        const lier = (selecteur, type, gestionnaire) => {
            this.element.querySelectorAll(selecteur).forEach(el => el.addEventListener(type, gestionnaire.bind(this)));
        };

        lier('.add-equipement', 'click', this._onAddEquipement);
        lier('.equipement-delete', 'click', this._onDeleteEquipement);
    }

    /**
     * Ajoute un nouvel équipement au véhicule
     * @param {Event} event - L'événement de clic
     * @private
     */
    async _onAddEquipement(event) {
        event.preventDefault();
        
        // Création d'un ID unique pour le nouvel équipement
        const id = foundry.utils.randomID(16);
        
        // Préparation des données de mise à jour
        const updateData = {};
        updateData[`system.equipements.${id}`] = {
            name: "Nouvel équipement",
            description: ""
        };
        
        // Mise à jour de l'acteur
        await this.actor.update(updateData);
    }

    /**
     * Supprime un équipement du véhicule
     * @param {Event} event - L'événement de clic
     * @private
     */
    async _onDeleteEquipement(event) {
        event.preventDefault();
        
        // Récupération de l'ID de l'équipement à supprimer
        const equipementItem = event.currentTarget.closest(".equipement-item");
        const equipementId = equipementItem.dataset.equipementId;
        
        if (!equipementId) return;
        
        // Confirmation de la suppression
        const confirmDelete = await this._confirm("Supprimer l'équipement", 'Êtes-vous sûr de vouloir supprimer cet équipement ?');
        
        if (!confirmDelete) return;
        
        // Préparation des données de mise à jour
        const updateData = {};
        updateData[`system.equipements.${equipementId}`] = _del;
        
        // Mise à jour de l'acteur
        await this.actor.update(updateData);
    }
}
