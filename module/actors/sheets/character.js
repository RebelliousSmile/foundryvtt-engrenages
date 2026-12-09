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
        position: { width: 720, height: 680 },
        actions: {
            rollCompetence: EngrenagesCharacterSheet.#onRollCompetence,
            selectCompetenceValue: EngrenagesCharacterSheet.#onSelectCompetenceValue,
            addSpecialisation: EngrenagesCharacterSheet.#onAddSpecialisation,
            deleteSpecialisation: EngrenagesCharacterSheet.#onDeleteSpecialisation,
            addTrait: EngrenagesCharacterSheet.#onAddTrait,
            editTrait: EngrenagesCharacterSheet.#onEditTrait,
            deleteTrait: EngrenagesCharacterSheet.#onDeleteTrait,
            applyTraitBonus: EngrenagesCharacterSheet.#onApplyTraitBonus,
            applyTraitMalus: EngrenagesCharacterSheet.#onApplyTraitMalus
        }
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

        // Appliquer les couleurs de fond à partir des attributs data-color
        this.element.querySelectorAll(".affichage-niveau-competence").forEach(element => {
            if (element.dataset.color) element.style.backgroundColor = element.dataset.color;
        });
    }

    /**
     * Lance les dés pour une compétence.
     * @this {EngrenagesCharacterSheet}
     * @param {PointerEvent} event - L'événement de clic
     * @param {HTMLElement} target - L'élément portant le `data-action`
     */
    static async #onRollCompetence(event, target) {
        // Le champ de la ligne donne la catégorie et la compétence : system.<catégorie>.<compétence>.value
        const champ = target.closest(".element-competence")?.querySelector('input[name$=".value"]');
        const parties = champ?.getAttribute("name")?.split(".");
        if (!parties || parties.length < 4) return;

        const [, categorie, nomCompetence] = parties;
        const competence = this.actor.system[categorie]?.[nomCompetence];
        if (!competence) return;

        const cleEtiquette = `competences${categorie.charAt(0).toUpperCase() + categorie.slice(1)}s`;
        const etiquette = CONFIG.engrenages.config[cleEtiquette]?.[nomCompetence] || nomCompetence;

        // Le bonus de formation s'ajoute à la valeur
        const total = (parseInt(competence.value) || 0) + (competence.trained ? 2 : 0);

        await EngrenagesRoll.rollCompetence(this.actor, {
            category: categorie,
            competence: nomCompetence,
            label: etiquette,
            value: total
        });
    }

    /**
     * Choisit la valeur d'une compétence (choix pair/impair).
     * @this {EngrenagesCharacterSheet}
     * @param {PointerEvent} event - L'événement de clic
     * @param {HTMLElement} target - L'élément portant le `data-action`
     */
    static async #onSelectCompetenceValue(event, target) {
        const valeur = Number(target.dataset.value);
        const champ = target.closest(".valeur-competence")?.querySelector('input[type="hidden"]');
        const nom = champ?.getAttribute("name");
        if (!nom || Number.isNaN(valeur)) return;

        // La mise à jour redessine la fiche : l'affichage du niveau suit la donnée
        await this.actor.update({ [nom]: valeur });
    }

    /**
     * Ajoute une spécialisation rattachée à la compétence du bouton.
     * @this {EngrenagesCharacterSheet}
     * @param {PointerEvent} event - L'événement de clic
     * @param {HTMLElement} target - L'élément portant le `data-action`
     */
    static async #onAddSpecialisation(event, target) {
        const { category, competence } = target.dataset;
        if (!category || !competence) return;

        const id = foundry.utils.randomID(16);
        await this.actor.update({
            [`system.specialisations.${id}`]: {
                name: game.i18n.localize("ENGRENAGES.Specialisations.New"),
                category,
                competence,
                value: 1
            }
        });

        // Le nom est sélectionné : il suffit de taper pour le remplacer
        await this.render();
        this.element.querySelector(`[name="system.specialisations.${id}.name"]`)?.select();
    }

    /**
     * Supprime la spécialisation de la ligne, après confirmation.
     * @this {EngrenagesCharacterSheet}
     * @param {PointerEvent} event - L'événement de clic
     * @param {HTMLElement} target - L'élément portant le `data-action`
     */
    static async #onDeleteSpecialisation(event, target) {
        const id = target.closest(".specialisation-item")?.dataset.specialisationId;
        if (!id) return;

        const confirme = await this._confirm(
            game.i18n.localize("ENGRENAGES.Specialisations.Delete"),
            game.i18n.localize("ENGRENAGES.Specialisations.DeleteConfirm")
        );
        if (!confirme) return;

        await this.actor.update({ [`system.specialisations.${id}`]: _del });
    }

    /**
     * Ajoute un trait à l'acteur.
     * @this {EngrenagesCharacterSheet}
     */
    static async #onAddTrait() {
        await this.actor.createEmbeddedDocuments("Item", [{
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
        }]);
    }

    /**
     * Ouvre la fiche du trait.
     * @this {EngrenagesCharacterSheet}
     * @param {PointerEvent} event - L'événement de clic
     * @param {HTMLElement} target - L'élément portant le `data-action`
     */
    static async #onEditTrait(event, target) {
        const trait = this.actor.items.get(target.closest(".element-trait")?.dataset.itemId);
        trait?.sheet.render(true);
    }

    /**
     * Supprime le trait, après confirmation.
     * @this {EngrenagesCharacterSheet}
     * @param {PointerEvent} event - L'événement de clic
     * @param {HTMLElement} target - L'élément portant le `data-action`
     */
    static async #onDeleteTrait(event, target) {
        const traitId = target.closest(".element-trait")?.dataset.itemId;
        if (!traitId) return;

        const confirme = await this._confirm(
            game.i18n.localize("ENGRENAGES.Trait.Delete"),
            game.i18n.localize("ENGRENAGES.Trait.DeleteConfirm")
        );
        if (!confirme) return;

        await this.actor.deleteEmbeddedDocuments("Item", [traitId]);
    }

    /**
     * Applique le bonus du trait au prochain jet.
     * @this {EngrenagesCharacterSheet}
     * @param {PointerEvent} event - L'événement de clic
     * @param {HTMLElement} target - L'élément portant le `data-action`
     */
    static async #onApplyTraitBonus(event, target) {
        const trait = this.actor.items.get(target.closest(".element-trait")?.dataset.itemId);
        if (trait) await TraitManager.applyTraitForRoll(this.actor, trait, true);
    }

    /**
     * Applique le malus du trait au prochain jet.
     * @this {EngrenagesCharacterSheet}
     * @param {PointerEvent} event - L'événement de clic
     * @param {HTMLElement} target - L'élément portant le `data-action`
     */
    static async #onApplyTraitMalus(event, target) {
        const trait = this.actor.items.get(target.closest(".element-trait")?.dataset.itemId);
        if (trait) await TraitManager.applyTraitForRoll(this.actor, trait, false);
    }
}
