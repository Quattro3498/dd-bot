const { changeUserNickname } = require("./nickname");

client.on("guildMemberAdd", async (member) => {
    client.channels.fetch(CONFIG.joinRoom).then(channel => {
        channel.send({ content: `${member} joined.` })
    })

    let role = member.guild.roles.cache.find(role => role.id == "768227417437110292");

    await member.roles.add(role);

    await changeUserNickname(member, member.user.tag)
})

client.on("guildMemberRemove", (member) => {
    let name = member.user.username + "#" + member.user.discriminator
    client.channels.fetch(CONFIG.leftRoom).then(channel => {
        channel.send({ content: `**${name}** left.` })
    })
})