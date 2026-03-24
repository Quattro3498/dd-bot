const request = require(`request`);
const { Delay } = require("./../module/default");

let CONFIG = {
    guild: "767847071331909724",
}

let TEBEX_DATA = [
    {
        label: "📦 Sold product", //member
        var: "products",
        channel: "1333866297091555348",
        counter: 0
    },
    {
        label: "💎 Customers", //customer
        var: "customers",
        channel: "1317935011072180254",
        counter: 0
    }
];

let startTebexCounter = async () => {
    console.log("[TEBEX-COUNTER] Module started");
    while (true) {
        let guild = client.guilds.cache.get(CONFIG.guild);

        var options = {
            'method': 'GET',
            'url': 'http://dreamdev.store:8000/get-data',
            'headers': {}
        };
        request(options, async function (error, response) {
            if (error) throw new Error(error);
            let body = JSON.parse(response.body);
            for (let i = 0; i < TEBEX_DATA.length; i++) {
                try {
                    if (body[TEBEX_DATA[i].var] != TEBEX_DATA[i].counter) {
                        TEBEX_DATA[i].counter = body[TEBEX_DATA[i].var];
                        let channel = await guild.channels.cache.get(TEBEX_DATA[i].channel);

                        if (channel) {
                            if (TEBEX_DATA[i].counter >= 1000) channel.setName(TEBEX_DATA[i].label + ": " + (Math.round((TEBEX_DATA[i].counter / 1000) * 100) / 100) + "K")
                            else channel.setName(TEBEX_DATA[i].label + ": " + TEBEX_DATA[i].counter)
                        }
                    }
                } catch (err) {
                    console.errorLog("[TEBEX_COUNTER][API] Error N°1", err);
                }
            }
        });

        await Delay(60 * 30 * 1000);
    }
}


module.exports = { startTebexCounter }