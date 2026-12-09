/**
 * Gestionnaire du HUD de token pour le système Engrenages
 * Permet d'afficher les jauges personnalisées sur le HUD des tokens
 */

import { GaugeManager } from "./gauge-manager.js";

export class EngrenagesTokenHUD {
  /**
   * Initialise les hooks pour le HUD de token
   */
  static init() {
    Hooks.on("renderTokenHUD", this._onRenderTokenHUD.bind(this));
  }

  /**
   * Définition des quatre jauges affichées dans le HUD
   * @type {Array<{key: string, icon: string}>}
   * @private
   */
  static GAUGES = [
    { key: "physical", icon: "fas fa-heart" },
    { key: "mental", icon: "fas fa-brain" },
    { key: "social", icon: "fas fa-users" },
    { key: "occult", icon: "fas fa-magic" }
  ];

  /**
   * Gestion du rendu du HUD de token
   * @param {TokenHUD} app - L'application TokenHUD
   * @param {HTMLElement} html - L'élément racine du HUD (ApplicationV2)
   * @private
   */
  static _onRenderTokenHUD(app, html) {
    // Récupération de l'acteur associé au token
    const actor = app.object?.actor;
    if (!actor) return;

    const column = html.querySelector(".col.right");
    if (!column) return;

    // Le HUD peut être rendu plusieurs fois : on ne garde qu'un conteneur
    column.querySelector(".engrenages-token-gauges")?.remove();

    const gaugesContainer = document.createElement("div");
    gaugesContainer.className = "engrenages-token-gauges";
    for (const { key, icon } of this.GAUGES) {
      gaugesContainer.append(this._buildGauge(actor, key, icon));
    }
    column.append(gaugesContainer);

    this._addStyles();
  }

  /**
   * Construit l'élément DOM d'une jauge
   * @param {Actor} actor - L'acteur associé au token
   * @param {string} key - Clé de la ressource (physical, mental, social, occult)
   * @param {string} icon - Classes Font Awesome de l'icône
   * @returns {HTMLElement} L'élément de la jauge
   * @private
   */
  static _buildGauge(actor, key, icon) {
    const resource = actor.system.gauges?.[GaugeManager.TYPES_JAUGE[key]] ?? { value: 10, max: 10 };
    const value = Number(resource.value) || 0;
    const max = Number(resource.max) || 10;
    const percentage = Math.max(0, Math.min(100, (value / max) * 100));

    // Détermine la classe CSS en fonction de la valeur de la jauge
    let statusClass = "";
    let malusText = "";
    if (value <= 0) {
      statusClass = "jauge-critique";
      malusText = "KO";
    } else if (value < 3) {
      statusClass = "jauge-malus-majeur";
      malusText = "-4";
    } else if (value < 6) {
      statusClass = "jauge-malus-mineur";
      malusText = "-2";
    }

    const gauge = document.createElement("div");
    gauge.className = `engrenages-gauge ${key}-gauge ${statusClass}`.trim();
    gauge.dataset.resource = key;
    gauge.insertAdjacentHTML("beforeend", `
      <div class="gauge-label">
        <i class="${icon}"></i>
        <span class="gauge-value">${value}/${max} ${malusText ? `<span class="malus-info">${malusText}</span>` : ""}</span>
      </div>
      <div class="gauge-bar">
        <div class="gauge-fill" style="width: ${percentage}%"></div>
      </div>
    `);

    // Gestion du clic pour modifier la valeur
    gauge.addEventListener("click", ev => {
      ev.preventDefault();
      this._onGaugeClick(actor, GaugeManager.TYPES_JAUGE[key]);
    });

    // Ajoute un tooltip avec les informations sur les malus
    this._addGaugeTooltip(gauge, value);

    return gauge;
  }

  /**
   * Ajoute un tooltip à une jauge avec des informations sur les malus
   * @param {HTMLElement} gaugeElement - L'élément de la jauge
   * @param {number} value - La valeur actuelle de la jauge
   * @private
   */
  static _addGaugeTooltip(gaugeElement, value) {
    let tooltipContent = "";

    if (value < 6 && value >= 3) {
      tooltipContent = "<strong>Malus mineur (-2)</strong><br>En dessous de 6, une jauge inflige un malus de -2 (non cumulatif) à tous les jets.";
    } else if (value < 3 && value >= 0) {
      tooltipContent = "<strong>Malus majeur (-4)</strong><br>En dessous de 3, un malus de -4 (non cumulatif) est appliqué.";
    } else if (value < 5) {
      tooltipContent += "<br><strong>Risque de Séquelle</strong><br>En dessous de 5, chaque nouvelle blessure risque de provoquer une Séquelle.";
    }

    if (tooltipContent) {
      gaugeElement.dataset.tooltip = tooltipContent;
      gaugeElement.classList.add("has-tooltip");
    }
  }

