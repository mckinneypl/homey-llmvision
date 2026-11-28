'use strict';

module.exports = {
  async testOllamaConnection({ homey }) {
    return homey.app.providerManager.testOllamaConnection();
  },
};
