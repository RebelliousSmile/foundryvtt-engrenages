/**
 * Feuille de personnage pour Engrenages
 * @extends {BaseActorSheet}
 */
import { EngrenagesRoll } from "../../dice/roll.js";
import { BaseActorSheet } from "./base-actor-sheet.js";
import { TraitManager } from "../../traits/traitManager.js";

export class EngrenagesCharacterSheet extends BaseActorSheet {
    /** @override */
    static DEFAULT_OPTIONS = {
        classes: ["engrenages", "sheet", "actor", "character"],
        position: { width: 720, height: 680 }
    };

    /** @override */
    static PARTS = {
        body: { template: "systems/engrenages/templates/actors/character-sheet.html" }
    };

    /** @override */
    static TABS = {
        primary: {
            initial: "competences",
            tabs: [{ id: "competences" }, { id: "traits" }, { id: "equipement" }]
        }
    };

    /** @override */
    async _onRender(context, options) {
        await super._onRender(context, options);

        // Tout ce qui suit nécessite que la feuille soit modifiable
        if (!this.isEditable) return;

        const racine = this.element;
        const lier = (selecteur, type, gestionnaire) => {
            racine.querySelectorAll(selecteur).forEach(el => el.addEventListener(type, gestionnaire.bind(this)));
        };

        // Compétences : sélection de la valeur et lancer de dés
        lier('.affichage-niveau-competence', 'click', this._onCompetenceValueSelect);
        lier('.option-valeur-competence', 'click', this._onCompetenceValueSelect);
        lier('.element-competence', 'click', this._onRollCompetence);

        // Appliquer les couleurs de fond à partir des attributs data-color
        this._appliquerCouleursNiveauxCompetence(racine);

        // Spécialisations
        lier('.add-specialisation', 'click', this._onAddSpecialisation);
        lier('.specialisation-delete', 'click', this._onDeleteSpecialisation);
        lier('.specialisation-name', 'blur', this._onSpecialisationNameChange);

        // Traits
        lier('.ajouter-trait', 'click', this._onAddTrait);
        lier('.editer-trait', 'click', this._onEditTrait);
        lier('.supprimer-trait', 'click', this._onDeleteTrait);
        lier('.appliquer-bonus', 'click', this._onApplyTraitBonus);
        lier('.appliquer-malus', 'click', this._onApplyTraitMalus);
    }

    /**
     * Applique les couleurs de fond aux éléments d'affichage des niveaux de compétence
     * @param {HTMLElement} racine - L'élément HTML de la feuille
     * @private
     */
    _appliquerCouleursNiveauxCompetence(racine) {
        const elementsNiveaux = racine.querySelectorAll('.affichage-niveau-competence');
        elementsNiveaux.forEach(element => {
            const couleur = element.dataset.color;
            if (couleur) {
                element.style.backgroundColor = couleur;
            }
        });
    }

