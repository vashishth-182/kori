const { handleCalmCommand } = require('../features/entropy');

module.exports = {
    name: 'calm',
    async execute(interaction) {
        await handleCalmCommand(interaction);
    },
};
