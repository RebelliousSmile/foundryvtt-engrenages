/**
 * Fiche d'objet de base pour Engrenages (ApplicationV2).
 * Toutes les fiches d'objet héritent de cette classe.
 */
import { enregistrerEditeurRiche, estEditeurRiche } from "../../utils/editeur-riche.js";

const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ItemSheetV2 } = foundry.applications.sheets;

export class BaseItemSheet extends HandlebarsApplicationMixin(ItemSheetV2) {
    /** @override */
    static DEFAULT_OPTIONS = {
        classes: ["engrenages", "sheet", "item"],
        position: { width: 540, height: 560 },
        window: { resizable: true },
        form: { submitOnChange: true },
        actions: {}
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
        const itemData = this.item.toObject(false);

        return Object.assign(context, {
            item: this.item,
            owner: this.item.isOwner,
            enrichedNotes: await foundry.applications.ux.TextEditor.implementation.enrichHTML(
                this.item.system.notes ?? "", { secrets: this.item.isOwner, relativeTo: this.item }
            ),
            enrichedDescription: await foundry.applications.ux.TextEditor.implementation.enrichHTML(
                this.item.system.description ?? "", { secrets: this.item.isOwner, relativeTo: this.item }
            ),
            config: CONFIG.engrenages?.config,
            system: itemData.system,
            flags: itemData.flags,
            tabs: this._prepareTabs("primary")
        });
    }
}