    /**
     * Gère le lancer de dés pour une compétence
     * @param {Event} evenement - L'événement de clic
     * @private
     */
    async _onRollCompetence(evenement) {
        evenement.preventDefault();
        const element = evenement.currentTarget;
        
        // Remonter jusqu'à trouver l'élément parent qui contient le champ input
        const elementCompetence = element.closest('.element-competence');
        if (!elementCompetence) return;
        
        const champInput = elementCompetence.querySelector('input[type="hidden"]');
        if (!champInput) return;
        
        // Récupération du nom de la compétence à partir du nom du champ
        const nomInput = champInput.getAttribute('name');
        if (!nomInput) return;
        
        // Format attendu: system.categorie.competence.value
        const parties = nomInput.split('.');
        if (parties.length < 4) return;
        
        const categorie = parties[1]; // physique, mental, social
        const nomCompetence = parties[2]; // nom de la compétence
        
        // Récupération des données de la compétence
        const competence = this.actor.system[categorie][nomCompetence];
        if (!competence) return;
        
        // Préparation des données pour le lancer
        const etiquette = CONFIG.engrenages.config[`competences${categorie.charAt(0).toUpperCase() + categorie.slice(1)}s`]?.[nomCompetence] || nomCompetence;
        
        // Détermination du bonus basé sur la formation
        const formationBonus = competence.trained ? 2 : 0;
        const valeur = parseInt(competence.value) || 0;
        const total = valeur + formationBonus;
        
        // Lancer de dés
        await EngrenagesRoll.rollCompetence(this.actor, {
            category: categorie,
            competence: nomCompetence,
            label: etiquette,
            value: total
        });
    }

    
    /**
     * Gère la sélection d'une valeur de compétence (pair/impair)
     * @param {Event} evenement - L'événement de clic
     * @private
     */
    async _onCompetenceValueSelect(evenement) {
        evenement.preventDefault();
        const element = evenement.currentTarget;
        const valeur = Number(element.dataset.value);
        
        // Remonter jusqu'à trouver l'élément parent qui contient le champ input
        const conteneurValeur = element.closest('.valeur-competence');
        if (!conteneurValeur) return;
        
        const champInput = conteneurValeur.querySelector('input[type="hidden"]');
        if (!champInput) return;
        
        // Mise à jour de la valeur dans le champ caché
        champInput.value = valeur;
        
        // Mise à jour de l'affichage
        const options = conteneurValeur.querySelectorAll('.option-valeur-competence');
        options.forEach(option => {
            if (Number(option.dataset.value) === valeur) {
                option.classList.add('selected');
            } else {
                option.classList.remove('selected');
            }
        });
        
        // Mise à jour de l'affichage du niveau
        const affichageNiveau = conteneurValeur.querySelector('.affichage-niveau-competence');
        if (affichageNiveau) {
            const couleur = CONFIG.engrenages.config.niveauxCompetence[valeur].color;
            const nom = game.i18n.localize(CONFIG.engrenages.config.niveauxCompetence[valeur].name);
            const description = game.i18n.localize(CONFIG.engrenages.config.niveauxCompetence[valeur].description);
            
            affichageNiveau.dataset.color = couleur;
            affichageNiveau.style.backgroundColor = couleur;
            affichageNiveau.querySelector('.nom-niveau-competence').textContent = nom;
            affichageNiveau.querySelector('.description-niveau-competence').textContent = description;
        }
        
        // Enregistrer la modification dans l'acteur
        await this.submit();
    }
    
    /**
     * Ajoute une nouvelle spécialisation à l'acteur
     * @param {Event} event - L'événement de clic
     * @private
     */
    async _onAddSpecialisation(event) {
        event.preventDefault();
        
        // Récupération de la catégorie de la spécialisation
        const category = event.currentTarget.dataset.category;
        if (!category) return;
        
        // Création d'un ID unique pour la nouvelle spécialisation
        const id = foundry.utils.randomID(16);
        
        // Nom par défaut basé sur la catégorie
        let defaultName = "";
        switch(category) {
            case "physique":
                defaultName = game.i18n.localize("ENGRENAGES.CompetencesPhysiques.athletisme");
                break;
            case "mental":
                defaultName = game.i18n.localize("ENGRENAGES.CompetencesMentales.sciences");
                break;
            case "social":
                defaultName = game.i18n.localize("ENGRENAGES.CompetencesSociales.creativite");
                break;
            default:
                defaultName = game.i18n.localize("ENGRENAGES.Specialisations.New");
        }
        
        // Préparation des données de mise à jour
        const updateData = {};
        updateData[`system.specialisations.${id}`] = {
            name: defaultName,
            category: category,
            value: 1
        };
        
        // Mise à jour de l'acteur
        await this.actor.update(updateData);
    }
    
    /**
     * Supprime une spécialisation de l'acteur
     * @param {Event} event - L'événement de clic
     * @private
     */
    async _onDeleteSpecialisation(event) {
        event.preventDefault();
        
        // Récupération de l'ID de la spécialisation à supprimer
        const specialisationItem = event.currentTarget.closest(".specialisation-item");
        const specialisationId = specialisationItem.dataset.specialisationId;
        
        if (!specialisationId) return;
        
        // Confirmation de la suppression
        const confirmDelete = await this._confirm(game.i18n.localize("ENGRENAGES.Specialisations.Delete"), game.i18n.localize("ENGRENAGES.Specialisations.DeleteConfirm"));
        
        if (!confirmDelete) return;
        
        // Préparation des données de mise à jour
        const updateData = {};
        updateData[`system.specialisations.${specialisationId}`] = _del;
        
        // Mise à jour de l'acteur
        await this.actor.update(updateData);
    }
    
