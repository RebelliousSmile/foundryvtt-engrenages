/**
 * Formulaire de configuration TOML pour le système Engrenages
 * Permet aux MJ de gérer les configurations d'univers personnalisés
 *
 * ApplicationV2 : l'éditeur est l'élément natif <code-mirror> de Foundry
 * (le langage TOML n'y est pas fourni : l'édition se fait en texte brut).
 */

import { ConfigurationEngrenages } from "../config/config-manager.js";
// Le module TOML est chargé comme un script global qui expose window.toml

const { ApplicationV2, HandlebarsApplicationMixin, DialogV2 } = foundry.applications.api;

export class FormConfigurationEngrenages extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "engrenages-config-form",
    classes: ["engrenages", "configuration-toml"],
    tag: "form",
    position: { width: 720, height: 800 },
    window: { title: "Configuration Engrenages", icon: "fas fa-cogs", resizable: true },
    form: {
      handler: FormConfigurationEngrenages.#onSubmit,
      closeOnSubmit: false,
      submitOnChange: false
    },
    actions: {
      importer: FormConfigurationEngrenages.#onImporter,
      exporter: FormConfigurationEngrenages.#onExporter,
      reinitialiser: FormConfigurationEngrenages.#onReinitialiser
    }
  };

  static PARTS = {
    body: { template: "systems/engrenages/templates/config/config-form.html" }
  };

  static TABS = {
    primary: {
      initial: "general",
      tabs: [{ id: "general" }, { id: "editeur" }]
    }
  };

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    context.configToml = game.settings.get("engrenages", ConfigurationEngrenages.CONFIG_SETTING_KEY);
    context.config = ConfigurationEngrenages.configuration;
    context.tabs = this._prepareTabs("primary");
    return context;
  }

  /**
   * Traitement de la soumission du formulaire
   * @this {FormConfigurationEngrenages}
   */
  static async #onSubmit(event, form, formData) {
    try {
      if (!window.toml || !window.toml.parse) {
        throw new Error("Le module TOML n'a pas pu être chargé correctement");
      }

      const tomlContent = formData.object.configToml;

      try {
        const config = window.toml.parse(tomlContent);
        const validation = ConfigurationEngrenages.validerConfiguration(config);
        if (!validation.valide) {
          const erreurs = validation.erreurs.join("<br>");
          return ui.notifications.error(`Erreurs dans la configuration TOML:<br>${erreurs}`);
        }
      } catch (parseError) {
        return ui.notifications.error(`Erreur de syntaxe TOML: ${parseError.message}`);
      }

      const success = await ConfigurationEngrenages.mettreAJourConfiguration(tomlContent);
      if (success) {
        // Recharger la page pour appliquer les changements
        window.location.reload();
      }
    } catch (error) {
      console.error("Engrenages: Erreur lors de la mise à jour de la configuration", error);
      ui.notifications.error("Erreur de mise à jour de la configuration. Voir la console pour plus de détails.");
    }
  }

  /**
   * Importation d'un fichier TOML
   * @this {FormConfigurationEngrenages}
   */
  static #onImporter(event) {
    event.preventDefault();
    const inputFile = document.createElement("input");
    inputFile.type = "file";
    inputFile.accept = ".toml";

    inputFile.addEventListener("change", async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        await ConfigurationEngrenages.chargerFichierConfiguration(file);
        this.render(true);
      } catch (error) {
        console.error("Engrenages: Erreur lors de l'importation du fichier", error);
      }
    });

    inputFile.click();
  }

  /**
   * Exportation de la configuration
   * @this {FormConfigurationEngrenages}
   */
  static #onExporter(event) {
    event.preventDefault();
    const tomlContent = ConfigurationEngrenages.exporterConfiguration();
    const blob = new Blob([tomlContent], { type: "text/plain" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = "engrenages-config.toml";
    document.body.appendChild(a);
    a.click();

    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 100);
  }

  /**
   * Réinitialisation à la configuration par défaut
   * @this {FormConfigurationEngrenages}
   */
  static async #onReinitialiser(event) {
    event.preventDefault();

    const confirme = await DialogV2.confirm({
      window: { title: "Réinitialiser la configuration" },
      content: "<p>Êtes-vous sûr de vouloir réinitialiser la configuration à ses valeurs par défaut ?</p><p>Toutes vos modifications seront perdues.</p>",
      rejectClose: false,
      modal: true
    });

    if (confirme) {
      await ConfigurationEngrenages.chargerConfigurationDefaut();
      this.render(true);
      ui.notifications.info("Configuration réinitialisée aux valeurs par défaut");
    }
  }
}
