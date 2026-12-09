/**
 * Enregistrement d'un éditeur de texte riche (`<prose-mirror>`) sans re-rendre la fiche.
 *
 * Par défaut, une modification de formulaire met le document à jour puis re-rend toute la fiche :
 * les autres éditeurs ouverts sont alors refermés. Ici, seul l'éditeur enregistré est rafraîchi.
 */

/**
 * Indique si l'événement vient directement d'un éditeur riche (et non d'un secret qu'il contient).
 * Doit se tester de façon synchrone : après un `await`, l'événement a perdu sa cible courante.
 * @param {Event} event - L'événement `change` du formulaire
 * @returns {boolean}
 */
export function estEditeurRiche(event) {
    return event.target?.localName === "prose-mirror" && Boolean(event.target.name);
}

/**
 * Traite le changement d'un `<prose-mirror>` d'une fiche.
 * @param {foundry.applications.api.DocumentSheetV2} feuille - La fiche qui contient l'éditeur
 * @param {Event} event - L'événement `change` de l'éditeur
 * @returns {Promise<void>}
 */
export async function enregistrerEditeurRiche(feuille, event) {
    const editeur = event.target;
    event.stopPropagation();

    // Mise à jour du document sans re-rendu de la fiche
    await feuille.submit({ render: false });

    // Le texte affiché par l'éditeur refermé est remplacé par la version enregistrée
    const document = feuille.document;
    const brut = foundry.utils.getProperty(document, editeur.name) ?? "";
    const enrichi = await foundry.applications.ux.TextEditor.implementation.enrichHTML(
        brut, { secrets: document.isOwner, relativeTo: document }
    );
    const contenu = editeur.querySelector(".editor-content");
    if (contenu && !editeur.classList.contains("active")) contenu.innerHTML = enrichi;
}
