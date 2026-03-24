const DiscordJS = require('discord.js');

async function HasRole(guildId, roleId, userId) {
    var guild = client.guilds.cache.get(guildId)
    var users;
    await guild.roles.cache.get(roleId).members.map(dataUserId => { users = dataUserId.id });
    if (users) {
        for (var i = 0; i < users.length; i++) {
            if (users[i] == userId) {
                return true;
            }
        }
    }
    return false;
}

async function CreateCommand(guildId, commandName, commandDescription, args) {
    var guild = client.guilds.cache.get(guildId);
    if (guild) {
        var commands = guild.commands;
        if (args) {
            commands?.create({
                id: commandName,
                name: commandName,
                description: commandDescription,
                options: args
            })
        } else {
            commands?.create({
                id: commandName,
                name: commandName,
                description: commandDescription,
            })
        }
    }
}

function Delay(ms) {
    return new Promise((res) => {
        setTimeout(res, ms)
    })
}

function GetRandomInt(max) {
    return Math.floor(Math.random() * max);
}

function GetDateFormatted(date) {
    return date.getDate().toString().padStart(2, '0') + "/" + (date.getMonth() + 1).toString().padStart(2, '0') + "/" + date.getFullYear() + " " + date.getHours().toString().padStart(2, '0') + ":" + date.getMinutes().toString().padStart(2, '0');
}

function GetDateObject(dateString) {
    const [day, month, year] = dateString.split("/");
    return new Date(year, month - 1, day);
}



function IsCurrentHourInRange(min, max) {
    let hours = new Date().getHours();
    if (min > max) {
        return (hours >= min || hours < max);
    } else {
        return (hours >= min && hours < max);
    }
}

function getTimeDifferenceInMinutes(startTime, endTime) {
    const differenceInMilliseconds = endTime - startTime;
    return (differenceInMilliseconds / 1000 / 60);
}

function decimalToHexColor(decimal) {
    const hex = decimal.toString(16).padStart(6, '0');
    return `#${hex.toUpperCase()}`;
}

module.exports = { HasRole, CreateCommand, Delay, GetRandomInt, IsCurrentHourInRange, getTimeDifferenceInMinutes, GetDateFormatted, GetDateObject, decimalToHexColor }