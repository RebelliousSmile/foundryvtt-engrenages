/**
 * Feuille d'organisation pour Engrenages
 * @extends {BaseActorSheet}
 */
import { BaseActorSheet } from "./base-actor-sheet.js";

export class EngrenagesOrganizationSheet extends BaseActorSheet {
    /** @override */
    static DEFAULT_OPTIONS = {
        classes: ["engrenages", "sheet", "actor", "organization"],
        position: { width: 600, height: 650 }
    };

    /** @override */
    static PARTS = {
        body: { template: "systems/engrenages/templates/actors/organization-sheet.html" }
    };

    /** @override */
    async _prepareContext(options) {
        const context = await super._prepareContext(options);
        this._prepareOrganizationData(context);
        return context;
    }

    /**
     * Prépare les données spécifiques aux organisations
     * @param {Object} context - Contexte de la feuille
     * @private
     */
    _prepareOrganizationData(context) {
        // Vous pouvez ajouter ici des calculs spécifiques pour l'affichage
        // Par exemple, calculer des modificateurs, des totaux, etc.
        
        // S'assurer que la liste des membres existe
        if (!context.system.membres) {
            context.system.membres = [];
        }
    }

    /** @override */
    async _onRender(context, options) {
        await super._onRender(context, options);

        // Tout ce qui suit nécessite que la feuille soit modifiable
        if (!this.isEditable) return;

        const lier = (selecteur, type, gestionnaire) => {
            this.element.querySelectorAll(selecteur).forEach(el => el.addEventListener(type, gestionnaire.bind(this)));
        };

        lier('.add-membre', 'click', this._onAddMembre);
        lier('.membre-delete', 'click', this._onDeleteMembre);
    }

    /**
     * Ajoute un nouveau membre à l'organisation
     * @param {Event} event - L'événement de clic
     * @private
     */
    async _onAddMembre(event) {
        event.preventDefault();
        
        // Récupération de la liste actuelle des membres
        const membres = foundry.utils.deepClone(this.actor.system.membres || []);
        
        // Ajout d'un nouveau membre
        membres.push({
            name: "Nouveau membre",
            role: "Rôle"
        });
        
        // Mise à jour de l'acteur
        await this.actor.update({ "system.membres": membres });
    }

    /**
     * Supprime un membre de l'organisation
     * @param {Event} event - L'événement de clic
     * @private
     */
    async _onDeleteMembre(event) {
        event.preventDefault();
        
        // Récupération de l'index du membre à supprimer
        const membreItem = event.currentTarget.closest(".membre-item");
        const index = membreItem.dataset.index;
        
        if (index === undefined) return;
        
        // Confirmation de la suppression
        const confirmDelete = await this._confirm("Supprimer le membre", 'Êtes-vous sûr de vouloir supprimer ce membre ?');
        
        if (!confirmDelete) return;
        
        // Récupération de la liste actuelle des membres
        const membres = foundry.utils.deepClone(this.actor.system.membres || []);
        
        // Suppression du membre
        membres.splice(index, 1);
        
        // Mise à jour de l'acteur
        await this.actor.update({ "system.membres": membres });
    }

}
