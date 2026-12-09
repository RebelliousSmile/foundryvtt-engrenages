/**
 * Fiche d'objet « compétence » pour Engrenages (ApplicationV2)
 */
import { BaseItemSheet } from "./base-item-sheet.js";

export class EngrenagesSkillSheet extends BaseItemSheet {
    /** @override */
    static DEFAULT_OPTIONS = {
        classes: ["engrenages", "sheet", "item", "skill"]
    };

    /** @override */
    static PARTS = {
        body: { template: "systems/engrenages/templates/items/skill-sheet.html" }
    };

    /** @override */
    static TABS = {
        primary: {
            initial: "description",
            tabs: [{ id: "description" }, { id: "attributes" }]
        }
    };

    /** @override */
    async _onRender(context, options) {
        await super._onRender(context, options);
        if (!this.isEditable) return;

        this.element.querySelectorAll(".add-specialization")
            .forEach(el => el.addEventListener("click", this._onAddSpecialization.bind(this)));
        this.element.querySelectorAll(".specialization-delete")
            .forEach(el => el.addEventListener("click", this._onDeleteSpecialization.bind(this)));
    }

    /**
     * Ajoute une spécialisation
     * @param {Event} event - L'événement de clic
     * @private
     */
    async _onAddSpecialization(event) {
        event.preventDefault();
        const id = foundry.utils.randomID(16);
        await this.item.update({
            [`system.specializations.${id}`]: { name: game.i18n.localize("ENGRENAGES.Specialisations.New"), value: 1 }
        });
    }

    /**
     * Supprime une spécialisation
     * @param {Event} event - L'événement de clic
     * @private
     */
    async _onDeleteSpecialization(event) {
        event.preventDefault();
        const id = event.currentTarget.closest(".specialization-item")?.dataset.specializationId;
        if (!id) return;

        const confirmed = await foundry.applications.api.DialogV2.confirm({
            window: { title: game.i18n.localize("ENGRENAGES.Specialisations.Delete") },
            content: `<p>${game.i18n.localize("ENGRENAGES.Specialisations.DeleteConfirm")}</p>`,
            rejectClose: false
        });
        if (!confirmed) return;

        await this.item.update({ [`system.specializations.${id}`]: _del });
    }
}
