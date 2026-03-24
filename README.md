# Project Documentation: Dream Development Bot & API

This guide provides an in-depth technical and functional overview of the project, designed to be included in a portfolio. It also includes an installation guide and a security review focused on sensitive data.

---

## 🚀 1. Project Description

### Overview
The project consists of an integrated ecosystem featuring an **advanced Discord Bot** and a **Web Server/API Backend**, built with Node.js. It is specifically designed for automated technical support management (Ticketing System) and the authentication/versioning of FiveM resources.

### Main Features (Functional Description)
- **Structured Ticket System**: An automated system based on Discord interactions (Modals, Select Menus, Buttons). Users can request support divided by macro-categories (Script, Map, Other), requiring a Tebex transaction ID and Keymaster username.
- **Ticket Transcription and Web Archiving (Transcript)**: Upon closing a ticket, the bot exports the entire conversation, converting graphical attachments and embeds into an HTML web page with a Discord-like UI. This transcript is dynamically hosted by the integrated Express server, providing a permanent and web-accessible log.
- **"Out of Office" Management (Night Warning)**: Automatically warns users if they open tickets during specific night hours, managing expectations on response times based on timezone differences.
- **REST API for Versioning (Resource Version Checker)**: Exposes secure HTTP/HTTPS endpoints (e.g., `/resource-version-checker`) to allow external clients to check the version of running packages, returning formatted changelogs and update notices.
- **Economic and Management Integrations**: Operational integrations for Giveaways, PayPal payments, dynamic member counters, and Tebex/roles statistics.

### Technical Architecture (Technical Description)
- **Core Technologies**: `Node.js`, `Discord.js`, `Express.js`, `MySQL`.
- **Backend / Web Server**: [express.js](file:///c:/Users/simon/Desktop/dd-bot-deploy/module/express.js) module with native Dual-Server support (HTTP on port 3000, and HTTPS on ports 3001/3002 managed via custom SSL certificates/Certbot).
- **Database**: Persistent `mysql` connection with pooling. The structure is divided into tables for message logs (`backup_messages`), ticket registry (`ticket_register`), and whitelist/server management (`servers`).
- **Event System & Rate Limiting**: Advanced use of native JavaScript libraries for custom delays and timing (using `node-schedule` to implement timed auto-closures on abandoned tickets or waiting requests).
- **Asset Management**: Intelligent system for the asynchronous download of attachments (images or zip files) sent on Discord to store them locally on the web server (`/download/*` and `/static/imageLog/`).

---

## 🛠️ 2. Setup Guide

To configure and start the project locally or on a production server (like a Linux VPS or Windows Server), follow these steps:

### Requirements
- **Node.js** (recommended version between 16.x and 18.x)
- **MySQL** or MariaDB Server
- (Optional but recommended) PM2 or Forever for production deployment.

### Installation Steps
1. **Clone and enter the directory**: Open your terminal in the project folder.
2. **Install dependencies**: Run `npm install`.
3. **Setup the Database**: Create a database on your MySQL server (e.g., `dd_database`) and import the necessary tables (you'll need to extract the schema from the code, e.g., `ticket_register`, `backup_messages`, `servers`).
4. **Configure the Environment (Environment Variables)**:
   Create a file named `.env` in the root directory and copy the template below:

**`.env` File Example**:
```env
# Discord Bot Configuration
DISCORDJS_BOT_TOKEN=your-secret-discord-bot-token
BOT_PREFIX=/
BOT_VERSION=1.0.0

# MySQL Configuration
MYSQL_CONNECTION=localhost
MYSQL_PORT=3306
MYSQL_USER=your_db_user
MYSQL_PASSWORD=your_db_password  # (Add this key for better security)
MYSQL_DATABASE=your_created_db_name
```

5. **Configure `global.CONFIG`**: Open `main.js` and locate the `global.CONFIG` object. Replace the placeholder IDs (`YOUR_GUILD_ID`, `YOUR_MAIN_ROOM_ID`, etc.) with the actual Discord Server IDs and Channel IDs from your community. You must also update the specific category IDs (like `parent` and `authRoleId` in the `allCategory` object) to match your Discord server setup.

6. **Start the Bot**: Run `node main.js` or `npm start`. You should see `[DISCORD] Service started!` in the logs indicating success.