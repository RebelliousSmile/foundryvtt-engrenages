/**
 * Extension de la classe Item pour le système Engrenages
 * @extends {Item}
 */
export class EngrenagesItem extends Item {
    /**
     * Utilise l'objet : un consommable perd une unité de sa quantité
     * @returns {Promise<EngrenagesItem>} L'objet mis à jour
     */
    async use() {
        if (this.type !== "equipment" || this.system.equipmentType !== "consumable") return this;
        if (this.system.quantity <= 0) return this;

        await this.update({ "system.quantity": this.system.quantity - 1 });
        return this;
    }
}
