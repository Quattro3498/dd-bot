const { Delay } = require("./../module/default");

let CONFIG = {
    guild: "767847071331909724",
}

let ROLES = [
    {
        id: "768227417437110292", //member
        channel: "1061068375738040340",
        counter: 0
    }
    // {
    //     id: "1006261094546931834", //customer
    //     channel: "1317935011072180254",
    //     counter: 0
    // }
];

let startRoleCounter = async () => {
    console.log("[ROLE-COUNTER] Module started");
    while (true) {
        for (let i = 0; i < ROLES.length; i++) {
            try {
                let currentCounter = 0

                let guild = client.guilds.cache.get(CONFIG.guild);
                let role = guild.roles.cache.get(ROLES[i].id)

                role.members.map(() => {
                    currentCounter++;
                });


                // if (currentCounter != ROLES[i].counter) {
                ROLES[i].counter = currentCounter;

                let channel = await guild.channels.cache.get(ROLES[i].channel);

                if (channel) {
                    if (ROLES[i].counter >= 1000) channel.setName(role.name + ": " + (Math.round((ROLES[i].counter / 1000) * 100) / 100) + "K")
                    else channel.setName(role.name + ": " + ROLES[i].counter)
                }


                // }
            } catch (err) {
                console.errorLog("[ROLE_COUNTER][DISCORD] Error N°1", err);
            }
        }
        await Delay(60 * 5 * 1000);
    }
}


module.exports = { startRoleCounter }