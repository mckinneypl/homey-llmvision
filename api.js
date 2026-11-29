'use strict';

module.exports = {
  async testOllamaConnection({ homey }) {
    return homey.app.providerManager.testOllamaConnection();
  },
};

module.exports.testTimelineConnection =
  async ({ homey }) => {
    return homey.app.timelinePublisher.testConnection();
  };
