/**
 * Confrontation : le joueur lance 4d6 et les répartit entre l'Accomplissement
 * (réaliser l'action) et la Préservation (jouer de prudence), deux dés chacun.
 * Règle du livre Engrenages (p. 34), reprise par Écryme (céphalie, magie, escrime).
 */

const NB_DES = 4;

export class EngrenagesConfrontation {
    /** Lit une règle optionnelle du monde. */
    static #regle(cle) {
        try {
            return game.settings.get("engrenages", `modules.${cle}`) === true;
        } catch (e) {
            return false;
        }
    }

    /**
     * Le jet d'une compétence de cette catégorie passe-t-il par la Confrontation ?
     * Oui si la règle « Confrontations » est active ; les compétences occultes y passent
     * aussi avec la règle « Magie et sciences occultes ».
     * @param {string} categorie - Catégorie de la compétence (physique, mental, social, occulte)
     * @returns {boolean}
     */
    static concerne(categorie) {
        return this.#regle("confrontations") || (categorie === "occulte" && this.#regle("occultSciences"));
    }

    /**
     * Calcule les marges d'une répartition.
     * Marge = Compétence + Trait(s) + dés + Difficulté − 10. La marge de réussite (positive)
     * est limitée par la Compétence ; la marge d'échec (négative) ne l'est pas.
     * @param {object} p
     * @param {number} p.valeur - Valeur de la compétence
     * @param {number} p.bonus - Bonus ou malus (spécialisation, traits)
     * @param {number[]} p.accomplissement - Les dés placés en Accomplissement
     * @param {number[]} p.preservation - Les dés placés en Préservation
     * @param {number} [p.oppositionA=0] - Difficulté ou opposition de l'Accomplissement
     * @param {number} [p.oppositionP=0] - Difficulté ou opposition de la Préservation
     * @returns {{scoreA:number, scoreP:number, margeA:number, margeP:number}}
     */
    static calculer({ valeur, bonus, accomplissement, preservation, oppositionA = 0, oppositionP = 0 }) {
        const somme = des => des.reduce((total, d) => total + d, 0);
        const limiter = marge => (marge > 0 ? Math.min(marge, Math.max(valeur, 0)) : marge);
        const scoreA = valeur + bonus + somme(accomplissement);
        const scoreP = valeur + bonus + somme(preservation);
        return {
            scoreA,
            scoreP,
            margeA: limiter(scoreA + oppositionA - 10),
            margeP: limiter(scoreP + oppositionP - 10)
        };
    }

    /**
     * Lance 4d6, fait répartir les dés au joueur puis publie le résultat dans le chat.
     * @param {Actor} actor - L'acteur qui agit
     * @param {object} options
     * @param {string} options.label - Libellé de l'action
     * @param {number} [options.value=0] - Valeur de la compétence
     * @param {number} [options.bonus=0] - Bonus ou malus additionnel
     * @param {string} [options.flavor] - Texte additionnel
     * @returns {Promise<ChatMessage>}
     */
    static async lancer(actor, options = {}) {
        const valeur = Number(options.value) || 0;
        const bonus = Number(options.bonus) || 0;

        const jet = await new Roll(`${NB_DES}d6`).evaluate();
        const des = jet.dice[0].results.map(r => r.result);

        const repartition = await this.#repartir({ label: options.label, des, valeur, bonus });
        const accomplissement = repartition.accomplissement;
        const preservation = repartition.preservation;
        const resultat = this.calculer({
            valeur, bonus, accomplissement, preservation,
            oppositionA: repartition.oppositionA, oppositionP: repartition.oppositionP
        });

        const contenu = await foundry.applications.handlebars.renderTemplate(
            "systems/engrenages/templates/dialog/confrontation-result.html",
            {
                label: options.label,
                flavor: options.flavor,
                valeur,
                bonus,
                accomplissement,
                preservation,
                oppositionA: repartition.oppositionA,
                oppositionP: repartition.oppositionP,
                ...resultat,
                effet: this.#interpreterAccomplissement(resultat.margeA),
                prudence: this.#interpreterPreservation(resultat.margeP)
            }
        );

        return ChatMessage.create({
            user: game.user.id,
            speaker: ChatMessage.getSpeaker({ actor }),
            content: contenu,
            sound: CONFIG.sounds.dice,
            rolls: [jet]
        });
    }

    /** Seules les marges d'Accomplissement strictement positives comptent. */
    static #interpreterAccomplissement(marge) {
        return marge > 0
            ? { classe: "reussite", texte: game.i18n.format("ENGRENAGES.Confrontation.EffetRealise", { marge }) }
            : { classe: "echec", texte: game.i18n.localize("ENGRENAGES.Confrontation.AucunEffet") };
    }

    /** Préservation : une marge positive donne un bonus (par tranche de 2), une négative est un impact subi. */
    static #interpreterPreservation(marge) {
        if (marge > 0) {
            const bonus = Math.floor(marge / 2);
            return bonus > 0
                ? { classe: "reussite", texte: game.i18n.format("ENGRENAGES.Confrontation.BonusSuivant", { bonus }) }
                : { classe: "neutre", texte: game.i18n.localize("ENGRENAGES.Confrontation.AucunBonus") };
        }
        if (marge < 0) {
            return { classe: "echec", texte: game.i18n.format("ENGRENAGES.Confrontation.ImpactSubi", { marge: Math.abs(marge) }) };
        }
        return { classe: "neutre", texte: game.i18n.localize("ENGRENAGES.Confrontation.RienASubir") };
    }

    /**
     * Fenêtre de répartition des dés. Cliquer un dé puis un dé de l'autre colonne les échange.
     * Fermer la fenêtre valide la répartition par défaut (les plus forts en Accomplissement),
     * pour qu'on ne puisse pas annuler afin de relancer.
     * @returns {Promise<{accomplissement:number[], preservation:number[], oppositionA:number, oppositionP:number}>}
     */
    static async #repartir({ label, des, valeur, bonus }) {
        const loc = cle => game.i18n.localize(`ENGRENAGES.Confrontation.${cle}`);
        // Indices des dés par colonne : les deux plus forts en Accomplissement
        const ordre = des.map((v, i) => i).sort((a, b) => des[b] - des[a]);
        const colonnes = { A: ordre.slice(0, NB_DES / 2), P: ordre.slice(NB_DES / 2) };
        let oppositionA = 0;
        let oppositionP = 0;
        let choisi = null;

        const courant = () => ({
            accomplissement: colonnes.A.map(i => des[i]),
            preservation: colonnes.P.map(i => des[i]),
            oppositionA,
            oppositionP
        });

        const contenu = `
            <div class="confrontation">
                <p class="aide">${loc("Aide")}</p>
                <div class="colonnes">
                    ${["A", "P"].map(z => `
                    <section class="colonne" data-zone="${z}">
                        <h3>${loc(z === "A" ? "Accomplissement" : "Preservation")}</h3>
                        <div class="des"></div>
                        <div class="score"></div>
                        <label class="opposition">${loc("Opposition")}
                            <input type="number" name="opposition${z}" value="0" step="1">
                        </label>
                        <div class="marge"></div>
                    </section>`).join("")}
                </div>
            </div>`;

        const dessiner = element => {
            const calcul = this.calculer({ valeur, bonus, ...courant() });
            for (const z of ["A", "P"]) {
                const colonne = element.querySelector(`.colonne[data-zone="${z}"]`);
                colonne.querySelector(".des").innerHTML = colonnes[z].map(i =>
                    `<button type="button" class="de${choisi === i ? " choisi" : ""}" data-i="${i}">${des[i]}</button>`).join("");
                const score = z === "A" ? calcul.scoreA : calcul.scoreP;
                const marge = z === "A" ? calcul.margeA : calcul.margeP;
                colonne.querySelector(".score").textContent = `${loc("Score")} : ${score}`;
                const bloc = colonne.querySelector(".marge");
                bloc.textContent = `${loc("Marge")} : ${marge > 0 ? "+" : ""}${marge}`;
                bloc.classList.toggle("positive", marge > 0);
                bloc.classList.toggle("negative", marge < 0);
            }
        };

        const reponse = await foundry.applications.api.DialogV2.prompt({
            window: { title: `${loc("Titre")} : ${label}` },
            classes: ["engrenages", "engrenages-jet", "engrenages-confrontation"],
            content: contenu,
            ok: { label: loc("Valider"), callback: () => courant() },
            render: (event, dialog) => {
                const element = dialog.element;
                dessiner(element);
                element.addEventListener("click", ev => {
                    const bouton = ev.target.closest(".de");
                    if (!bouton) return;
                    const i = Number(bouton.dataset.i);
                    if (choisi === null || choisi === i) {
                        choisi = choisi === i ? null : i;
                    } else {
                        const zoneChoisi = colonnes.A.includes(choisi) ? "A" : "P";
                        const zoneClic = colonnes.A.includes(i) ? "A" : "P";
                        if (zoneChoisi === zoneClic) {
                            choisi = i;
                        } else {
                            // Échange des deux dés entre les colonnes
                            colonnes[zoneChoisi][colonnes[zoneChoisi].indexOf(choisi)] = i;
                            colonnes[zoneClic][colonnes[zoneClic].indexOf(i)] = choisi;
                            choisi = null;
                        }
                    }
                    dessiner(element);
                });
                element.addEventListener("input", ev => {
                    if (ev.target.name === "oppositionA") oppositionA = Number(ev.target.value) || 0;
                    if (ev.target.name === "oppositionP") oppositionP = Number(ev.target.value) || 0;
                    dessiner(element);
                });
            },
            rejectClose: false,
            modal: true
        });

        return reponse ?? courant();
    }
}
