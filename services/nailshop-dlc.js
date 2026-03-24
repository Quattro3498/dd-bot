const fs = require('fs');

fs.readFile("./nailshop_dlc.json", 'utf8', (err, data) => {
    if (err) {
        console.error('Errore nella lettura del file JSON:', err);
        return;
    }

    try {
        global.NAILSHOP_DLC = JSON.parse(data);
    } catch (error) {
        console.error('Errore nell\'analisi del JSON:', error);
    }
});

let addNewDLC = (interaction) => {
    let name = interaction.options.getString("name");
    let category = interaction.options.getString("category");
    let img = interaction.options.getString("img");
    let redirectURL = interaction.options.getString("redirecturl");
    global.NAILSHOP_DLC[name] = {
        dlcAddon: true,
        locked: true,
        category: category,
        img: img,
        redirectURL: redirectURL,
        id: null
    };

    fs.writeFile("./nailshop_dlc.json", JSON.stringify(global.NAILSHOP_DLC), 'utf8', (err) => {
        if (err) {
            interaction.reply({
                content: "Errore aggiornamento versione risorsa: " + resource,
            })
            return;
        }

        interaction.reply({
            content: "Aggiunto nuovo DLC **" + name + "** nella categoria " + category,
        })
    });
}

let removeNewDLC = (interaction) => {
    let name = interaction.options.getString("name");

    delete global.NAILSHOP_DLC[name]

    fs.writeFile("./nailshop_dlc.json", JSON.stringify(global.NAILSHOP_DLC), 'utf8', (err) => {
        if (err) {
            interaction.reply({
                content: "Errore aggiornamento versione risorsa: " + resource,
            })
            return;
        }

        interaction.reply({
            content: "Rimosso DLC **" + name + "**",
        })
    });
}

module.exports = { addNewDLC, removeNewDLC }