/**
 * Module de véhicules pour le système Engrenages
 */

import { EngrenagesModule } from "../core/module-manager.js";

/**
 * Module de véhicules pour Engrenages
 */
export class VehiclesModule extends EngrenagesModule {
  constructor() {
    super();
    this.id = "vehicles";
    this.name = game.i18n.localize("ENGRENAGES.Optional.Vehicles.Name");
    this.description = game.i18n.localize("ENGRENAGES.Optional.Vehicles.Description");
    this.defaultEnabled = false;
    this.actorTypes = ["vehicle"];
  }
  
  /**
   * Méthode appelée lorsque le module est activé
   */
  onEnable() {
    super.onEnable();
    
    // Enregistrer la feuille de véhicule
    foundry.documents.collections.Actors.registerSheet("engrenages", game.engrenages.EngrenagesVehicleSheet, {
      types: ["vehicle"],
      makeDefault: true,
      label: "ENGRENAGES.SheetVehicle"
    });
  }
  
  /**
   * Méthode appelée lorsque le module est désactivé
   */
  onDisable() {
    super.onDisable();
  }
}
