/**
 * Feuille d'organisation pour Engrenages
 * @extends {BaseActorSheet}
 */
import { BaseActorSheet } from "./base-actor-sheet.js";

export class EngrenagesOrganizationSheet extends BaseActorSheet {
    /** @override */
    static DEFAULT_OPTIONS = {
        classes: ["engrenages", "sheet", "actor", "organization"],
        position: { width: 600, height: 650 },
        actions: {
            addMembre: EngrenagesOrganizationSheet.#onAddMembre,
            deleteMembre: EngrenagesOrganizationSheet.#onDeleteMembre
        }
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

    /**
     * Ajoute un membre à l'organisation.
     * @this {EngrenagesOrganizationSheet}
     */
    static async #onAddMembre() {
        const membres = foundry.utils.deepClone(this.actor.system.membres || []);
        membres.push({ name: "Nouveau membre", role: "Rôle" });
        await this.actor.update({ "system.membres": membres });
    }

    /**
     * Supprime le membre de la ligne, après confirmation.
     * @this {EngrenagesOrganizationSheet}
     * @param {PointerEvent} event - L'événement de clic
     * @param {HTMLElement} target - L'élément portant le `data-action`
     */
    static async #onDeleteMembre(event, target) {
        const index = Number(target.closest(".membre-item")?.dataset.index);
        if (Number.isNaN(index)) return;

        const confirme = await this._confirm("Supprimer le membre", "Êtes-vous sûr de vouloir supprimer ce membre ?");
        if (!confirme) return;

        const membres = foundry.utils.deepClone(this.actor.system.membres || []);
        membres.splice(index, 1);
        await this.actor.update({ "system.membres": membres });
    }
}
