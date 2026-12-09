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
        position: { width: 600, height: 600 }
    };

    /** @override */
    static PARTS = {
        body: { template: "systems/engrenages/templates/actors/npc-sheet.html" }
    };

    /** @override */
    async _prepareContext(options) {
        const context = await super._prepareContext(options);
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

    /** @override */
    async _onRender(context, options) {
        await super._onRender(context, options);

        // Tout ce qui suit nécessite que la feuille soit modifiable
        if (!this.isEditable) return;

        const lier = (selecteur, type, gestionnaire) => {
            this.element.querySelectorAll(selecteur).forEach(el => el.addEventListener(type, gestionnaire.bind(this)));
        };

        lier('.competence-value input', 'click', this._onRollCompetence);
        lier('.add-ability', 'click', this._onAddAbility);
        lier('.ability-delete', 'click', this._onDeleteAbility);
    }

    /**
     * Gère le lancer de dés pour une compétence
     * @param {Event} event - L'événement de clic
     * @private
     */
    async _onRollCompetence(event) {
        event.preventDefault();
        const element = event.currentTarget;
        const dataset = element.dataset;
        
        // Récupération du nom de la compétence à partir du nom du champ
        const inputName = element.getAttribute('name');
        if (!inputName) return;
        
        // Format attendu: system.category.value
        const parts = inputName.split('.');
        if (parts.length < 3) return;
        
        const category = parts[1]; // physique, mental, social
        
        // Récupération de la valeur
        const value = parseInt(this.actor.system[category].value) || 0;
        
        // Préparation des données pour le lancer
        const label = CONFIG.engrenages.config.fields[category] || category;
        
        // Lancer de dés
        await EngrenagesRoll.rollCompetence(this.actor, {
            category,
            label,
            value
        });
    }

    /**
     * Ajoute une nouvelle capacité au PNJ
     * @param {Event} event - L'événement de clic
     * @private
     */
    async _onAddAbility(event) {
        event.preventDefault();
        
        // Création d'un ID unique pour la nouvelle capacité
        const id = foundry.utils.randomID(16);
        
        // Préparation des données de mise à jour
        const updateData = {};
        updateData[`system.abilities.${id}`] = {
            name: "Nouvelle capacité",
            description: ""
        };
        
        // Mise à jour de l'acteur
        await this.actor.update(updateData);
    }

    /**
     * Supprime une capacité du PNJ
     * @param {Event} event - L'événement de clic
     * @private
     */
    async _onDeleteAbility(event) {
        event.preventDefault();
        
        // Récupération de l'ID de la capacité à supprimer
        const abilityItem = event.currentTarget.closest(".ability-item");
        const abilityId = abilityItem.dataset.abilityId;
        
        if (!abilityId) return;
        
        // Confirmation de la suppression
        const confirmDelete = await this._confirm("Supprimer la capacité", 'Êtes-vous sûr de vouloir supprimer cette capacité ?');
        
        if (!confirmDelete) return;
        
        // Préparation des données de mise à jour
        const updateData = {};
        updateData[`system.abilities.${abilityId}`] = _del;
        
        // Mise à jour de l'acteur
        await this.actor.update(updateData);
    }
}
