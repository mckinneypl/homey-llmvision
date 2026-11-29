'use strict';

const mqtt = require('mqtt');
const { randomUUID } = require('crypto');

class TimelinePublisher {

  constructor(homey) {
    this.homey = homey;
  }

  getConfig() {
    const settings = this.homey.settings;

    return {
      enabled:
        settings.get('timeline_enabled') === 'true',

      url:
        settings.get('timeline_mqtt_url') || '',

      username:
        settings.get('timeline_mqtt_username') || '',

      password:
        settings.get('timeline_mqtt_password') || '',

      topic:
        settings.get('timeline_mqtt_topic') ||
        'homey/llmvision/timeline/event'
    };
  }

  async testConnection() {

    const config = this.getConfig();

    if (!/^mqtts?:\/\//i.test(config.url)) {
      throw new Error(
        'Configure a valid MQTT broker URL.'
      );
    }

    const started = Date.now();

    const options = {
      clientId: 'llmvision-test-' +
        randomUUID().slice(0, 12),
      protocolVersion: 4,
      clean: true,
      reconnectPeriod: 0,
      connectTimeout: 8000
    };

    if (config.username) {
      options.username = config.username;
    }

    if (config.password) {
      options.password = config.password;
    }

    return new Promise((resolve, reject) => {

      const client = mqtt.connect(
        config.url,
        options
      );

      let finished = false;

      const finish = error => {

        if (finished) return;
        finished = true;

        clearTimeout(timer);
        client.end(Boolean(error));

        if (error) {
          reject(error);
        } else {
          resolve({
            connected: true,
            protocol: 'MQTT 3.1.1',
            latency_ms: Date.now() - started
          });
        }
      };

      const timer = setTimeout(() => {
        finish(
          new Error('MQTT connection timed out.')
        );
      }, 10000);

      client.on('error', finish);

      client.once('close', () => {
        finish(
          new Error('MQTT connection closed.')
        );
      });

      client.once('connect', () => {
        finish();
      });
    });
  }

  async readImage(image) {

    if (!image || typeof image.getStream !== 'function') {
      throw new Error('A valid image token is required.');
    }

    const stream = await image.getStream();
    const chunks = [];

    let size = 0;
    const maxSize = 5 * 1024 * 1024;

    const timer = setTimeout(() => {
      stream.destroy(new Error('Image read timed out.'));
    }, 10000);

    try {
      for await (const chunk of stream) {
        const data = Buffer.from(chunk);
        size += data.length;

        if (size > maxSize) {
          throw new Error('Image exceeds 5 MB limit.');
        }

        chunks.push(data);
      }
    } finally {
      clearTimeout(timer);
    }

    const buffer = Buffer.concat(chunks);

    if (!buffer.length) {
      throw new Error('Image token returned no data.');
    }

    let contentType;

    if (
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    ) {
      contentType = 'image/jpeg';
    } else if (
      buffer.length >= 8 &&
      buffer.subarray(0, 8).equals(
        Buffer.from('89504e470d0a1a0a', 'hex')
      )
    ) {
      contentType = 'image/png';
    } else {
      throw new Error('Unsupported image format.');
    }

    return {
      content_type: contentType,
      encoding: 'base64',
      data: buffer.toString('base64'),
      size_bytes: buffer.length
    };
  }

  async publish(args) {

    const config = this.getConfig();

    if (!config.enabled) {
      throw new Error(
        'Home Assistant Timeline integration is disabled.'
      );
    }

    if (!/^mqtts?:\/\//i.test(config.url)) {
      throw new Error(
        'Configure a valid MQTT broker URL.'
      );
    }

    if (!config.topic.trim() ||
        /[+#\u0000]/.test(config.topic)) {
      throw new Error('Invalid MQTT topic.');
    }

    let imageFields;

    if (args.image_url !== undefined) {

      const imageUrl = String(args.image_url).trim();

      let parsedUrl;

      try {
        parsedUrl = new URL(imageUrl);
      } catch {
        throw new Error('Invalid image URL.');
      }

      if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
        throw new Error('Image URL must use HTTP or HTTPS.');
      }

      imageFields = {
        image_source: 'url',
        image_url: imageUrl
      };

    } else {

      imageFields = {
        image_source: 'token',
        image: await this.readImage(args.droptoken)
      };
    }
    const eventId = randomUUID();

    const payload = {
      schema_version: 1,
      event_id: eventId,
      timestamp: new Date().toISOString(),
      source: 'homey_llmvision',
      event_name: args.event_name || 'Camera Activity',
      camera_name: args.camera_name || '',
      summary: args.summary || '',
      activity: args.activity || '',
      security_level: args.security_level || '',
      confidence: args.confidence ?? null,
      ...imageFields
    };

    const options = {
      clientId: 'llmvision-' + eventId.slice(0, 12),
      clean: true,
      reconnectPeriod: 0,
      connectTimeout: 8000
    };

    if (config.username) {
      options.username = config.username;
    }

    if (config.password) {
      options.password = config.password;
    }

    await new Promise((resolve, reject) => {

      const client = mqtt.connect(config.url, options);

      let finished = false;

      const finish = error => {

        if (finished) return;
        finished = true;

        clearTimeout(timer);

        client.end(Boolean(error));

        if (error) {
          reject(error);
        } else {
          resolve();
        }
      };

      const timer = setTimeout(() => {
        finish(new Error('MQTT publishing timed out.'));
      }, 12000);

      client.on('error', finish);

      client.once('close', () => {
        finish(new Error('MQTT connection closed.'));
      });

      client.once('connect', () => {

        client.publish(
          config.topic,
          JSON.stringify(payload),
          {
            qos: 1,
            retain: false
          },
          finish
        );
      });
    });

    return {
      event_id: eventId,
      published: true
    };
  }
}

module.exports = TimelinePublisher;
