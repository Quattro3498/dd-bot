const fs = require('fs');

fs.readFile("./resources_version.json", 'utf8', (err, data) => {
    if (err) {
        console.error('Errore nella lettura del file JSON:', err);
        return;
    }

    try {
        global.RESOURCES = JSON.parse(data);
    } catch (error) {
        console.error('Errore nell\'analisi del JSON:', error);
    }
});

let changeVersion = (interaction) => {
    let resource = interaction.options.getString("resource");
    let version = interaction.options.getString("version");
    let notes = interaction.options.getString("notes");
    let oldValue = global.RESOURCES[resource];
    global.RESOURCES[resource] = {
        version: version,
        notes: (notes ? notes : "Fixed some bug")
    };

    fs.writeFile("./resources_version.json", JSON.stringify(global.RESOURCES), 'utf8', (err) => {
        if (err) {
            interaction.reply({
                content: "Errore aggiornamento versione risorsa: " + resource,
            })
            return;
        }

        interaction.reply({
            content: "Versione risorsa **" + resource + "** cambiata da " + (oldValue ? oldValue.version : " inesistente ") + " a " + global.RESOURCES[resource].version,
        })
    });
}

module.exports = { changeVersion }