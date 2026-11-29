# LLMVision for Homey Pro — v1.9.0

Unofficial, source-only community handoff. **Not a published Homey App Store release.**

## Inspiration and Project Independence

LLMVision for Homey Pro was inspired by
[LLM Vision for Home Assistant](https://github.com/valentinfrlch/ha-llmvision).

This application was independently developed specifically for
Homey Pro and its Advanced Flow architecture.

- It is not a fork, port, or direct replacement for Home Assistant's LLM Vision.
- It does not share source code with the Home Assistant project.
- The projects are independent and unaffiliated.
- Compatibility and feature parity should not be assumed.

Credit goes to the original Home Assistant LLM Vision developers
for helping inspire this project.

## Installation from a clean directory

1. Extract the ZIP into an empty directory.
2. Install Node.js and Homey CLI (`npm install --global homey`).
3. Run `npm ci`.
4. Run `homey app validate`.
5. Select a development Homey using `homey login` and `homey select`, then use `homey app run` for a development session or `homey app install` to install.

## Provider configuration

LLMVision supports OpenAI, Google Gemini, Anthropic Claude, and Ollama.
Configure the providers you use in the app settings and select one on the Flow card.

### Ollama on Homey Pro

1. In LLMVision settings, enter the Ollama server URL reachable from Homey Pro,
   such as `http://192.168.1.100:11434`, and the exact model name from `ollama list`.
   For image cards, choose an installed vision model such as `qwen2.5vl:3b`.
2. Save the settings, then click **Test Saved Connection** to check that Homey can
   reach the server and find the model.
3. Select **Ollama** on an existing analysis card or **Send Text Prompt**. Leave
   the model field empty to use the configured default.

Start with one snapshot before testing larger batches. Homey sends image data to
the configured Ollama server. Use an installed local model for on-premises inference.


## Optional Home Assistant Timeline Integration

Version 1.9.0 introduces two independent action cards.

### Publish Analysis with Image URL

Publishes analysis results and an HTTP or HTTPS image URL
through MQTT. Images may originate from Media Store, a NAS,
a camera snapshot endpoint, or another accessible source.

### Publish Analysis with Image Token

Transfers the actual image and analysis results through MQTT
without requiring Media Store, public image URLs, or
HomeyScripts.

The direct image-token method requires the optional
Homey Timeline Bridge on Home Assistant.

### MQTT configuration

In LLMVision app settings:

1. Enable Home Assistant Timeline Integration.
2. Enter the MQTT broker URL.
3. Enter credentials if authentication is required.
4. Configure the MQTT topic.
5. Save settings.
6. Select Test Saved MQTT Connection.

Example broker URL: `mqtt://192.168.1.100:1883`

Default topic: `homey/llmvision/timeline/event`

The connection test verifies connectivity and authentication.
It does not verify publishing permissions or Timeline creation.

MQTT 3.1.1 is supported. MQTT over TLS may be configured
using an mqtts:// broker URL.

### Home Assistant setup

See the [Home Assistant installation guide](home-assistant/README.md)
for the companion integration, configuration, receiving automation,
and troubleshooting instructions.

This integration is disabled by default. Users who do not use
Home Assistant can continue using all existing AI analysis cards
without configuring MQTT.

## Working baseline reported by original developer

- OpenAI multi-frame and multi-camera analysis
- Existing Gemini and Claude integrations
- Best-image selection and batch processing
- Structured security/activity results for person, vehicle, direction, delivery, and security level
- Existing Homey Advanced Flow cards
- Existing MQTT integration used with Home Assistant

These are developer-reported capabilities, **not independently regression-tested by this packaging script**.

## Flow cards declared in manifest

- **Actions:** `add_image_to_batch`, `add_multiple_images_to_batch`, `analyze_camera_activity`, `analyze_image_batch`, `analyze_single_image`, `analyze_single_image_structured`, `clear_image_batch`, `send_text_prompt`, `publish_ha_timeline`, `publish_ha_timeline_url`
- **Conditions:** None declared in app.json
- **Triggers:** None declared in app.json

## Known limitations and planned functionality

- Behavior depends on camera event timing, image quality, provider response times, and rate limits.
- AI detections and classifications can be incorrect; validate against real-world activity.
- Existing app settings and external MQTT/broker configuration are not bundled.
- Future enhancements and community-supported development are **planned/optional, not included or promised**.

## Community maintenance

Shared as-is. The original developer is not committing to ongoing maintenance, bug fixes, technical support, or additional features. Continued community development requires a separate volunteer maintainer.

## Privacy and validation

The build excludes local settings, credentials, caches, logs, dependencies, backups, and non-asset images. The source archive must still be reviewed before sharing, including a scan of all configuration and source files for personal data.
