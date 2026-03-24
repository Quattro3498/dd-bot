const { MySQL } = require("../module/mysql")
const { ModalBuilder, TextInputBuilder, TextInputStyle, ButtonBuilder, ActionRowBuilder, ButtonStyle, EmbedBuilder, PermissionFlagsBits } = require('discord.js')
const { Delay, GetRandomInt } = require("../module/default");

let timeType = {
    "minutes": 60000,
    "hours": 3600000,
    "days": 86400000
}

let startGiveaway = async () => {
    console.log("[GIVEAWAY] Module started");
    client.application.commands?.create({
        name: "giveaway",
        description: "Create giveaway",
    })
}

async function CreateGiveaway(title, description, duration, winners, interaction) {

    let endType = (duration.includes("minutes") ? "minutes" : (duration.includes("hours") ? "hours" : duration.includes("days") ? "days" : "days"))
    duration = duration.replace(endType, '');
    duration = parseInt(duration);

    const date = new Date();
    let current = date.valueOf();
    let end = current + duration * timeType[endType];

    MySQL.query(`SELECT * FROM giveaway_register`, async (err, result) => {
        let lastID = 0
        for (let i = 0; i < result.length; i++) {
            if (result[i].giveaway_id > lastID) lastID = result[i].giveaway_id;
        }

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setStyle(ButtonStyle.Primary)
                .setLabel("🔒 Join Giveaway")
                .setCustomId(`giveaway_join ${lastID + 1}`)
        )

        const embed = new EmbedBuilder()
            .setColor('#95A5A6')
            .setAuthor({ name: title })
            .addFields(
                { name: (description != null && description != "" ? description : " "), value: `Ends: <t:${end.toString().slice(0, -3)}:R> (<t:${end.toString().slice(0, -3)}>)` },
                { name: " ", value: `Winners: ${winners}` },
                { name: " ", value: `Entries: 0` },
            )
            .setFooter({ text: 'Copyright © by DreamDevelopment', iconURL: client.user.displayAvatarURL() })
            ;

        await interaction.reply({ embeds: [embed], components: [row] });

        let message = await interaction.fetchReply()

        MySQL.query(`INSERT INTO giveaway_register (giveaway_id, start, end, title, description, channel_id, message_id, winners) VALUES (${lastID + 1}, ${current}, ${end}, "${title}", "${description}", "${message.channelId}", "${message.id}", ${parseInt(winners)})`, async (err) => {
            if (err) {
                console.errorLog("[GIVEAWAY][DATABASE] Error N°1", err);
                return;
            }
        })
    })
}


async function JoinGiveaway(userID, giveawayID, interaction) {
    MySQL.query(`SELECT * FROM giveaway_entries WHERE user_id = ${userID} AND giveaway_id = ${giveawayID}`, async (err, result) => {
        if (result.length > 0) {

            interaction.reply({
                content: `You have alredy joined this giveaway`,
                ephemeral: true
            })
        } else {
            MySQL.query(`INSERT INTO giveaway_entries (user_id, giveaway_id) VALUES (${userID}, ${giveawayID})`, async (err) => {
                if (err) {
                    console.errorLog("[GIVEAWAY][DATABASE] Error N°2", err);
                    return;
                }

                interaction.reply({
                    content: `You have joined this giveaway!`,
                    ephemeral: true
                })

                EditGiveawayMessage(giveawayID)
            })
        }
    })
}

