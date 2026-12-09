/**
 * Feuille de personnage pour Engrenages
 * @extends {BaseActorSheet}
 */
import { EngrenagesRoll } from "../../dice/roll.js";
import { BaseActorSheet } from "./base-actor-sheet.js";
import { TraitManager } from "../../traits/traitManager.js";

/** Bonus fixe d'une spécialisation appliquée à un jet */
const SPECIALISATION_BONUS = 2;

export class EngrenagesCharacterSheet extends BaseActorSheet {
    /** @override */
    static DEFAULT_OPTIONS = {
        classes: ["engrenages", "sheet", "actor", "character"],
        position: { width: 860, height: 680 },
        actions: {
            rollCompetence: EngrenagesCharacterSheet.#onRollCompetence,
            editGauge: EngrenagesCharacterSheet.#onEditGauge,
            addSpecialisation: EngrenagesCharacterSheet.#onAddSpecialisation,
            deleteSpecialisation: EngrenagesCharacterSheet.#onDeleteSpecialisation,
            addTrait: EngrenagesCharacterSheet.#onAddTrait,
            editTrait: EngrenagesCharacterSheet.#onEditTrait,
            deleteTrait: EngrenagesCharacterSheet.#onDeleteTrait,
            addEquipment: EngrenagesCharacterSheet.#onAddEquipment,
            editEquipment: EngrenagesCharacterSheet.#onEditEquipment,
            deleteEquipment: EngrenagesCharacterSheet.#onDeleteEquipment,
            convertLegacyEquipment: EngrenagesCharacterSheet.#onConvertLegacyEquipment,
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
            tabs: [{ id: "competences" }, { id: "traits" }, { id: "equipement" }, { id: "background" }]
        }
    };

    /** @override */
    async _prepareContext(options) {
        const context = await super._prepareContext(options);
        // Le domaine occulte est une option du monde (réglage « skills.config »)
        context.occulteActif = game.settings.get("engrenages", "skills.config")?.enableOcculte ?? true;
        // Valeur d'une spécialisation : celle de sa compétence (formation comprise) + bonus fixe
        for (const specialisation of Object.values(context.system.specialisations ?? {})) {
            if (!specialisation.competence) continue;
            specialisation.total = this.#totalCompetence(specialisation.category, specialisation.competence) + SPECIALISATION_BONUS;
        }
        // Équipement : les objets de type « equipment » portés par le personnage
        context.equipements = this.actor.items.filter(i => i.type === "equipment").map(objet => ({
            id: objet.id,
            name: objet.name,
            quantite: objet.system.quantity > 1 ? objet.system.quantity : 0,
            typeLibelle: game.i18n.localize(`ENGRENAGES.Equipment.Types.${(objet.system.equipmentType ?? "gear").capitalize()}`)
        }));
        // Anciens emplacements de texte libre, à convertir en objets
        context.anciensEmplacements = this.#anciensEmplacements();
        return context;
    }

