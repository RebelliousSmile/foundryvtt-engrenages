/**
 * Enregistrement d'un éditeur de texte riche (`<prose-mirror>`) sans re-rendre la fiche.
 *
 * Par défaut, une modification de formulaire met le document à jour puis re-rend toute la fiche :
 * les autres éditeurs ouverts sont alors refermés. Ici, seul l'éditeur enregistré est rafraîchi.
 */

/**
 * Traite le changement d'un `<prose-mirror>` d'une fiche.
 * @param {foundry.applications.api.DocumentSheetV2} feuille - La fiche qui contient l'éditeur
 * @param {Event} event - L'événement `change` de l'éditeur
 * @returns {Promise<boolean>} `true` si l'événement concernait un éditeur riche et a été traité
 */
export async function enregistrerEditeurRiche(feuille, event) {
    const editeur = event.target?.closest?.("prose-mirror");
    if (!editeur?.name) return false;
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
    return true;
}
