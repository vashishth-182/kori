const { handleEntropyStatus } = require('../features/entropy');

module.exports = {
    name: 'entropy',
    async execute(interaction) {
        await handleEntropyStatus(interaction);
    },
};
