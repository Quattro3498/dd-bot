const { Client, Events, GatewayIntentBits, ActionRowBuilder, EmbedBuilder, ApplicationCommandOptionType, InteractionType, StringSelectMenuBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, ButtonBuilder, ButtonStyle } = require('discord.js')
const fs = require('fs');
require('dotenv/config')
const { MySQL } = require("./module/mysql")
// const { config } = require('dotenv');
require("./module/express");
const chalk = require("chalk")
global.closeInProgress = false;

global.RESOURCES = {};

console.errorLog = (...errors) => {
    const now = new Date();
    const fileName = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}_`
        + `${String(now.getHours()).padStart(2, '0')}-${String(now.getMinutes()).padStart(2, '0')}-${String(now.getSeconds()).padStart(2, '0')}.log`;


    let error = "";
    for (let i = 0; i < errors.length; i++) {
        error += errors + "\n";
    }

    fs.writeFileSync("_Log/" + fileName, error)
    console.log("NEW ERROR LOGGED IN " + fileName);
}

global.client = new Client({
    intents: [
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessageTyping,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.GuildIntegrations,
        GatewayIntentBits.DirectMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildPresences
    ]
});

require("./services/temp-role");
const { startRoleCounter } = require("./services/role-counter");
const { startTebexCounter } = require("./services/tebex-counter");
require("./services/member");
const { startPayPal, PPInteraction } = require("./services/pp");
const { startGiveaway, CreateGiveaway, JoinGiveaway, GiveawayInteraction } = require("./services/giveaway");
const { Ticket, ReloadExistingTickets } = require("./services/ticket");
const { changeVersion } = require("./services/resource-version-checker");
const { addNewDLC, removeNewDLC } = require("./services/nailshop-dlc");
// const { changeUserNickname } = require("./services/nickname");

global.CONFIG = {
    guild: "YOUR_GUILD_ID",
    mainRoom: "YOUR_MAIN_ROOM_ID",
    joinRoom: "YOUR_JOIN_ROOM_ID",
    leftRoom: "YOUR_LEFT_ROOM_ID",
    mainMessage: "Select the right category to open a ticket!",
    tranScriptRoom: "YOUR_TRANSCRIPT_ROOM_ID",
    currentIndex: 0,
    timeZoneMessage: "Due to the difference timezone, staff members are currently not present during the night hours.\nWe kindly ask that you wait for a response. {user_tag}",
    timeZoneEphemeralMessage: "The message you just sent may not be read by the staff until 2:00 pm (GMT +1)",
    allCategory: {
        ["script"]: { message: `Hello {user_name}, welcome to the Dream Development script ticket.\nFollow these simple steps to best receive the assistance you need:\n* explain the problem in detail\n* send us the code of the transaction made on tebex\n* do not tag any staff members\nThank you for choosing Dream Development!`, parent: "1317930325502070875", authRoleId: "1006259817775632424", button: { label: "SCRIPT", id: "script", emoji: "<:dream_ticket_script:1072274818851930212>", description: "Open ticket in script category" } },
        ["map"]: { message: `Hello {user_name}, welcome to the Dream Development map ticket.\nFollow these simple steps to best receive the assistance you need:\n* explain the problem in detail\n* send us the code of the transaction made on tebex\n* do not tag any staff members\nThank you for choosing Dream Development!`, parent: "1317930357516931072", authRoleId: "1006259823735746570", button: { label: "MAP", id: "map", emoji: "<:dream_ticket_map:1072274815093854288>", description: "Open ticket in map category" } },
        ["other"]: { message: `Hello {user_name}, welcome to the Dream Development other ticket.\nFollow these simple steps to best receive the assistance you need:\n* explain the problem in detail\n* send us the code of the transaction made on tebex\n* do not tag any staff members\nThank you for choosing Dream Development!`, parent: "1317933316283826206", authRoleId: "1006260284278710282", button: { label: "OTHER", id: "other", emoji: "<:dream_ticket_other:1072274817262309488>", description: "Open ticket in other category" } }
    }
};

client.once(Events.ClientReady, () => {
    console.log(chalk.blue("[DISCORD] Service started!"));

    startRoleCounter();
    startTebexCounter();
    startGiveaway();
    startPayPal();

    MySQL.getConnection(async (err) => {
        if (err) {
            console.errorLog("[DATABASE] Service error", err);
            return;
        }
        console.log(chalk.blue("[DATABASE] Service started"));

        let elements = [];

        for (const category in CONFIG.allCategory) {
            elements.push({
                label: CONFIG.allCategory[category].button.label,
                value: CONFIG.allCategory[category].button.id,
                description: CONFIG.allCategory[category].button.description,
                emoji: CONFIG.allCategory[category].button.emoji,
            })
        }

        const row = new ActionRowBuilder().setComponents(
            new StringSelectMenuBuilder()
                .setCustomId('open_ticket')
                .setOptions(elements)
        )

        const mainTicketMessage = new EmbedBuilder()
            .setColor('#95A5A6')
            .setAuthor({ name: 'DREAM DEVELOPMENT', iconURL: client.user.displayAvatarURL(), url: client.user.displayAvatarURL() })
            .addFields(
                { name: `Dream Development Support`, value: CONFIG.mainMessage },
            )
            .setFooter({ text: 'Copyright © by DreamDevelopment', iconURL: client.user.displayAvatarURL() })
            ;

        client.channels.fetch(CONFIG.mainRoom).then(async channel => {
            channel.send({ embeds: [mainTicketMessage], components: [row.toJSON()] })
        });

        let maxIndex = 0;
        MySQL.query("SELECT MAX(ticket_index) as latest_ticket FROM ticket_register", async (err, result) => {
            if (result.length > 0) maxIndex = result[0].latest_ticket;

            CONFIG.currentIndex = maxIndex + 1;
        })

        ReloadExistingTickets(ticketsList);

        let commands = client.application.commands

        commands?.create({
            name: "add",
            description: "Add user to ticket",
            options: [
                {
                    name: "user",
                    description: "the user to add",
                    required: true,
                    type: ApplicationCommandOptionType.User
                }
            ]
        })

        commands?.create({
            name: "close",
            description: "Close the current Ticket"
        })


        commands?.create({
            name: "updateresource",
            description: "Set new version for a specific version",
            options: [
                {
                    name: "resource",
                    description: "the resource to update",
                    required: true,
                    type: ApplicationCommandOptionType.String
                },
                {
                    name: "version",
                    description: "the version to set",
                    required: true,
                    type: ApplicationCommandOptionType.String
                },
                {
                    name: "notes",
                    description: "the notes to set",
                    required: false,
                    type: ApplicationCommandOptionType.String
                }
            ]
        })


        commands?.create({
            name: "addnailsdlc",
            description: "Add new DLC",
            options: [
                {
                    name: "name",
                    description: "the dlc name",
                    required: true,
                    type: ApplicationCommandOptionType.String
                },
                {
                    name: "category",
                    description: "the dlc category",
                    required: true,
                    type: ApplicationCommandOptionType.String
                },
                {
                    name: "img",
                    description: "the dlc image",
                    required: true,
                    type: ApplicationCommandOptionType.String
                },
                {
                    name: "redirecturl",
                    description: "the dlc tebex link",
                    required: true,
                    type: ApplicationCommandOptionType.String
                }
            ]
        })

        commands?.create({
            name: "removenailsdlc",
            description: "Remove new DLC",
            options: [
                {
                    name: "name",
                    description: "the dlc name",
                    required: true,
                    type: ApplicationCommandOptionType.String
                }
            ]
        })

        commands?.create({
            name: "docs",
            description: "Send the docs link",
        })

        client.guilds.cache.get('767847071331909724').commands.create({
            name: "setusersnickname",
            description: "imposta il nickname di tutti gli utenti"
        })

        client.guilds.cache.get('767847071331909724').commands.create({
            name: "response",
            description: "Notify the user that we need their response within 24 hours before the ticket is closed/blocked"
        })

    })
})

let ticketsList = [];

client.on("interactionCreate", async (interaction) => {
    try {
        if (interaction.type == InteractionType.ModalSubmit) {
            if (interaction.customId === 'giveaway-modal') {
                let title = interaction.fields.getTextInputValue('title');
                let description = interaction.fields.getTextInputValue('description');
                let duration = interaction.fields.getTextInputValue('duration');
                let winners = interaction.fields.getTextInputValue('winners');
                CreateGiveaway(title, description, duration, winners, interaction);
            } else if (interaction.customId.startsWith("ticket_modal_")) {
                let category = interaction.customId.replace("ticket_modal_", "");
                let transaction = interaction.fields.getTextInputValue('tebex_transaction_id');
                let keymasterName = interaction.fields.getTextInputValue('keymaster_name');
                let description = interaction.fields.getTextInputValue('ticket_description');

                new Ticket(ticketsList, CONFIG.currentIndex, category, interaction.member.guild, interaction.user, interaction, null, {
                    tebexId: transaction,
                    keymasterName: keymasterName,
                    description: description
                });

            }
        } else if (interaction.type != InteractionType.ApplicationCommand) {
            if (interaction.customId == "open_ticket") {
                const modal = new ModalBuilder()
                    .setCustomId('ticket_modal_' + interaction.values[0])
                    .setTitle('Create a ticket')
                    ;

                const transaction = new TextInputBuilder()
                    .setCustomId('tebex_transaction_id')
                    .setLabel('Insert your tebex transaction ID')
                    .setStyle(TextInputStyle.Short)
                    .setPlaceholder('tbx-9457121a60813-4a90o3')
                    .setRequired(true)
                    ;

                const keymasterName = new TextInputBuilder()
                    .setCustomId('keymaster_name')
                    .setLabel('Insert your keymaster account name')
                    .setStyle(TextInputStyle.Short)
                    .setPlaceholder('Example')
                    .setRequired(true)
                    ;

                const description = new TextInputBuilder()
                    .setCustomId('ticket_description')
                    .setLabel('Describe your problem or your request')
                    .setStyle(TextInputStyle.Paragraph)
                    .setRequired(true)
                    ;
                modal.addComponents(
                    new ActionRowBuilder().addComponents(transaction),
                    new ActionRowBuilder().addComponents(keymasterName),
                    new ActionRowBuilder().addComponents(description)
                );

                await interaction.showModal(modal);
            } else if (interaction.customId == "close") {
                interaction.deferUpdate()
                for (let i = 0; i < ticketsList.length; i++) {
                    if (ticketsList[i].ticketId == interaction.channelId) return ticketsList[i].CloseTicket(interaction.user);
                }
            } else if (interaction.customId.includes("giveaway_join")) {
                let giveawayID = interaction.customId.replace("giveaway_join", "")
                giveawayID = parseInt(giveawayID)
                JoinGiveaway(interaction.user.id, giveawayID, interaction)
            }
        } else {
            if (interaction.commandName == "add") {
                for (let i = 0; i < ticketsList.length; i++) {
                    if (ticketsList[i].ticketId == interaction.channelId) return interaction.reply({ content: await ticketsList[i].AddUserToTicket(interaction.user, interaction.options.getUser("user").id) });
                }
            } else if (interaction.commandName == "close") {
                for (let i = 0; i < ticketsList.length; i++) {
                    if (ticketsList[i].ticketId == interaction.channelId) return ticketsList[i].CloseTicket(interaction.user);
                }
            } else if (interaction.commandName == "pp") {
                PPInteraction(interaction)
            } else if (interaction.commandName == "giveaway") {
                GiveawayInteraction(interaction)
            } else if (interaction.commandName == "updateresource") {
                changeVersion(interaction)
            } else if (interaction.commandName == "addnailsdlc") {
                addNewDLC(interaction);
            } else if (interaction.commandName == "removenailsdlc") {
                removeNewDLC(interaction)
                // } else if (interaction.commandName == "setusersnickname") {
                //     let guild = interaction.guild;

                //     try {
                //         // Assicurati di fetchare tutti i membri per evitare problemi di cache
                //         await guild.members.fetch();

                //         // Loop su tutti i membri
                //         guild.members.cache.forEach(async member => {
                //             await changeUserNickname(member, member.user.tag); 
                //         });
                //     } catch (error) {
                //         console.error('Errore nel recupero dei membri:', error);
                //     }
            } else if (interaction.commandName == "response") {
                for (let i = 0; i < ticketsList.length; i++) {
                    if (ticketsList[i].ticketId == interaction.channelId) return ticketsList[i].StartBlockTimer(interaction);
                }
            } else if (interaction.commandName == "docs") {
                const embed = new EmbedBuilder()
                    .setAuthor({
                        name: "DREAM DEVELOPMENT",
                        url: "https://cdn.discordapp.com/avatars/1208807632949878815/123c320ea0cc2b5dcaca092df6d59237.webp",
                        iconURL: "https://cdn.discordapp.com/avatars/1208807632949878815/123c320ea0cc2b5dcaca092df6d59237.webp",
                    })
                    .addFields(
                        {
                            name: "📘 Welcome to the All Products Documentation!",
                            value: "New to scripting? Stuck on something and not sure what to do next? \nNo stress — we’ve got your back! 💡\nThis is your one-stop place for everything you need to know: guides, tips, answers, and a few tricks along the way.\n\nStart exploring and let the docs do the magic! ✨\nIf you still have questions, don’t hesitate to ask the community — we’re here to help. 💬",
                            inline: false
                        },
                    )
                    .setColor('#95A5A6')
                    .setFooter({
                        text: "Copyright © by DreamDevelopment",
                        iconURL: "https://cdn.discordapp.com/avatars/1208807632949878815/123c320ea0cc2b5dcaca092df6d59237.webp",
                    })
                    .setTimestamp()
                    ;

                const row = new ActionRowBuilder().addComponents(
                    new ButtonBuilder()
                        .setStyle(ButtonStyle.Link)
                        .setLabel("📄 Open docs")
                        .setURL('https://docs.dreamdev.store/')
                )

                interaction.reply({ embeds: [embed], components: [row] })
            }
        }
    } catch (err) {
        console.errorLog("[DISCORD] Interaction Error", err);
    }
})

client.on("messageCreate", async (msg) => {
    for (let i = 0; i < ticketsList.length; i++) {
        if (ticketsList[i].ticketId == msg.channel.id) return ticketsList[i].AddMessage(msg);
    }
});

process.on('uncaughtException', function (err) {
    console.errorLog("ERRORE NON CATTURATO:", err);
});

client.login(process.env.DISCORDJS_BOT_TOKEN)