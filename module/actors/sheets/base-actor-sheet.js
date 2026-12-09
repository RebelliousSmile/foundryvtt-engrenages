/**
 * Fiche d'acteur de base pour Engrenages (ApplicationV2).
 * Toutes les fiches d'acteur héritent de cette classe.
 */
import { enregistrerEditeurRiche, estEditeurRiche } from "../../utils/editeur-riche.js";

const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ActorSheetV2 } = foundry.applications.sheets;

export class BaseActorSheet extends HandlebarsApplicationMixin(ActorSheetV2) {
    /** @override */
    static DEFAULT_OPTIONS = {
        classes: ["engrenages", "sheet", "actor"],
        position: { width: 720, height: 680 },
        window: { resizable: true },
        form: { submitOnChange: true },
        actions: {
            editGauge: BaseActorSheet.onEditGauge,
            addTrait: BaseActorSheet.onAddTrait,
            editTrait: BaseActorSheet.onEditTrait,
            deleteTrait: BaseActorSheet.onDeleteTrait
        }
    };

    /** @override */
    _onChangeForm(formConfig, event) {
        // Synchrone : la suite a besoin de la cible courante de l'événement
        if (estEditeurRiche(event)) {
            enregistrerEditeurRiche(this, event);
            return;
        }
        return super._onChangeForm(formConfig, event);
    }

    /** @override */
    async _prepareContext(options) {
        const context = await super._prepareContext(options);
        const actorData = this.actor.toObject(false);

        return Object.assign(context, {
            actor: this.actor,
            owner: this.actor.isOwner,
            isGM: game.user.isGM,
            enrichedBiography: await foundry.applications.ux.TextEditor.implementation.enrichHTML(
                this.actor.system.biography ?? "", { secrets: this.actor.isOwner, relativeTo: this.actor }
            ),
            enrichedNotes: await foundry.applications.ux.TextEditor.implementation.enrichHTML(
                this.actor.system.notes ?? "", { secrets: this.actor.isOwner, relativeTo: this.actor }
            ),
            enrichedGmNotes: await foundry.applications.ux.TextEditor.implementation.enrichHTML(
                this.actor.system.gmNotes ?? "", { secrets: this.actor.isOwner, relativeTo: this.actor }
            ),
            config: CONFIG.engrenages?.config,
            system: actorData.system,
            flags: actorData.flags,
            items: this.actor.items.map(item => Object.assign(item.toObject(false), { id: item.id })),
            tabs: this._prepareTabs("primary")
        });
    }

    /**
     * Modifie la jauge d'une catégorie (valeur actuelle et maximum).
     * @this {BaseActorSheet}
     * @param {PointerEvent} event - L'événement de clic
     * @param {HTMLElement} target - L'élément portant le `data-action`
     */
    static async onEditGauge(event, target) {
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
     * Ajoute un trait à l'acteur.
     * @this {BaseActorSheet}
     */
    static async onAddTrait() {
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
     * @this {BaseActorSheet}
     * @param {PointerEvent} event - L'événement de clic
     * @param {HTMLElement} target - L'élément portant le `data-action`
     */
    static async onEditTrait(event, target) {
        const trait = this.actor.items.get(target.closest(".element-trait")?.dataset.itemId);
        trait?.sheet.render(true);
    }

    /**
     * Supprime le trait, après confirmation.
     * @this {BaseActorSheet}
     * @param {PointerEvent} event - L'événement de clic
     * @param {HTMLElement} target - L'élément portant le `data-action`
     */
    static async onDeleteTrait(event, target) {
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
     * Remonte jusqu'à l'élément portant `data-<clé>` depuis la cible d'une action.
     * @param {HTMLElement} target - L'élément déclencheur
     * @param {string} selector - Sélecteur de l'ancêtre
     * @returns {HTMLElement|null}
     * @protected
     */
    _closest(target, selector) {
        return target.closest(selector);
    }

    /**
     * Demande une confirmation à l'utilisateur.
     * @param {string} title - Titre de la fenêtre
     * @param {string} message - Message affiché
     * @returns {Promise<boolean>}
     * @protected
     */
    async _confirm(title, message) {
        return foundry.applications.api.DialogV2.confirm({
            window: { title },
            content: `<p>${message}</p>`,
            rejectClose: false,
            modal: true
        });
    }
}