async function EditGiveawayMessage(giveawayID) {
    MySQL.query(`SELECT * FROM giveaway_entries WHERE giveaway_id = ${giveawayID}`, async (err, result) => {
        let entries = result.length;

        MySQL.query(`SELECT * FROM giveaway_register WHERE giveaway_id = ${giveawayID}`, async (err, result) => {

            const embed = new EmbedBuilder()
                .setColor('#95A5A6')
                .setAuthor({ name: result[0].title })
                .addFields(
                    { name: result[0].description != "null" ? result[0].description : " ", value: `Ends: <t:${result[0].end.toString().slice(0, -3)}:R> (<t:${result[0].end.toString().slice(0, -3)}>)` },
                    { name: " ", value: `Winners: ${result[0].winners}` },
                    { name: " ", value: `Entries: ${entries}` },
                )
                .setFooter({ text: 'Copyright © by DreamDevelopment', iconURL: client.user.displayAvatarURL() })
                ;

            await client.channels.fetch(result[0].channel_id).then(async channel => {
                channel.messages.fetch(result[0].message_id)
                    .then(message => {
                        message.edit({ embeds: [embed] })
                    }).catch((err) => {
                        console.errorLog("[GIVEAWAY][DATABASE] Error N°3", err);
                    });
            });
        })
    })
}

async function GiveawayInteraction(interaction) {
    let user = await interaction.guild.members.cache.find(user => user.id == interaction.user.id);

    let isAuth = false


    await user.roles.cache.forEach(role => {
        if (role.permissions.has(PermissionFlagsBits.Administrator)) {
            isAuth = true
        }
    });

    if (!isAuth) {
        interaction.reply({
            content: "You are not authorized",
            ephemeral: true
        })

        return;
    }

    const modal = new ModalBuilder()
        .setCustomId('giveaway-modal')
        .setTitle('Create giveaway')
        .addComponents([
            new ActionRowBuilder().addComponents(
                new TextInputBuilder()
                    .setCustomId('title')
                    .setLabel('Title')
                    .setStyle(TextInputStyle.Short)
                    .setRequired(true),
            ),
            new ActionRowBuilder().addComponents(
                new TextInputBuilder()
                    .setCustomId('duration')
                    .setLabel('Duration')
                    .setStyle(TextInputStyle.Short)
                    .setPlaceholder("ex: 10 days")
                    .setRequired(true),
            ),
            new ActionRowBuilder().addComponents(
                new TextInputBuilder()
                    .setCustomId('winners')
                    .setLabel('Winners')
                    .setStyle(TextInputStyle.Short)
                    .setValue("1")
                    .setRequired(true),
            ),
            new ActionRowBuilder().addComponents(
                new TextInputBuilder()
                    .setCustomId('description')
                    .setLabel('Description')
                    .setStyle(TextInputStyle.Paragraph)
                    .setRequired(false)
            ),
        ]);

    await interaction.showModal(modal);
}


CheckGiveaway = async () => {
    while (true) {
        await Delay(60000)
        MySQL.query(`SELECT * FROM giveaway_register WHERE active = 1`, async (err, result) => {
            const date = new Date();
            let current = date.valueOf();

            for (let i = 0; i < result.length; i++) {
                if (current >= result[i].end) {
                    MySQL.query(`UPDATE giveaway_register SET active = 0 WHERE giveaway_id = ${result[i].giveaway_id}`);
                    MySQL.query(`SELECT * FROM giveaway_entries WHERE giveaway_id = ${result[i].giveaway_id}`, async (err, result2) => {
                        let winners = [];
                        let localWinners = result[i].winners <= result2.length ? result[i].winners : result2.length
                        for (let j = 0; j < localWinners; j++) {
                            let random;
                            do {
                                random = GetRandomInt(result2.length);
                            } while (winners.includes(random))
                            winners.push(random);
                        }

                        await client.channels.fetch(result[i].channel_id).then(async channel => {
                            channel.messages.fetch(result[i].message_id)
                                .then(message => {
                                    for (let j = 0; j < winners.length; j++) {
                                        message.reply(`Congratulations <@${result2[winners[j]].user_id}> you have win ${result[i].title}`)
                                    }
                                }).catch((err) => {
                                    console.errorLog("[GIVEAWAY][DISCORD] Error N°1", err);
                                });
                        });
                    })
                }
            }
        })
    }
}

CheckGiveaway()



module.exports = { startGiveaway, CreateGiveaway, JoinGiveaway, GiveawayInteraction }