  /**
   * Gestion du clic sur une jauge
   * @param {Actor} actor - L'acteur associé au token
   * @param {string} resourceKey - La clé de la ressource
   * @private
   */
  static async _onGaugeClick(actor, resourceKey) {
    const resource = actor.system.gauges[resourceKey];

    // Création du dialogue pour modifier la valeur
    const content = `
      <form>
        <div class="form-group">
          <label>Valeur actuelle</label>
          <input type="number" name="value" value="${resource.value}" min="0" max="${resource.max}">
        </div>
        <div class="form-group">
          <label>Valeur maximale</label>
          <input type="number" name="max" value="${resource.max}" min="1">
        </div>
        <div class="form-group">
          <label>Appliquer un impact</label>
          <div class="impact-buttons">
            <button type="button" class="impact-button" data-value="-3">-3</button>
            <button type="button" class="impact-button" data-value="-2">-2</button>
            <button type="button" class="impact-button" data-value="-1">-1</button>
            <button type="button" class="impact-button positive" data-value="+1">+1</button>
            <button type="button" class="impact-button positive" data-value="+2">+2</button>
            <button type="button" class="impact-button positive" data-value="+3">+3</button>
          </div>
        </div>
        <div class="form-group">
          <label><input type="checkbox" name="checkSequelae"> Vérifier les séquelles</label>
        </div>
      </form>
    `;

    const getForm = (button, dialog) => button.form ?? dialog.element.querySelector("form");

    await foundry.applications.api.DialogV2.wait({
      window: { title: `Modifier ${this._getResourceName(resourceKey)}` },
      content,
      buttons: [
        {
          action: "impact",
          label: "Appliquer Impact",
          callback: (event, button, dialog) => {
            const form = getForm(button, dialog);
            const oldValue = resource.value;
            const newValue = Math.max(0, Math.min(parseInt(form.elements.value.value), parseInt(form.elements.max.value)));
            const checkSequelae = form.elements.checkSequelae.checked;

            // Calcul de l'impact
            const impact = newValue - oldValue;

            // Utilisation du GaugeManager pour appliquer l'impact
            game.engrenages.gaugeManager.applyImpact(actor, resourceKey, impact, {
              noSequelae: !checkSequelae
            });
          }
        },
        {
          action: "update",
          label: "Mettre à jour",
          default: true,
          callback: (event, button, dialog) => {
            const form = getForm(button, dialog);
            const value = Math.max(0, Math.min(parseInt(form.elements.value.value), parseInt(form.elements.max.value)));
            const max = Math.max(1, parseInt(form.elements.max.value));

            actor.update({
              [`system.gauges.${resourceKey}.value`]: value,
              [`system.gauges.${resourceKey}.max`]: max
            });
          }
        },
        {
          action: "cancel",
          label: "Annuler"
        }
      ],
      render: (event, dialog) => {
        const root = dialog.element;
        // Gestion des boutons d'impact
        root.querySelectorAll(".impact-button").forEach(btn => {
          btn.addEventListener("click", ev => {
            ev.preventDefault();
            const impactValue = parseInt(btn.dataset.value);
            const input = root.querySelector('input[name="value"]');
            const currentValue = parseInt(input.value);
            const maxValue = parseInt(root.querySelector('input[name="max"]').value);

            // Calcul de la nouvelle valeur
            input.value = Math.max(0, Math.min(currentValue + impactValue, maxValue));
          });
        });
      }
    });
  }

  /**
   * Obtient le nom localisé d'une ressource
   * @param {string} resourceKey - La clé de la ressource
   * @returns {string} Le nom localisé
   * @private
   */
  static _getResourceName(resourceKey) {
    const noms = {
      physique: "Physique",
      social: "Social",
      mental: "Mental",
      occulte: "Occulte"
    };
    
    return noms[resourceKey] || resourceKey;
  }
  
  /**
   * Ajoute les styles CSS pour les jauges
   * @private
   */
  static _addStyles() {
    // Vérification si les styles sont déjà ajoutés
    if (document.getElementById("engrenages-token-hud-styles")) return;
    
    const styles = `
      .engrenages-token-gauges {
        display: flex;
        flex-direction: column;
        gap: 5px;
        margin-top: 10px;
      }
      
      .engrenages-gauge {
        width: 100px;
        cursor: pointer;
        position: relative;
      }
      
      .engrenages-gauge.has-tooltip {
        overflow: visible;
      }
      
      .engrenages-gauge.has-tooltip:hover::after {
        content: attr(data-tooltip);
        position: absolute;
        left: 110%;
        top: 0;
        background: rgba(0, 0, 0, 0.8);
        color: #fff;
        padding: 5px 8px;
        border-radius: 4px;
        width: 200px;
        font-size: 12px;
        z-index: 100;
        pointer-events: none;
      }
      
      .gauge-label {
        display: flex;
        justify-content: space-between;
        font-size: 12px;
        margin-bottom: 2px;
        color: #f0f0f0;
        text-shadow: 1px 1px 3px rgba(0, 0, 0, 0.8);
      }
      
      .gauge-bar {
        height: 8px;
        background-color: rgba(0, 0, 0, 0.5);
        border-radius: 4px;
        overflow: hidden;
      }
      
      .gauge-fill {
        height: 100%;
        transition: width 0.3s ease;
      }
      
      .physical-gauge .gauge-fill {
        background-color: #e74c3c;
      }
      
      .mental-gauge .gauge-fill {
        background-color: #9b59b6;
      }
      
      .social-gauge .gauge-fill {
        background-color: #f39c12;
      }
      
      .occult-gauge .gauge-fill {
        background-color: #3498db;
      }
      
      .jauge-malus-mineur .gauge-label {
        color: #f1c40f;
      }
      
      .jauge-malus-majeur .gauge-label {
        color: #e74c3c;
      }
      
      .jauge-critique .gauge-label {
        color: #7f8c8d;
      }
      
      .malus-info {
        font-weight: bold;
        margin-left: 4px;
      }
      
      /* Styles pour le dialogue de modification de jauge */
      .impact-buttons {
        display: flex;
        gap: 5px;
        margin-top: 5px;
      }
      
      .impact-button {
        flex: 1;
        background-color: #e74c3c;
        color: white;
        border: none;
        padding: 3px 0;
        border-radius: 3px;
        cursor: pointer;
      }
      
      .impact-button.positive {
        background-color: #2ecc71;
      }
      
      .impact-button:hover {
        opacity: 0.8;
      }
    `;
    
    const styleElement = document.createElement("style");
    styleElement.id = "engrenages-token-hud-styles";
    styleElement.textContent = styles;
    document.head.appendChild(styleElement);
  }
}
