const DiscordJS = require('discord.js')
const { Intents, Interaction, MessageButton, MessageAttachment } = require('discord.js')
const { HasRole, CreateCommand, Delay } = require("../module/default")

const TEMP_ROLES_ID = [
    "1016721259712753746",
]

async function startTimerRemove(guildID, userID, roleID, timer) {
    let time = 0;

    while (time < timer) {
        time++;
        await Delay(60000)
    }

    try {
        let guild = client.guilds.cache.get(guildID);
        let user = await guild.members.cache.find(user => user.id == userID);
        user.roles.cache.map(role => {
            if (role.id == roleID) {
                user.roles.remove(roleID);
            }
        })
    } catch (err) {
        console.errorLog("[TEMP_ROLE][DISCORD] Error N°1", err);
    }
}

client.on("guildMemberUpdate", (oldMember, newMember) => {
    try {
        if (oldMember.roles.cache.size < newMember.roles.cache.size) {
            let oldTempRole = []; //ruoli temporanei preesistenti (saranno eliminati alla fine del loro timer)
            oldMember.roles.cache.map(role => {
                for (let i = 0; i < TEMP_ROLES_ID.length; i++) {
                    if (role.id == TEMP_ROLES_ID[i]) oldTempRole.push(TEMP_ROLES_ID[i]);
                }
            })

            newMember.roles.cache.map(role => {
                for (let i = 0; i < TEMP_ROLES_ID.length; i++) {
                    if (role.id == TEMP_ROLES_ID[i]) {
                        if (!(oldTempRole.find(id => id == TEMP_ROLES_ID[i]))) {
                            startTimerRemove(newMember.guild.id, newMember.user.id, TEMP_ROLES_ID[i], 30)
                        };
                    };
                }
            })
        }
    } catch (err) {
        console.errorLog("[TEMP_ROLE][DISCORD] Error N°2", err);
    }
});