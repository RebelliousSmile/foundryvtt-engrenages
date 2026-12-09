/**
 * Feuille de personnage pour Engrenages
 * @extends {BaseActorSheet}
 */
import { EngrenagesRoll } from "../../dice/roll.js";
import { EngrenagesConfig } from "../../config.js";
import { BaseActorSheet } from "./base-actor-sheet.js";

/** Bonus fixe d'une spécialisation appliquée à un jet */
const SPECIALISATION_BONUS = 2;

/** Types d'équipement, dans l'ordre des listes de l'onglet Équipement (clé de langue de la liste). */
const TYPES_EQUIPEMENT = [
    { type: "weapon", cle: "Weapon" },
    { type: "armor", cle: "Armor" },
    { type: "gear", cle: "Gear" },
    { type: "consumable", cle: "Consumable" }
];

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
            addCompetenceLibre: EngrenagesCharacterSheet.#onAddCompetenceLibre,
            deleteCompetenceLibre: EngrenagesCharacterSheet.#onDeleteCompetenceLibre,
            addTrait: EngrenagesCharacterSheet.#onAddTrait,
            editTrait: EngrenagesCharacterSheet.#onEditTrait,
            deleteTrait: EngrenagesCharacterSheet.#onDeleteTrait,
            addEquipment: EngrenagesCharacterSheet.#onAddEquipment,
            editEquipment: EngrenagesCharacterSheet.#onEditEquipment,
            deleteEquipment: EngrenagesCharacterSheet.#onDeleteEquipment,
            convertLegacyEquipment: EngrenagesCharacterSheet.#onConvertLegacyEquipment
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
            tabs: [{ id: "competences" }, { id: "traits" }, { id: "equipement" }, { id: "background" }, { id: "informations" }]
        }
    };

    /** @override */
    async _prepareContext(options) {
        const context = await super._prepareContext(options);
        // Le domaine occulte est une option du monde (réglage « skills.config »)
        context.occulteActif = game.settings.get("engrenages", "skills.config")?.enableOcculte ?? true;
        // Compétences libres de chaque catégorie, avec la clé qui les relie à leurs spécialisations
        context.competencesLibres = { physique: [], mental: [], social: [], occulte: [] };
        for (const [id, libre] of Object.entries(context.system.competencesLibres ?? {})) {
            context.competencesLibres[libre.category]?.push({ id, cle: `libre-${id}`, categorie: libre.category, name: libre.name, value: libre.value });
        }
        // Ancienne compétence libre unique du domaine mental : affichée tant qu'elle contient quelque chose
        const heritee = context.system.mental?.custom;
        context.customHeritee = Boolean(heritee?.name || heritee?.value);
        // Valeur d'une spécialisation : celle de sa compétence + bonus fixe
        for (const specialisation of Object.values(context.system.specialisations ?? {})) {
            if (!specialisation.competence) continue;
            specialisation.total = this.#totalCompetence(specialisation.category, specialisation.competence) + SPECIALISATION_BONUS;
        }
        // Équipement : les objets « equipment » du personnage, en une liste par type
        const objets = this.actor.items.filter(i => i.type === "equipment");
        context.groupesEquipement = TYPES_EQUIPEMENT.map(({ type, cle }) => ({
            type,
            titre: game.i18n.localize(`ENGRENAGES.Equipment.Lists.${cle}`),
            arme: type === "weapon",
            armure: type === "armor",
            objets: objets.filter(o => (o.system.equipmentType ?? "gear") === type).map(objet => ({
                id: objet.id,
                name: objet.name,
                valeur: objet.system.value,
                poids: objet.system.weight,
                quantite: objet.system.quantity,
                degats: objet.system.damage,
                protection: objet.system.protection
            }))
        }));
        // Première arme et première armure, rappelées en permanence sous l'en-tête
        const premier = type => objets.find(o => o.system.equipmentType === type);
        const arme = premier("weapon");
        const armure = premier("armor");
        context.armePrincipale = arme ? `${arme.name}${arme.system.damage ? ` (${arme.system.damage})` : ""}` : "";
        context.armurePrincipale = armure ? `${armure.name}${armure.system.protection ? ` (${armure.system.protection})` : ""}` : "";
        // Anciens emplacements de texte libre, à convertir en objets
        context.anciensEmplacements = this.#anciensEmplacements();
        // Règles optionnelles retenues pour le monde (réglages du système)
        context.reglesActives = this.#reglesOptionnelles();
        return context;
    }

    /**
     * Règles optionnelles activées dans les réglages du monde.
     * @returns {Array<{nom: string, description: string}>}
     */
    #reglesOptionnelles() {
        return Object.values(EngrenagesConfig.optionalModules)
            .filter(regle => regle.id !== "univers")
            .filter(regle => game.settings.settings.has(`engrenages.modules.${regle.id}`)
                && game.settings.get("engrenages", `modules.${regle.id}`))
            .map(regle => ({
                nom: game.i18n.localize(regle.name),
                description: regle.description ? game.i18n.localize(regle.description) : ""
            }));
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
     * Valeur d'une compétence aux jets.
     * @param {string} categorie - Catégorie de la compétence
     * @param {string} competence - Clé de la compétence
     * @returns {number}
     */
    #totalCompetence(categorie, competence) {
        // Compétence libre : clé « libre-<identifiant> »
        const donnees = competence.startsWith("libre-")
            ? this.actor.system.competencesLibres?.[competence.slice(6)]
            : this.actor.system[categorie]?.[competence];
        return parseInt(donnees?.value) || 0;
    }

    /**
     * Lance les dés pour une compétence.
     * @this {EngrenagesCharacterSheet}
     * @param {PointerEvent} event - L'événement de clic
     * @param {HTMLElement} target - L'élément portant le `data-action`
     */
    static async #onRollCompetence(event, target) {
        // Le champ de la ligne donne la catégorie et la compétence : system.<catégorie>.<compétence>.value
        const champ = target.closest(".element-competence, .competence-item")?.querySelector('input[name$=".value"]');
        const parties = champ?.getAttribute("name")?.split(".");
        if (!parties || parties.length < 4) return;

        // Compétence libre : system.competencesLibres.<identifiant>.value
        const libre = parties[1] === "competencesLibres";
        const competence = libre ? this.actor.system.competencesLibres?.[parties[2]] : this.actor.system[parties[1]]?.[parties[2]];
        if (!competence) return;
        const categorie = libre ? competence.category : parties[1];
        const nomCompetence = libre ? `libre-${parties[2]}` : parties[2];

        const groupe = { physique: "Physiques", mental: "Mentales", social: "Sociales", occulte: "Occultes" }[categorie];
        const cleLangue = `ENGRENAGES.Competences${groupe}.${nomCompetence}`;
        const etiquette = (libre || nomCompetence === "custom") && competence.name
            ? competence.name
            : (game.i18n.has(cleLangue) ? game.i18n.localize(cleLangue) : nomCompetence);

        const total = this.#totalCompetence(categorie, nomCompetence);

        // Fenêtre de préparation : spécialisation (+2) et traits en bonus ou en malus
        const preparation = await this.#preparerJet(categorie, nomCompetence, etiquette);
        if (preparation === null) return;
        const { specialisation, traits } = preparation;

        const modificateurTraits = traits.reduce((somme, t) => somme + t.modificateur, 0);
        const details = traits.map(t => `${t.trait.name} (${t.modificateur > 0 ? "+" : "−"}${Math.abs(t.modificateur)})`);

        await EngrenagesRoll.rollCompetence(this.actor, {
            category: categorie,
            competence: nomCompetence,
            label: specialisation ? `${etiquette} (${specialisation.name})` : etiquette,
            value: total,
            bonus: (specialisation ? SPECIALISATION_BONUS : 0) + modificateurTraits,
            flavor: details.length ? `${game.i18n.localize("ENGRENAGES.Trait.RollTitle")} : ${details.join(", ")}` : undefined
        });
    }

    /**
     * Fenêtre de préparation d'un jet : spécialisations de la compétence et traits du personnage
     * à appliquer en bonus (+valeur) ou en malus (−valeur).
     * @param {string} categorie - Catégorie de la compétence
     * @param {string} competence - Clé de la compétence
     * @param {string} etiquette - Libellé de la compétence, repris dans le titre de la fenêtre
     * @returns {Promise<{specialisation: (object|undefined), traits: Array<{trait: Item, modificateur: number}>}|null>}
     *          Les choix du joueur, ou `null` si le jet est annulé
     */
    async #preparerJet(categorie, competence, etiquette) {
        const candidates = Object.values(this.actor.system.specialisations ?? {})
            .filter(s => s.category === categorie && s.competence === competence);
        const traits = this.actor.items.filter(i => i.type === "trait");
        if (!candidates.length && !traits.length) return { specialisation: undefined, traits: [] };

        const base = this.#totalCompetence(categorie, competence);
        let contenu = "";
        if (candidates.length) {
            const options = candidates.map((s, i) => `
                <label class="specialisation-choix"><input type="radio" name="specialisation" value="${i}"> ${foundry.utils.escapeHTML(s.name)} (${base + SPECIALISATION_BONUS})</label>`).join("");
            contenu += `<fieldset class="form-group stacked">
                <legend>${game.i18n.localize("ENGRENAGES.Specialisations.Title")}</legend>
                <label class="specialisation-choix"><input type="radio" name="specialisation" value="" checked> Sans spécialisation</label>${options}
            </fieldset>`;
        }
        if (traits.length) {
            const lignes = traits.map(t => `
                <div class="trait-choix">
                    <span class="trait-nom">${foundry.utils.escapeHTML(t.name)}</span>
                    <label class="trait-signe bonus" title="${game.i18n.localize("ENGRENAGES.Trait.RollBonus")}">
                        <input type="checkbox" name="plus.${t.id}"><span>+${t.system.value}</span>
                    </label>
                    <label class="trait-signe malus" title="${game.i18n.localize("ENGRENAGES.Trait.RollMalus")}">
                        <input type="checkbox" name="moins.${t.id}"><span>−${t.system.value}</span>
                    </label>
                </div>`).join("");
            contenu += `<fieldset>
                <legend>${game.i18n.localize("ENGRENAGES.Trait.RollTitle")}</legend>${lignes}
            </fieldset>`;
        }

        const choix = await foundry.applications.api.DialogV2.prompt({
            window: { title: `${game.i18n.localize("ENGRENAGES.Roll.Label")} : ${etiquette}` },
            classes: ["engrenages", "engrenages-jet"],
            content: contenu,
            ok: {
                label: "Lancer",
                callback: (event, button) => new foundry.applications.ux.FormDataExtended(button.form).object
            },
            // Un trait est soit en bonus, soit en malus : cocher l'un décoche l'autre
            render: (event, dialog) => {
                dialog.element.querySelectorAll(".trait-choix input").forEach(coche => {
                    coche.addEventListener("change", () => {
                        if (!coche.checked) return;
                        const autre = coche.name.startsWith("plus.") ? "moins." : "plus.";
                        const frere = dialog.element.querySelector(`input[name="${autre}${coche.name.split(".")[1]}"]`);
                        if (frere) frere.checked = false;
                    });
                });
            },
            rejectClose: false,
            modal: true
        });
        if (choix === null || choix === undefined) return null;

        const indice = choix.specialisation;
        return {
            specialisation: indice === undefined || indice === "" ? undefined : candidates[Number(indice)],
            traits: traits
                .map(trait => ({ trait, modificateur: ((choix[`plus.${trait.id}`] ? 1 : 0) - (choix[`moins.${trait.id}`] ? 1 : 0)) * trait.system.value }))
                .filter(t => t.modificateur !== 0)
        };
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
     * Ajoute une compétence libre à la catégorie du bouton.
     * @this {EngrenagesCharacterSheet}
     * @param {PointerEvent} event - L'événement de clic
     * @param {HTMLElement} target - L'élément portant le `data-action`
     */
    static async #onAddCompetenceLibre(event, target) {
        const { category } = target.dataset;
        if (!category) return;

        const id = foundry.utils.randomID(16);
        await this.actor.update({
            [`system.competencesLibres.${id}`]: {
                name: game.i18n.localize("ENGRENAGES.CompetencesLibres.New"),
                category,
                value: 0
            }
        });

        // Le nom est sélectionné : il suffit de taper pour le remplacer
        await this.render();
        this.element.querySelector(`[name="system.competencesLibres.${id}.name"]`)?.select();
    }

    /**
     * Supprime la compétence libre de la ligne et ses spécialisations, après confirmation.
     * @this {EngrenagesCharacterSheet}
     * @param {PointerEvent} event - L'événement de clic
     * @param {HTMLElement} target - L'élément portant le `data-action`
     */
    static async #onDeleteCompetenceLibre(event, target) {
        const id = target.closest(".competence-libre")?.dataset.libreId;
        if (!id) return;

        const confirme = await this._confirm(
            game.i18n.localize("ENGRENAGES.CompetencesLibres.Delete"),
            game.i18n.localize("ENGRENAGES.CompetencesLibres.DeleteConfirm")
        );
        if (!confirme) return;

        const miseAJour = { [`system.competencesLibres.${id}`]: _del };
        for (const [idSpecialisation, specialisation] of Object.entries(this.actor.system.specialisations ?? {})) {
            if (specialisation.competence === `libre-${id}`) miseAJour[`system.specialisations.${idSpecialisation}`] = _del;
        }
        await this.actor.update(miseAJour);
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
     * Ajoute un objet d'équipement du type de la liste au personnage, puis ouvre sa fiche.
     * @this {EngrenagesCharacterSheet}
     * @param {PointerEvent} event - L'événement de clic
     * @param {HTMLElement} target - L'élément portant le `data-action` (`data-type` : type de la liste)
     */
    static async #onAddEquipment(event, target) {
        const [objet] = await this.actor.createEmbeddedDocuments("Item", [{
            name: game.i18n.localize("ENGRENAGES.Equipment.New"),
            type: "equipment",
            system: { equipmentType: TYPES_EQUIPEMENT.some(t => t.type === target.dataset.type) ? target.dataset.type : "gear" }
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
}