    /**
     * Gère le changement de nom d'une spécialisation
     * @param {Event} event - L'événement de changement
     * @private
     */
    async _onSpecialisationNameChange(event) {
        event.preventDefault();
        
        // Récupération de l'ID de la spécialisation et de la nouvelle valeur
        const specialisationItem = event.currentTarget.closest(".specialisation-item");
        const specialisationId = specialisationItem.dataset.specialisationId;
        const newName = event.currentTarget.textContent.trim();
        
        if (!specialisationId || !newName) return;
        
        // Préparation des données de mise à jour
        const updateData = {};
        updateData[`system.specialisations.${specialisationId}.name`] = newName;
        
        // Mise à jour de l'acteur
        await this.actor.update(updateData);
    }

    /**
     * Gère l'ajout d'un nouveau trait
     * @param {Event} evenement - L'événement de clic
     * @private
     */
    async _onAddTrait(evenement) {
        evenement.preventDefault();
        
        // Création d'un nouveau trait
        const itemData = {
            name: game.i18n.localize("ENGRENAGES.Trait.New"),
            type: "trait",
            system: {
                description: "",
                traitType: "personality",
                value: 1,
                effect: "",
                bonusExamples: "",
                malusExamples: "",
                notes: ""
            }
        };
        
        // Ajout du trait à l'acteur
        await this.actor.createEmbeddedDocuments("Item", [itemData]);
    }
    
    /**
     * Gère l'édition d'un trait existant
     * @param {Event} evenement - L'événement de clic
     * @private
     */
    async _onEditTrait(evenement) {
        evenement.preventDefault();
        
        // Récupération de l'ID du trait
        const elementTrait = evenement.currentTarget.closest(".element-trait");
        const traitId = elementTrait.dataset.itemId;
        
        if (!traitId) return;
        
        // Récupération du trait
        const trait = this.actor.items.get(traitId);
        if (!trait) return;
        
        // Ouverture de la feuille du trait
        trait.sheet.render(true);
    }
    
    /**
     * Gère la suppression d'un trait
     * @param {Event} evenement - L'événement de clic
     * @private
     */
    async _onDeleteTrait(evenement) {
        evenement.preventDefault();
        
        // Récupération de l'ID du trait
        const elementTrait = evenement.currentTarget.closest(".element-trait");
        const traitId = elementTrait.dataset.itemId;
        
        if (!traitId) return;
        
        // Confirmation de la suppression
        const confirmDelete = await this._confirm(game.i18n.localize("ENGRENAGES.Trait.Delete"), game.i18n.localize("ENGRENAGES.Trait.DeleteConfirm"));
        
        if (!confirmDelete) return;
        
        // Suppression du trait
        await this.actor.deleteEmbeddedDocuments("Item", [traitId]);
    }
    
    /**
     * Gère l'application d'un bonus de trait
     * @param {Event} event - L'événement de clic
     * @private
     */
    async _onApplyTraitBonus(event) {
        event.preventDefault();
        
        // Récupération de l'ID du trait
        const elementTrait = event.currentTarget.closest(".element-trait");
        const traitId = elementTrait.dataset.itemId;
        
        if (!traitId) return;
        
        // Récupération du trait
        const trait = this.actor.items.get(traitId);
        if (!trait) return;
        
        // Application du bonus
        await TraitManager.applyTraitForRoll(this.actor, trait, true);
    }
    
    /**
     * Gère l'application d'un malus de trait
     * @param {Event} event - L'événement de clic
     * @private
     */
    async _onApplyTraitMalus(event) {
        event.preventDefault();
        
        // Récupération de l'ID du trait
        const elementTrait = event.currentTarget.closest(".element-trait");
        const traitId = elementTrait.dataset.itemId;
        
        if (!traitId) return;
        
        // Récupération du trait
        const trait = this.actor.items.get(traitId);
        if (!trait) return;
        
        // Application du malus
        await TraitManager.applyTraitForRoll(this.actor, trait, false);
    }
}
