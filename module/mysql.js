const mysql = require('mysql');
const DiscordJS = require('discord.js')
require('dotenv/config')
const { MessageButton } = require('discord.js')
const { Delay } = require("./default")

const MySQL = mysql.createPool({
    connectionLimit: 100,
    host: process.env.MYSQL_CONNECTION,
    user: process.env.MYSQL_USER,
    password: '',
    database: process.env.MYSQL_DATABASE,
    debug: false
});

module.exports = { MySQL }