    /**
     * Textes non vides des anciens emplacements d'équipement (`system.equipment.slot1..9`).
     * @returns {string[]}
     */
    #anciensEmplacements() {
        return Object.values(this.actor.system.equipment ?? {})
            .map(texte => String(texte ?? "").trim())
            .filter(Boolean);
    }

    /**
     * Valeur d'une compétence aux jets : sa valeur, plus 2 si elle est formée.
     * @param {string} categorie - Catégorie de la compétence
     * @param {string} competence - Clé de la compétence
     * @returns {number}
     */
    #totalCompetence(categorie, competence) {
        const donnees = this.actor.system[categorie]?.[competence];
        return (parseInt(donnees?.value) || 0) + (donnees?.trained ? 2 : 0);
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
        const total = this.#totalCompetence(categorie, nomCompetence);

        // Une spécialisation rattachée à la compétence ajoute un bonus fixe, au choix du joueur
        const specialisation = await this.#choisirSpecialisation(categorie, nomCompetence);
        if (specialisation === null) return;

        await EngrenagesRoll.rollCompetence(this.actor, {
            category: categorie,
            competence: nomCompetence,
            label: specialisation ? `${etiquette} (${specialisation.name})` : etiquette,
            value: total,
            bonus: specialisation ? SPECIALISATION_BONUS : 0
        });
    }

    /**
     * Propose les spécialisations de la compétence avant un jet.
     * @param {string} categorie - Catégorie de la compétence
     * @param {string} competence - Clé de la compétence
     * @returns {Promise<object|undefined|null>} La spécialisation choisie, `undefined` si aucune, `null` si le jet est annulé
     */
    async #choisirSpecialisation(categorie, competence) {
        const candidates = Object.values(this.actor.system.specialisations ?? {})
            .filter(s => s.category === categorie && s.competence === competence);
        if (!candidates.length) return undefined;

        const options = candidates.map((s, i) => `
            <label class="specialisation-choix"><input type="radio" name="specialisation" value="${i}"> ${foundry.utils.escapeHTML(s.name)} (${this.#totalCompetence(categorie, competence) + SPECIALISATION_BONUS})</label>`).join("");
        const choix = await foundry.applications.api.DialogV2.prompt({
            window: { title: game.i18n.localize("ENGRENAGES.Specialisations.Title") },
            content: `<div class="form-group stacked">
                <label class="specialisation-choix"><input type="radio" name="specialisation" value="" checked> Sans spécialisation</label>${options}
            </div>`,
            ok: {
                label: "Lancer",
                callback: (event, button) => new foundry.applications.ux.FormDataExtended(button.form).object.specialisation
            },
            rejectClose: false,
            modal: true
        });
        if (choix === null || choix === undefined) return null;
        return choix === "" ? undefined : candidates[Number(choix)];
    }

    /**
     * Modifie la jauge d'une catégorie (valeur actuelle et maximum).
     * @this {EngrenagesCharacterSheet}
     * @param {PointerEvent} event - L'événement de clic
     * @param {HTMLElement} target - L'élément portant le `data-action`
     */
    static async #onEditGauge(event, target) {
        const { gauge, label } = target.dataset;
        const jauge = this.actor.system.gauges?.[gauge];
        if (!jauge) return;

        const resultat = await foundry.applications.api.DialogV2.prompt({
            window: { title: `Jauge ${label}` },
            content: `<div class="form-group"><label>Valeur actuelle</label>
                    <input type="number" name="value" value="${jauge.value}" min="0" autofocus></div>
                <div class="form-group"><label>Maximum</label>
                    <input type="number" name="max" value="${jauge.max}" min="0"></div>`,
            ok: {
                label: "Valider",
                callback: (event, button) => new foundry.applications.ux.FormDataExtended(button.form).object
            },
            rejectClose: false,
            modal: true
        });
        if (!resultat) return;

        const max = Math.max(0, Math.trunc(Number(resultat.max)) || 0);
        const value = Math.min(max, Math.max(0, Math.trunc(Number(resultat.value)) || 0));
        await this.actor.update({ [`system.gauges.${gauge}`]: { value, max } });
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
     * Ajoute un objet d'équipement au personnage, puis ouvre sa fiche.
     * @this {EngrenagesCharacterSheet}
     */
    static async #onAddEquipment() {
        const [objet] = await this.actor.createEmbeddedDocuments("Item", [{
            name: game.i18n.localize("ENGRENAGES.Equipment.New"),
            type: "equipment"
        }]);
        objet?.sheet.render(true);
    }

    /**
     * Ouvre la fiche de l'objet d'équipement.
     * @this {EngrenagesCharacterSheet}
     * @param {PointerEvent} event - L'événement de clic
     * @param {HTMLElement} target - L'élément portant le `data-action`
     */
    static async #onEditEquipment(event, target) {
        this.actor.items.get(target.closest(".element-equipement")?.dataset.itemId)?.sheet.render(true);
    }

    /**
     * Supprime l'objet d'équipement, après confirmation.
     * @this {EngrenagesCharacterSheet}
     * @param {PointerEvent} event - L'événement de clic
     * @param {HTMLElement} target - L'élément portant le `data-action`
     */
    static async #onDeleteEquipment(event, target) {
        const id = target.closest(".element-equipement")?.dataset.itemId;
        if (!id) return;
        const confirme = await this._confirm(
            game.i18n.localize("ENGRENAGES.Equipment.Delete"),
            game.i18n.localize("ENGRENAGES.Equipment.DeleteConfirm")
        );
        if (!confirme) return;
        await this.actor.deleteEmbeddedDocuments("Item", [id]);
    }

    /**
     * Convertit les anciens emplacements de texte en objets d'équipement, puis les vide.
     * @this {EngrenagesCharacterSheet}
     */
    static async #onConvertLegacyEquipment() {
        const textes = this.#anciensEmplacements();
        if (!textes.length) return;
        await this.actor.createEmbeddedDocuments("Item", textes.map(name => ({ name, type: "equipment" })));
        const vides = Object.fromEntries(Object.keys(this.actor.system.equipment).map(cle => [cle, ""]));
        await this.actor.update({ "system.equipment": vides });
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
