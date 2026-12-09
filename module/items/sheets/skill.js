/**
 * Fiche d'objet « compétence » pour Engrenages (ApplicationV2)
 */
import { BaseItemSheet } from "./base-item-sheet.js";

export class EngrenagesSkillSheet extends BaseItemSheet {
    /** @override */
    static DEFAULT_OPTIONS = {
        classes: ["engrenages", "sheet", "item", "skill"],
        actions: {
            addSpecialization: EngrenagesSkillSheet.#onAddSpecialization,
            deleteSpecialization: EngrenagesSkillSheet.#onDeleteSpecialization
        }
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

    /**
     * Ajoute une spécialisation.
     * @this {EngrenagesSkillSheet}
     */
    static async #onAddSpecialization() {
        await this.item.update({
            [`system.specializations.${foundry.utils.randomID(16)}`]: {
                name: game.i18n.localize("ENGRENAGES.Specialisations.New"),
                value: 1
            }
        });
    }

    /**
     * Supprime la spécialisation de la ligne, après confirmation.
     * @this {EngrenagesSkillSheet}
     * @param {PointerEvent} event - L'événement de clic
     * @param {HTMLElement} target - L'élément portant le `data-action`
     */
    static async #onDeleteSpecialization(event, target) {
        const id = target.closest(".specialization-item")?.dataset.specializationId;
        if (!id) return;

        const confirme = await foundry.applications.api.DialogV2.confirm({
            window: { title: game.i18n.localize("ENGRENAGES.Specialisations.Delete") },
            content: `<p>${game.i18n.localize("ENGRENAGES.Specialisations.DeleteConfirm")}</p>`,
            rejectClose: false
        });
        if (!confirme) return;

        await this.item.update({ [`system.specializations.${id}`]: _del });
    }
}
