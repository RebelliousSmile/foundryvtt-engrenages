/**
 * Fiche d'objet de base pour Engrenages (ApplicationV2).
 * Toutes les fiches d'objet héritent de cette classe.
 */
const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ItemSheetV2 } = foundry.applications.sheets;

export class BaseItemSheet extends HandlebarsApplicationMixin(ItemSheetV2) {
    /** @override */
    static DEFAULT_OPTIONS = {
        classes: ["engrenages", "sheet", "item"],
        position: { width: 500, height: 450 },
        window: { resizable: true },
        form: { submitOnChange: true },
        actions: {}
    };

    /** @override */
    async _prepareContext(options) {
        const context = await super._prepareContext(options);
        const itemData = this.item.toObject(false);

        return Object.assign(context, {
            item: this.item,
            owner: this.item.isOwner,
            config: CONFIG.engrenages?.config,
            system: itemData.system,
            flags: itemData.flags,
            tabs: this._prepareTabs("primary")
        });
    }
}
